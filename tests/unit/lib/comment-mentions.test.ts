import { describe, expect, it } from 'vitest';
import {
  detectActiveMentionQuery,
  extractMentionTokens,
  formatMentionHandle,
  resolveMentionedParticipants,
} from '@/features/issues/utils/comment-mentions';
import {
  clearTypingStoreForTests,
  getActiveIssueTypingUsers,
  setIssueTypingStatus,
} from '@/features/issues/utils/typing-store';

describe('comment-mentions utilities', () => {
  it('formats handles and extracts unique @mention tokens without trailing punctuation', () => {
    expect(formatMentionHandle('Jordan Lee')).toBe('Jordan_Lee');
    expect(
      extractMentionTokens('Hi @Jordan_Lee, please check with @alex.tech. Thanks @Jordan_Lee!')
    ).toEqual(['jordan_lee', 'alex.tech']);
  });

  it('resolves unique first names, full handles, and ignores ambiguous first names', () => {
    const candidates = [
      { id: 'u1', name: 'Jordan Lee', email: 'jordan@campus.edu', role: 'STAFF' },
      { id: 'u2', name: 'Alex Chen', email: 'achen@campus.edu', role: 'STAFF' },
      { id: 'u3', name: 'Alex Rivera', email: 'arivera@campus.edu', role: 'STUDENT' },
    ];

    // Unique first name "Jordan" matches u1; ambiguous "Alex" does not guess; explicit handle matches u3
    const resolved = resolveMentionedParticipants(
      'Hey @Jordan and @Alex and @Alex_Rivera, look at this',
      candidates
    );

    expect(resolved.map((u) => u.id)).toEqual(['u1', 'u3']);
  });

  it('detects active @query at cursor position', () => {
    expect(detectActiveMentionQuery('Check with @Jor', 15)).toEqual({
      query: 'Jor',
      startIndex: 11,
    });
    expect(detectActiveMentionQuery('email@campus.edu', 16)).toBeNull();
    expect(detectActiveMentionQuery('@', 1)).toEqual({
      query: '',
      startIndex: 0,
    });
  });
});

describe('typing-store', () => {
  it('tracks active typists with TTL and hides internal note typing from students', () => {
    clearTypingStoreForTests();
    const now = 10_000;

    setIssueTypingStatus(
      'iss-1',
      { id: 'staff-1', name: 'Jordan Lee' },
      { isTyping: true, isInternal: true, now }
    );
    setIssueTypingStatus(
      'iss-1',
      { id: 'stu-2', name: 'Maya Student' },
      { isTyping: true, isInternal: false, now }
    );

    // Student viewer does not see internal staff typing, only Maya
    expect(
      getActiveIssueTypingUsers('iss-1', 'stu-1', { includeInternal: false, now: now + 1000 })
    ).toEqual([{ userId: 'stu-2', userName: 'Maya Student' }]);

    // Staff viewer sees both (excluding self)
    expect(
      getActiveIssueTypingUsers('iss-1', 'staff-2', { includeInternal: true, now: now + 1000 })
    ).toEqual([
      { userId: 'staff-1', userName: 'Jordan Lee' },
      { userId: 'stu-2', userName: 'Maya Student' },
    ]);

    // Expired after 4.5s TTL
    expect(
      getActiveIssueTypingUsers('iss-1', 'staff-2', { includeInternal: true, now: now + 5000 })
    ).toEqual([]);
  });
});
