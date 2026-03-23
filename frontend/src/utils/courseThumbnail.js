const DEFAULT_API_BASE = 'http://localhost:5000';

/**
 * Raw thumbnail string from a course document (supports legacy `image`).
 */
export function getCourseThumbnailSource(course) {
  if (!course || typeof course !== 'object') return null;
  const raw = course.thumbnail ?? course.image;
  if (raw == null) return null;
  const s = String(raw).trim();
  return s || null;
}

/**
 * Resolve stored value to a browser-loadable URL.
 * Root-relative paths are resolved against VITE_API_BASE_URL (e.g. /uploads/... → API origin).
 */
export function normalizeCourseThumbnailUrl(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('//')) return s;
  if (s.startsWith('data:')) return s;
  if (s.startsWith('/')) {
    const base = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/$/, '');
    return `${base}${s}`;
  }
  return s;
}

export function resolveCourseThumbnailUrl(course) {
  return normalizeCourseThumbnailUrl(getCourseThumbnailSource(course));
}
