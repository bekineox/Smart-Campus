const DB_ERROR_CODES = new Set([
  'P1001',
  'P1002',
  'P1008',
  'P1017',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
]);

export function isDatabaseConnectionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { name?: string; code?: string; message?: string };

  if (errObj.name === 'PrismaClientInitializationError') return true;
  if (errObj.code && DB_ERROR_CODES.has(errObj.code)) return true;

  const message = typeof errObj.message === 'string' ? errObj.message : '';
  return (
    message.includes("Can't reach database server") ||
    message.includes('ECONNREFUSED') ||
    message.includes('ETIMEDOUT') ||
    message.includes('Connection terminated')
  );
}
