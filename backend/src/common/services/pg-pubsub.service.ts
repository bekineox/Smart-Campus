import { randomUUID } from 'node:crypto';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Client } from 'pg';

export const PG_NOTIFY_CHANNELS = {
  NOTIFICATIONS: 'smart_campus_notifications',
  TYPING: 'smart_campus_typing',
} as const;

export type PgNotifyChannel =
  (typeof PG_NOTIFY_CHANNELS)[keyof typeof PG_NOTIFY_CHANNELS];

const MAX_NOTIFY_PAYLOAD_BYTES = 7_500;
const INITIAL_RECONNECT_MS = 1_000;
const MAX_RECONNECT_MS = 30_000;

export interface PgPubSubEnvelope<T = unknown> {
  originId: string;
  data: T;
}

type ChannelListener = (data: unknown) => void;

/**
 * Lightweight PostgreSQL LISTEN/NOTIFY bus for cross-instance fan-out of
 * ephemeral events (SSE notifications and comment typing indicators).
 *
 * - Prefers `DIRECT_URL` because PgBouncer/Neon pooled URLs do not support LISTEN.
 * - Falls back cleanly to single-instance in-memory delivery in test environments
 *   or when no direct Postgres URL is available.
 */
@Injectable()
export class PgPubSubService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PgPubSubService.name);
  readonly instanceId = randomUUID();

  private readonly listeners = new Map<PgNotifyChannel, Set<ChannelListener>>();
  private client: Client | null = null;
  private isDestroyed = false;
  private isConnecting = false;
  private reconnectDelayMs = INITIAL_RECONNECT_MS;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private warnedPooledUrl = false;

  async onModuleInit(): Promise<void> {
    if (process.env.NODE_ENV === 'test') {
      return;
    }
    if (!this.resolveConnectionUrl()) {
      return;
    }
    await this.connectListener();
  }

  async onModuleDestroy(): Promise<void> {
    this.isDestroyed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    await this.disconnectClient();
  }

  subscribe<T>(channel: PgNotifyChannel, listener: (data: T) => void): () => void {
    let set = this.listeners.get(channel);
    if (!set) {
      set = new Set<ChannelListener>();
      this.listeners.set(channel, set);
    }
    const wrapped: ChannelListener = (data) => listener(data as T);
    set.add(wrapped);

    if (this.client) {
      void this.client.query(`LISTEN ${channel}`).catch((err: unknown) => {
        this.logger.warn(`Failed to LISTEN on ${channel}: ${this.formatError(err)}`);
      });
    }

    return () => {
      const current = this.listeners.get(channel);
      if (!current) return;
      current.delete(wrapped);
      if (current.size === 0) {
        this.listeners.delete(channel);
      }
    };
  }

  publish<T>(channel: PgNotifyChannel, data: T): boolean {
    if (!this.client) {
      return false;
    }

    const envelope: PgPubSubEnvelope<T> = {
      originId: this.instanceId,
      data,
    };
    const serialized = JSON.stringify(envelope);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_NOTIFY_PAYLOAD_BYTES) {
      this.logger.warn(
        `Skipping pg_notify on ${channel}: payload exceeds ${MAX_NOTIFY_PAYLOAD_BYTES} bytes`,
      );
      return false;
    }

    void this.client
      .query('SELECT pg_notify($1, $2)', [channel, serialized])
      .catch((err: unknown) => {
        this.logger.warn(`pg_notify failed on ${channel}: ${this.formatError(err)}`);
      });

    return true;
  }

  /**
   * Exposed for unit testing notification dispatch logic without a live socket.
   */
  handleRawNotification(channel: string, rawPayload: string | undefined): void {
    if (!rawPayload) return;
    const set = this.listeners.get(channel as PgNotifyChannel);
    if (!set || set.size === 0) return;

    let parsed: Partial<PgPubSubEnvelope>;
    try {
      parsed = JSON.parse(rawPayload) as Partial<PgPubSubEnvelope>;
    } catch {
      return;
    }

    if (!parsed || parsed.originId === this.instanceId || !('data' in parsed)) {
      return;
    }

    for (const listener of set) {
      try {
        listener(parsed.data);
      } catch (err) {
        this.logger.warn(`Listener error on ${channel}: ${this.formatError(err)}`);
      }
    }
  }

  private resolveConnectionUrl(): string | null {
    const directUrl = process.env.DIRECT_URL?.trim();
    if (directUrl) return directUrl;

    const databaseUrl = process.env.DATABASE_URL?.trim();
    if (!databaseUrl) return null;

    const looksPooled =
      databaseUrl.includes('-pooler.') || databaseUrl.toLowerCase().includes('pgbouncer=true');
    if (looksPooled) {
      if (!this.warnedPooledUrl) {
        this.warnedPooledUrl = true;
        this.logger.warn(
          'DIRECT_URL is not set and DATABASE_URL appears pooled; Postgres LISTEN/NOTIFY is disabled (single-instance pub/sub + cursor polling active).',
        );
      }
      return null;
    }

    return databaseUrl;
  }

  private async connectListener(): Promise<void> {
    if (this.isDestroyed || this.isConnecting || this.client) return;
    const connectionString = this.resolveConnectionUrl();
    if (!connectionString) return;

    this.isConnecting = true;
    const nextClient = new Client({
      connectionString,
      keepAlive: true,
    });

    const handleDrop = (reason: unknown) => {
      if (this.client === nextClient) {
        this.client = null;
      }
      nextClient.removeAllListeners();
      void nextClient.end().catch(() => undefined);
      if (!this.isDestroyed) {
        this.logger.warn(
          `Postgres LISTEN connection dropped (${this.formatError(reason)}); retrying in ${this.reconnectDelayMs}ms`,
        );
        this.scheduleReconnect();
      }
    };

    nextClient.on('error', handleDrop);
    nextClient.on('end', () => {
      if (this.client === nextClient && !this.isDestroyed) {
        handleDrop('connection closed');
      }
    });
    nextClient.on('notification', (msg) => {
      this.handleRawNotification(msg.channel, msg.payload);
    });

    try {
      await nextClient.connect();
      if (this.isDestroyed) {
        await nextClient.end().catch(() => undefined);
        return;
      }

      this.client = nextClient;
      this.reconnectDelayMs = INITIAL_RECONNECT_MS;

      const activeChannels = new Set<PgNotifyChannel>([
        PG_NOTIFY_CHANNELS.NOTIFICATIONS,
        PG_NOTIFY_CHANNELS.TYPING,
        ...this.listeners.keys(),
      ]);
      for (const channel of activeChannels) {
        await nextClient.query(`LISTEN ${channel}`);
      }
      this.logger.log(`Postgres LISTEN/NOTIFY active on ${activeChannels.size} channels`);
    } catch (err) {
      nextClient.removeAllListeners();
      await nextClient.end().catch(() => undefined);
      if (!this.isDestroyed) {
        this.logger.warn(
          `Could not start Postgres LISTEN/NOTIFY (${this.formatError(err)}); using in-memory fallback and retrying in ${this.reconnectDelayMs}ms`,
        );
        this.scheduleReconnect();
      }
    } finally {
      this.isConnecting = false;
    }
  }

  private scheduleReconnect(): void {
    if (this.isDestroyed || this.reconnectTimer) return;
    const delay = this.reconnectDelayMs;
    this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, MAX_RECONNECT_MS);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connectListener();
    }, delay);
    this.reconnectTimer.unref?.();
  }

  private async disconnectClient(): Promise<void> {
    const active = this.client;
    this.client = null;
    if (!active) return;
    active.removeAllListeners();
    await active.end().catch(() => undefined);
  }

  private formatError(err: unknown): string {
    if (err instanceof Error) return err.message;
    return String(err);
  }
}
