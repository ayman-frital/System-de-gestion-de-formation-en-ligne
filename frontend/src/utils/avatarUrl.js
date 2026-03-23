import { normalizeCourseThumbnailUrl } from './courseThumbnail.js';

/** Resolve avatar string (absolute URL or root-relative `/uploads/...`) for <img src>. */
export function normalizeAvatarUrl(raw) {
  return normalizeCourseThumbnailUrl(raw);
}
