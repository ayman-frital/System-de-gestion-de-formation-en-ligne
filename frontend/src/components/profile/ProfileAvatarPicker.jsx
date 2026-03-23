import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiErrorMessage } from '../../utils/apiErrors.js';
import { normalizeAvatarUrl } from '../../utils/avatarUrl.js';
import { getInitials } from './profileShared.jsx';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

function CameraIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

/**
 * Instagram-style avatar: circular image, hover overlay + camera, file picker, blob preview, auto-upload to API.
 *
 * @param {object} props
 * @param {string} props.avatarUrl — stored value (absolute or `/uploads/...`)
 * @param {(url: string) => void} props.onAvatarUrlChange — receives server path/URL after upload or manual edits elsewhere
 * @param {string} props.name
 * @param {string} props.email
 * @param {string} [props.className] — outer wrapper
 */
export default function ProfileAvatarPicker({ avatarUrl, onAvatarUrlChange, name, email, className = '' }) {
  const toast = useToast();
  const fileRef = useRef(null);
  const previewBlobRef = useRef(null);

  const [previewBlobUrl, setPreviewBlobUrl] = useState(null);
  const [uploading, setUploading] = useState(false);

  const revokePreview = useCallback(() => {
    if (previewBlobRef.current) {
      URL.revokeObjectURL(previewBlobRef.current);
      previewBlobRef.current = null;
    }
    setPreviewBlobUrl(null);
  }, []);

  useEffect(() => {
    return () => revokePreview();
  }, [revokePreview]);

  const displaySrc = previewBlobUrl || normalizeAvatarUrl(avatarUrl?.trim()) || null;
  const showImage = Boolean(displaySrc);

  const openPicker = () => {
    if (uploading) return;
    fileRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
      toast.error('Please choose a JPEG, PNG, WebP, or GIF image.');
      return;
    }

    revokePreview();
    const blobUrl = URL.createObjectURL(file);
    previewBlobRef.current = blobUrl;
    setPreviewBlobUrl(blobUrl);

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/api/upload/avatar', formData);
      const url = res.data?.url;
      if (!url || typeof url !== 'string') {
        throw new Error('Invalid response from server');
      }
      onAvatarUrlChange(url);
      revokePreview();
      toast.success('Photo updated');
    } catch (err) {
      revokePreview();
      toast.error(getApiErrorMessage(err, 'Could not upload photo.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`relative shrink-0 ${className}`}>
      <input ref={fileRef} type="file" accept={ACCEPT} className="sr-only" onChange={handleFileChange} />

      <button
        type="button"
        onClick={openPicker}
        disabled={uploading}
        className="group relative block h-28 w-28 rounded-full border-2 border-white shadow-lg ring-2 ring-slate-100 transition-transform duration-200 hover:ring-indigo-200/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-wait sm:h-32 sm:w-32"
        aria-label="Change profile photo"
      >
        {showImage ? (
          <img src={displaySrc} alt="" className="h-full w-full rounded-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-700 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {getInitials(name, email)}
          </div>
        )}

        {/* Hover overlay */}
        <span
          className="pointer-events-none absolute inset-0 z-[1] rounded-full bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden
        />

        {/* Camera control — bottom-right, above overlay */}
        <span
          className="pointer-events-none absolute bottom-1 right-1 z-[2] flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-md opacity-0 ring-1 ring-black/5 transition-all duration-200 group-hover:scale-105 group-hover:opacity-100 group-hover:shadow-lg group-focus-visible:opacity-100"
          aria-hidden
        >
          <CameraIcon className="h-4 w-4" />
        </span>

        {uploading ? (
          <span className="absolute inset-0 z-[3] flex items-center justify-center rounded-full bg-black/50">
            <span
              className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white"
              aria-hidden
            />
          </span>
        ) : null}
      </button>
    </div>
  );
}
