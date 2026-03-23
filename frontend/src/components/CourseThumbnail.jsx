import React, { useEffect, useMemo, useState } from 'react';
import { getCourseThumbnailSource, normalizeCourseThumbnailUrl } from '../utils/courseThumbnail.js';

function CardPlaceholder({ className = '' }) {
  return (
    <div className={`flex h-full w-full items-center justify-center bg-slate-200 text-slate-400 ${className}`} aria-hidden>
      <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    </div>
  );
}

/**
 * Course hero / listing image: normalizes URL, handles load errors (no broken icon), optional legacy `image` via `course`.
 */
export default function CourseThumbnail({
  course,
  thumbnail: thumbnailProp,
  variant = 'card',
  className = '',
  imgClassName = '',
  loading = 'lazy',
}) {
  const raw = thumbnailProp !== undefined && thumbnailProp !== null
    ? String(thumbnailProp).trim() || null
    : getCourseThumbnailSource(course);
  const src = useMemo(() => normalizeCourseThumbnailUrl(raw), [raw]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImg = Boolean(src) && !failed;

  if (!showImg) {
    if (variant === 'hero') {
      return (
        <div
          className={`h-full w-full min-h-[12rem] bg-gradient-to-br from-slate-800 to-slate-700 ${className}`}
          aria-hidden
        />
      );
    }
    return <CardPlaceholder className={className} />;
  }

  return (
    <img
      src={src}
      alt=""
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={imgClassName || `h-full w-full object-cover ${className}`}
    />
  );
}
