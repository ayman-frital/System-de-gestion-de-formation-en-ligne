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
    return (
      'Cannot reach the server. Start the backend API (default: port 5000) and confirm ' +
      'VITE_API_BASE_URL in frontend/.env matches your setup.'
    );
  }

  return err?.message || fallback;
}
