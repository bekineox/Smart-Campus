/**
 * Extracts a human-readable error message from a failed JSON/text HTTP response
 * without masking validation details or throwing on empty/non-JSON bodies.
 */
export async function readApiErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const payload = (await response.json()) as {
      error?: unknown;
      message?: unknown;
      errors?: Array<{ message?: unknown }>;
    } | null;

    if (payload && typeof payload === 'object') {
      if (typeof payload.error === 'string' && payload.error.trim()) {
        return payload.error.trim();
      }
      if (
        Array.isArray(payload.errors) &&
        typeof payload.errors[0]?.message === 'string' &&
        payload.errors[0].message.trim()
      ) {
        return payload.errors[0].message.trim();
      }
      if (typeof payload.message === 'string' && payload.message.trim()) {
        return payload.message.trim();
      }
    }
  } catch {
    // Non-JSON or empty error payload — fall back cleanly
  }

  return fallback;
}
