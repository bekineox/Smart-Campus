/**
 * Shared localStorage key set by `clearAuth()` so a server-hydrated session
 * fallback is not resurrected after an explicit client-side logout.
 */
export const SESSION_CLEARED_STORAGE_KEY = 'smartCampusSessionCleared';
