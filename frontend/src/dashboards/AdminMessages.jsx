import React, { useCallback, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { DashboardLoadError } from '../components/RequestErrorAlert.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';

function formatWhen(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return '';
  }
}

export default function AdminMessages() {
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [markingId, setMarkingId] = useState(null);
  const newCount = useMemo(() => messages.filter((m) => m.status === 'new').length, [messages]);
  const readCount = useMemo(() => messages.filter((m) => m.status === 'read').length, [messages]);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/contact/admin/messages');
      setMessages(Array.isArray(res.data?.messages) ? res.data.messages : []);
    } catch (err) {
      setError(normalizeLoadError(err, 'Failed to load contact messages'));
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleMarkRead = async (messageId) => {
    setMarkingId(messageId);
    try {
      await api.put(`/api/contact/admin/messages/${messageId}/read`);
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, status: 'read' } : m)));
      toast.success('Message marked as read.');
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to update message.'));
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <div className="page-section space-y-6">
      <PageHero
        variant="compact"
        overlayVariant="indigo"
        align="left"
        className="rounded-3xl shadow-none"
        title="Contact messages"
        subtitle="Read inbound contact requests and track status."
      />

      <section className="section-block">
        <div className="flex items-center justify-between">
          <h3 className="section-heading">
            Messages <span className="badge-neutral ml-2 align-middle">{messages.length}</span>
          </h3>
          <div className="flex items-center gap-2">
            <span className="badge-warning">New: {newCount}</span>
            <span className="badge-success">Read: {readCount}</span>
            <button type="button" onClick={fetchMessages} className="btn-secondary btn-sm">
              Refresh
            </button>
          </div>
        </div>

        {loading && (
          <div className="grid gap-3">
            <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        )}
        {error && <DashboardLoadError error={error} onRetry={fetchMessages} />}

        {!loading && !error && messages.length === 0 && (
          <div className="surface-muted px-8 py-10 text-center">
            <div className="empty-state-icon mb-3">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M7 8h10M7 12h7m-7 4h10" />
                <rect x="4" y="5" width="16" height="14" rx="2" strokeWidth="1.6" />
              </svg>
            </div>
            <p className="font-semibold text-slate-800">No contact messages</p>
            <p className="mt-1 text-sm text-slate-500">New learner/support requests will appear here.</p>
          </div>
        )}

        {!loading && !error && messages.length > 0 && (
          <div className="grid gap-3">
            {messages.map((m) => (
              <article
                key={m._id}
                className={`rounded-2xl border p-4 ${m.status === 'new' ? 'border-indigo-200 bg-indigo-50/40' : 'border-slate-200/90 bg-white'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="card-title">{m.subject}</h4>
                  <span className={m.status === 'new' ? 'badge-warning' : 'badge-success'}>
                    {m.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  From: {m.sender?.name || 'Unknown user'} ({m.sender?.email || '—'}) · {formatWhen(m.createdAt)}
                </p>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{m.body}</p>
                {m.status === 'new' && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => handleMarkRead(m._id)}
                      disabled={markingId === m._id}
                      className="btn-secondary btn-sm"
                    >
                      {markingId === m._id ? 'Updating…' : 'Mark as read'}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
