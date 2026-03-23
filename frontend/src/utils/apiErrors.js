/**
 * Human-readable message for failed API calls (axios).
 * Maps generic "Network Error" to actionable copy when the server is unreachable.
 */
export function getApiErrorMessage(err, fallback) {
  const fromBody = err?.response?.data?.error || err?.response?.data?.message;
  if (fromBody) return fromBody;

  const noResponse = !err?.response;
  const isNetwork =
    noResponse &&
    (err?.code === 'ERR_NETWORK' ||
      err?.message === 'Network Error' ||
      /network/i.test(String(err?.message || '')));

  if (isNetwork) {
    const friendly =
      "We can't reach the server right now. If this keeps happening, try again in a moment.";
    const devHint =
      ' Start the backend (`npm run dev` in the backend folder, default port 5000) and ensure `frontend/.env` has VITE_API_BASE_URL=http://localhost:5000 (restart Vite after edits).';
    try {
      if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
        return friendly + devHint;
      }
    } catch (_) {}
    return friendly;
  }

  return err?.message || fallback;
}

export function isUnauthorizedError(err) {
  return err?.response?.status === 401;
}

export function isForbiddenError(err) {
  return err?.response?.status === 403;
}

/** Shown when the API returns 403 without a specific message body. */
export const PERMISSION_DENIED_FALLBACK =
  "You don't have permission to do this. If you think this is a mistake, contact an administrator.";

/**
 * Prefer server message, then friendly 403 copy, then generic API/network handling.
 * Use for toasts and inline errors when the user should stay logged in.
 */
export function getPermissionOrApiMessage(err, fallback) {
  const fromBody = err?.response?.data?.error || err?.response?.data?.message;
  if (fromBody) return fromBody;
  if (isForbiddenError(err)) return PERMISSION_DENIED_FALLBACK;
  return getApiErrorMessage(err, fallback);
}

/**
 * Normalized load error for dashboard-style pages (optional permission flag for UI).
 * @returns {{ message: string, permission: boolean }}
 */
export function normalizeLoadError(err, fallback) {
  return {
    message: getPermissionOrApiMessage(err, fallback),
    permission: isForbiddenError(err),
  };
}
