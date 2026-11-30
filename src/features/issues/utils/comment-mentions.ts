export interface MentionCandidate {
  id: string;
  name: string;
  handle: string;
  role: string;
}

export interface MentionCandidateWithEmail {
  id: string;
  name: string;
  email?: string | null;
  role: string;
}

/**
 * Formats a user display name into a single-token `@handle` (e.g. "Jordan Lee" -> "Jordan_Lee").
 */
export function formatMentionHandle(name: string): string {
  const cleaned = name
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_.-]/g, '');
  return cleaned || 'user';
}

/**
 * Extracts normalized lowercased `@mention` tokens from comment text.
 */
export function extractMentionTokens(content: string): string[] {
  if (!content) return [];
  const tokens = new Set<string>();
  const regex = /(?:^|[\s(])@([a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*)/g;
  let match: RegExpExecArray | null = regex.exec(content);
  while (match) {
    const token = match[1]?.trim().toLowerCase();
    if (token && token.length >= 2) {
      tokens.add(token);
    }
    match = regex.exec(content);
  }
  return Array.from(tokens);
}

/**
 * Resolves `@mention` tokens in comment text to deduplicated issue participants.
 */
export function resolveMentionedParticipants<T extends MentionCandidateWithEmail>(
  content: string,
  candidates: ReadonlyArray<T>
): T[] {
  const tokens = extractMentionTokens(content);
  if (tokens.length === 0 || candidates.length === 0) return [];

  const firstNameCounts = new Map<string, number>();
  for (const candidate of candidates) {
    const first = candidate.name.trim().toLowerCase().split(/\s+/)[0];
    if (first) {
      firstNameCounts.set(first, (firstNameCounts.get(first) ?? 0) + 1);
    }
  }

  const matched = new Map<string, T>();

  for (const token of tokens) {
    for (const candidate of candidates) {
      if (matched.has(candidate.id)) continue;

      const handle = formatMentionHandle(candidate.name).toLowerCase();
      const compactName = candidate.name.trim().toLowerCase().replace(/\s+/g, '');
      const firstName = candidate.name.trim().toLowerCase().split(/\s+/)[0] || '';
      const emailPrefix = candidate.email?.split('@')[0]?.trim().toLowerCase() ?? '';

      const isDirectMatch =
        handle === token ||
        compactName === token ||
        (emailPrefix !== '' && emailPrefix === token);
      const isUniqueFirstName =
        firstName === token && firstNameCounts.get(firstName) === 1;

      if (isDirectMatch || isUniqueFirstName) {
        matched.set(candidate.id, candidate);
      }
    }
  }

  return Array.from(matched.values());
}

/**
 * Detects an active `@query` immediately before the textarea cursor.
 */
export function detectActiveMentionQuery(
  text: string,
  cursorPos: number
): { query: string; startIndex: number } | null {
  const safeCursor = Math.max(0, Math.min(cursorPos, text.length));
  const prefix = text.slice(0, safeCursor);
  const match = prefix.match(/(?:^|\s)(@([a-zA-Z0-9_.-]*))$/);
  if (!match) return null;

  const fullAtToken = match[1];
  const query = match[2] ?? '';
  const startIndex = safeCursor - fullAtToken.length;
  return { query, startIndex };
}
