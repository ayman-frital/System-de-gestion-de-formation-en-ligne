import React from 'react';

/**
 * Accessible confirm modal. Replaces window.confirm with a modern, consistent UX.
 * @param {boolean} open
 * @param {string} title
 * @param {string} message
 * @param {string} confirmLabel - e.g. "Delete"
 * @param {string} cancelLabel - e.g. "Cancel"
 * @param {'danger'|'primary'} variant - danger = red confirm button
 * @param {() => void} onConfirm
 * @param {() => void} onCancel
 * @param {boolean} loading - disable buttons and show loading on confirm
 */
export default function ConfirmModal({
  open,
  title = 'Confirm',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!open) return null;

  const isDanger = variant === 'danger';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-desc"
    >
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={onCancel}
        onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        aria-hidden
      />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card-hover">
        <h2 id="confirm-title" className="text-lg font-semibold tracking-tight text-slate-900">
          {title}
        </h2>
        <p id="confirm-desc" className="mt-2 text-sm leading-relaxed text-slate-600">
          {message}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2 sm:gap-3">
          <button type="button" onClick={onCancel} disabled={loading} className="btn-secondary btn-sm">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={isDanger ? 'btn-danger btn-sm sm:px-5' : 'btn-primary btn-sm sm:px-5'}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Please wait…
              </span>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
