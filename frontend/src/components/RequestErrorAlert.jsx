import React from 'react';

/** Amber panel for 403 / “no permission” — user stays signed in. */
export function PermissionDeniedBlock({ message, onRetry }) {
  return (
    <div className="alert-warning">
      <p className="text-sm font-semibold">Access restricted</p>
      <p className="mt-1 text-xs leading-relaxed text-amber-900/85">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary btn-sm mt-3">
          Try again
        </button>
      )}
    </div>
  );
}

export function FailedLoadBlock({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="alert-error">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-red-800/90">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary btn-sm mt-3 border-red-100 bg-white text-red-900 hover:bg-red-50">
          Try again
        </button>
      )}
    </div>
  );
}

/**
 * @param {null | { message: string, permission?: boolean } | string} error
 * @param {string} [failedTitle]
 */
export function DashboardLoadError({ error, onRetry, failedTitle = 'Something went wrong' }) {
  if (error == null) return null;
  if (typeof error === 'object' && error.permission) {
    return <PermissionDeniedBlock message={error.message} onRetry={onRetry} />;
  }
  const msg = typeof error === 'string' ? error : error.message;
  return <FailedLoadBlock title={failedTitle} message={msg} onRetry={onRetry} />;
}
