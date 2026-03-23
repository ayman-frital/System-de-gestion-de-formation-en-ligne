import React, { useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';
import CourseThumbnail from './CourseThumbnail.jsx';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

/**
 * Thumbnail field for instructor course form: upload to API, paste URL, preview, remove.
 * Saved value is stored on the course as `thumbnail` (root-relative or absolute URL).
 */
export default function CourseThumbnailEditor({ value, onChange, disabled }) {
  const fileInputRef = useRef(null);
  const blobRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [localPreview, setLocalPreview] = useState(null);

  const revokeBlob = () => {
    if (blobRef.current) {
      URL.revokeObjectURL(blobRef.current);
      blobRef.current = null;
    }
    setLocalPreview(null);
  };

  useEffect(() => () => {
    if (blobRef.current) URL.revokeObjectURL(blobRef.current);
  }, []);

  const handleUrlInput = (e) => {
    revokeBlob();
    setUploadError(null);
    onChange(e.target.value);
  };

  const handlePickFile = () => {
    if (disabled || uploading) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || disabled) return;

    setUploadError(null);
    revokeBlob();
    const url = URL.createObjectURL(file);
    blobRef.current = url;
    setLocalPreview(url);

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/api/upload/course-thumbnail', formData);
      const nextUrl = res.data?.url || res.data?.thumbnail;
      if (!nextUrl || typeof nextUrl !== 'string') {
        throw new Error('Invalid response from server');
      }
      onChange(nextUrl.trim());
      revokeBlob();
    } catch (err) {
      setUploadError(err.response?.data?.error || err.message || 'Upload failed');
      revokeBlob();
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    revokeBlob();
    setUploadError(null);
    onChange('');
  };

  const showPreview = localPreview || (value && String(value).trim());

  return (
    <div className="space-y-3">
      <div>
        <span className="block text-xs font-medium text-slate-700 mb-1">Course thumbnail</span>
        <p className="text-xs text-slate-500 mb-2">
          Upload an image (JPG, PNG, WebP, or GIF, max 5&nbsp;MB) or paste an image URL. This appears on course cards and the course page.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-video shrink-0">
          {localPreview ? (
            <img
              src={localPreview}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <CourseThumbnail thumbnail={value} imgClassName="h-full w-full object-cover" loading="eager" />
          )}
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px]">
              <span className="rounded-lg bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm">
                Uploading…
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              aria-label="Choose thumbnail image"
              disabled={disabled || uploading}
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={handlePickFile}
              disabled={disabled || uploading}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              {uploading ? 'Uploading…' : 'Choose image'}
            </button>
            {showPreview && !uploading && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={disabled}
                className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Remove
              </button>
            )}
          </div>

          <div>
            <label htmlFor="course-thumbnail-url" className="sr-only">
              Image URL (optional)
            </label>
            <input
              id="course-thumbnail-url"
              type="text"
              value={value}
              onChange={handleUrlInput}
              disabled={disabled || uploading}
              autoComplete="off"
              placeholder="https://… or path after upload"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
            />
          </div>

          {uploadError && (
            <p className="text-sm text-red-600" role="alert">
              {uploadError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
