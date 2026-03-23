/**
 * Resolves how a lesson video URL should be played in the learning UI.
 * YouTube (and similar) page URLs are not valid <video src> targets — they need an embed iframe.
 */

function parseYouTubeId(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;

  let url;
  try {
    url = new URL(s.includes('://') ? s : `https://${s}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();

  const idFromSegment = (segment) => {
    if (!segment) return null;
    const id = String(segment).split('?')[0];
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  };

  if (host === 'youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0];
    return idFromSegment(seg);
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'embed' && parts[1]) return idFromSegment(parts[1]);
    if (parts[0] === 'shorts' && parts[1]) return idFromSegment(parts[1]);
    if (parts[0] === 'live' && parts[1]) return idFromSegment(parts[1]);
    const v = url.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  }

  return null;
}

function parseVimeoId(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;

  let url;
  try {
    url = new URL(s.includes('://') ? s : `https://${s}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();

  if (host === 'player.vimeo.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'video' && parts[1] && /^\d+$/.test(parts[1])) return parts[1];
  }

  if (host === 'vimeo.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'channels' && parts[2] && /^\d+$/.test(parts[2])) return parts[2];
    if (parts[0] === 'video' && parts[1] && /^\d+$/.test(parts[1])) return parts[1];
    if (parts[0] && /^\d+$/.test(parts[0])) return parts[0];
  }

  return null;
}

/**
 * @param {string | null | undefined} videoUrl
 * @returns {{ type: 'iframe'; embedSrc: string; provider: 'youtube' | 'vimeo' } | { type: 'video'; src: string } | { type: 'none' }}
 */
export function resolveLessonVideoPlayback(videoUrl) {
  if (videoUrl == null || typeof videoUrl !== 'string') return { type: 'none' };
  const trimmed = videoUrl.trim();
  if (!trimmed) return { type: 'none' };

  const yt = parseYouTubeId(trimmed);
  if (yt) {
    return {
      type: 'iframe',
      provider: 'youtube',
      embedSrc: `https://www.youtube.com/embed/${encodeURIComponent(yt)}?rel=0`,
    };
  }

  const vm = parseVimeoId(trimmed);
  if (vm) {
    return {
      type: 'iframe',
      provider: 'vimeo',
      embedSrc: `https://player.vimeo.com/video/${encodeURIComponent(vm)}`,
    };
  }

  return { type: 'video', src: trimmed };
}
