export interface TypingEntry {
  userId: string;
  userName: string;
  isInternal: boolean;
  expiresAt: number;
}

const TYPING_TTL_MS = 4_500;

const globalForTyping = globalThis as unknown as {
  __smartCampusTypingStore?: Map<string, Map<string, TypingEntry>>;
};

const typingStore =
  globalForTyping.__smartCampusTypingStore ??
  new Map<string, Map<string, TypingEntry>>();

if (process.env.NODE_ENV !== 'production') {
  globalForTyping.__smartCampusTypingStore = typingStore;
}

function pruneExpired(issueMap: Map<string, TypingEntry>, now: number) {
  for (const [uid, entry] of issueMap.entries()) {
    if (entry.expiresAt <= now) {
      issueMap.delete(uid);
    }
  }
}

export function setIssueTypingStatus(
  issueId: string,
  user: { id: string; name: string },
  options: { isTyping?: boolean; isInternal?: boolean; now?: number } = {}
) {
  const now = options.now ?? Date.now();
  const isTyping = options.isTyping ?? true;
  const isInternal = Boolean(options.isInternal);

  let issueMap = typingStore.get(issueId);
  if (!isTyping) {
    if (issueMap) {
      issueMap.delete(user.id);
      if (issueMap.size === 0) typingStore.delete(issueId);
    }
    return;
  }

  if (!issueMap) {
    issueMap = new Map<string, TypingEntry>();
    typingStore.set(issueId, issueMap);
  }

  pruneExpired(issueMap, now);
  issueMap.set(user.id, {
    userId: user.id,
    userName: user.name,
    isInternal,
    expiresAt: now + TYPING_TTL_MS,
  });
}

export function getActiveIssueTypingUsers(
  issueId: string,
  viewerId: string,
  options: { includeInternal: boolean; now?: number }
): Array<{ userId: string; userName: string }> {
  const now = options.now ?? Date.now();
  const issueMap = typingStore.get(issueId);
  if (!issueMap) return [];

  pruneExpired(issueMap, now);
  if (issueMap.size === 0) {
    typingStore.delete(issueId);
    return [];
  }

  const active: Array<{ userId: string; userName: string }> = [];
  for (const entry of issueMap.values()) {
    if (entry.userId === viewerId) continue;
    if (entry.isInternal && !options.includeInternal) continue;
    active.push({ userId: entry.userId, userName: entry.userName });
  }
  return active;
}

export function clearTypingStoreForTests() {
  typingStore.clear();
}
