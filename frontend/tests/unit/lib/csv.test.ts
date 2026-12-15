import { describe, expect, it, vi } from 'vitest';
import { buildCsvString, downloadCsv, escapeCsvCell } from '@/lib/csv';
import { exportIssuesCsv } from '@/features/issues/utils/export-issues-csv';

describe('csv utilities', () => {
  it('escapes commas, quotes, and newlines per RFC 4180', () => {
    expect(escapeCsvCell('Dorm A, Room 201')).toBe('"Dorm A, Room 201"');
    expect(escapeCsvCell('Line 1\nLine "2"')).toBe('"Line 1\nLine ""2"""');
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(42)).toBe('42');
  });

  it('neutralizes spreadsheet formula prefixes to prevent CSV injection', () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
    expect(escapeCsvCell('+1234')).toBe("'+1234");
    expect(escapeCsvCell('-sum(A1:A2)')).toBe("'-sum(A1:A2)");
    expect(escapeCsvCell('@SUM')).toBe("'@SUM");
    expect(escapeCsvCell('@SUM(1,2)')).toBe('"\'@SUM(1,2)"');
  });

  it('builds valid CRLF-separated CSV tables', () => {
    const csv = buildCsvString(
      ['Ticket', 'Title', 'Affected'],
      [
        ['#WTR-0001', 'Pipe leak, Block B', 12],
        ['#ELE-0002', 'Power outage', 45],
      ]
    );
    expect(csv).toBe(
      'Ticket,Title,Affected\r\n#WTR-0001,"Pipe leak, Block B",12\r\n#ELE-0002,Power outage,45'
    );
  });

  it('refuses to trigger download when rows are empty', () => {
    const createElementSpy = vi.spyOn(document, 'createElement');

    expect(downloadCsv('empty-export', ['ColA', 'ColB'], [])).toBe(false);
    expect(exportIssuesCsv('empty-issues', [])).toBe(false);
    expect(createElementSpy).not.toHaveBeenCalled();

    createElementSpy.mockRestore();
  });
});
