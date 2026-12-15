export * from '@smart-campus/shared';

const CHANNEL_NAME = 'smart-campus-categories';
const WINDOW_EVENT_NAME = 'smart-campus:categories-updated';
const STORAGE_KEY = 'smart-campus:categories-updated-at';

/**
 * Broadcasts department/category mutations across tabs and active React hooks
 * so student report forms and filters stay globally synchronized.
 */
export function broadcastCategoriesUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(WINDOW_EVENT_NAME));
  } catch {
    // ignore
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'updated', at: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
  try {
    window.localStorage?.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function subscribeCategoriesUpdated(onUpdate: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleWindowEvent = () => onUpdate();
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onUpdate();
  };

  window.addEventListener(WINDOW_EVENT_NAME, handleWindowEvent);
  window.addEventListener('storage', handleStorage);

  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = () => onUpdate();
    }
  } catch {
    channel = null;
  }

  return () => {
    window.removeEventListener(WINDOW_EVENT_NAME, handleWindowEvent);
    window.removeEventListener('storage', handleStorage);
    try {
      channel?.close();
    } catch {
      // ignore
    }
  };
}
