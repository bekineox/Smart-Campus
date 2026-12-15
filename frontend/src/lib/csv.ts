const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escape a single CSV cell according to RFC 4180 and neutralize spreadsheet
 * formula injection (cells starting with =, +, -, @, tab, or CR).
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export type CsvCell = string | number | boolean | null | undefined;

/**
 * Build an RFC-4180 compliant CSV string from headers and row tuples.
 */
export function buildCsvString(headers: string[], rows: CsvCell[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

/**
 * Trigger a client-side UTF-8 CSV download with a clean filename.
 * Returns false and skips downloading if there are zero data rows.
 */
export function downloadCsv(filename: string, headers: string[], rows: CsvCell[][]): boolean {
  if (!Array.isArray(rows) || rows.length === 0) {
    return false;
  }

  const csv = `\uFEFF${buildCsvString(headers, rows)}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export function getCsvDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
