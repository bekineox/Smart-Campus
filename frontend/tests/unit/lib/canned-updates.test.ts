import { describe, expect, it } from 'vitest';
import {
  DIAGNOSTIC_COMMENT_HEADER,
  formatDiagnosticWorkLog,
  hasDiagnosticContent,
  INTERNAL_QUICK_REPLIES,
  parseDiagnosticWorkLog,
  PUBLIC_QUICK_REPLIES,
} from '@/features/issues/utils/canned-updates';

describe('canned-updates & diagnostic checklist utilities', () => {
  it('separates public student update presets from internal crew presets', () => {
    expect(PUBLIC_QUICK_REPLIES.length).toBeGreaterThanOrEqual(4);
    expect(PUBLIC_QUICK_REPLIES.every((t) => t.isInternal === false)).toBe(true);

    expect(INTERNAL_QUICK_REPLIES.length).toBeGreaterThanOrEqual(4);
    expect(INTERNAL_QUICK_REPLIES.every((t) => t.isInternal === true)).toBe(true);
  });

  it('formats and parses Completion Diagnostic work logs cleanly', () => {
    const formatted = formatDiagnosticWorkLog({
      rootCause: 'Tripped breaker / overload',
      actionTaken: 'Reset sub-panel and tightened neutral busbar',
      partsUsed: '1x 20A MCB Breaker',
      safetyTested: true,
    });

    expect(formatted.startsWith(DIAGNOSTIC_COMMENT_HEADER)).toBe(true);

    const parsed = parseDiagnosticWorkLog(formatted);
    expect(parsed).toEqual({
      rootCause: 'Tripped breaker / overload',
      actionTaken: 'Reset sub-panel and tightened neutral busbar',
      partsUsed: '1x 20A MCB Breaker',
      safetyTested: true,
    });
  });

  it('returns null when parsing non-diagnostic comments', () => {
    expect(parseDiagnosticWorkLog('Regular technician note')).toBeNull();
    expect(parseDiagnosticWorkLog('')).toBeNull();
  });

  it('detects empty vs meaningful diagnostic summaries', () => {
    expect(hasDiagnosticContent({ rootCause: '  ', actionTaken: '', safetyTested: false })).toBe(
      false
    );
    expect(hasDiagnosticContent({ rootCause: 'Worn seal', actionTaken: '', safetyTested: false })).toBe(
      true
    );
    expect(hasDiagnosticContent({ rootCause: '', actionTaken: '', safetyTested: true })).toBe(
      true
    );
  });
});
