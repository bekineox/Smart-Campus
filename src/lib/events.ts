import { EventEmitter } from 'events';

export interface NotificationPayload {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  issueId?: string | null;
  createdAt: string | Date;
}

const globalForEvents = global as unknown as { notificationEmitter: EventEmitter };

export const notificationEmitter =
  globalForEvents.notificationEmitter || new EventEmitter();

notificationEmitter.setMaxListeners(200);

if (process.env.NODE_ENV !== 'production') {
  globalForEvents.notificationEmitter = notificationEmitter;
}
