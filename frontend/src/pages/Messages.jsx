import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { FailedLoadBlock } from '../components/RequestErrorAlert.jsx';
import { normalizeLoadError } from '../utils/apiErrors.js';
import { normalizeAvatarUrl } from '../utils/avatarUrl.js';

const inputBase = 'input-field px-4 py-3';

function formatWhen(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = Date.now();
    const diff = now - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return '';
  }
}

function PeerAvatar({ user, size = 'md' }) {
  const url = normalizeAvatarUrl(user?.avatar);
  const initial = (user?.name || user?.email || '?').trim().charAt(0).toUpperCase() || '?';
  const sizeCls =
    size === 'lg' ? 'h-12 w-12 text-base' : size === 'sm' ? 'h-9 w-9 text-xs' : 'h-10 w-10 text-sm';

  if (url) {
    return <img src={url} alt="" className={`${sizeCls} shrink-0 rounded-2xl object-cover ring-2 ring-white`} />;
  }
  return (
    <div
      className={`${sizeCls} shrink-0 flex items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 font-semibold text-white ring-2 ring-white`}
      aria-hidden
    >
      {initial}
    </div>
  );
}

export default function Messages() {
  const navigate = useNavigate();
  const { peerId } = useParams();
  const listRef = useRef(null);
  const bottomRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState(null);

  const [threadPeer, setThreadPeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [threadError, setThreadError] = useState(null);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [deletingMessageId, setDeletingMessageId] = useState(null);

  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const fetchConversations = useCallback(async () => {
    setListError(null);
    try {
      const res = await api.get('/api/messages/conversations');
      setConversations(Array.isArray(res.data?.conversations) ? res.data.conversations : []);
    } catch (err) {
      setListError(normalizeLoadError(err, 'Failed to load conversations'));
      setConversations([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadThread = useCallback(async (id) => {
    if (!id) {
      setThreadPeer(null);
      setMessages([]);
      setThreadError(null);
      return;
    }
    setLoadingThread(true);
    setThreadError(null);
    try {
      const res = await api.get(`/api/messages/with/${id}`);
      setThreadPeer(res.data?.peer || null);
      setMessages(Array.isArray(res.data?.messages) ? res.data.messages : []);
      try {
        await api.post(`/api/messages/with/${id}/read`);
      } catch (_) {
        /* non-fatal */
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.peer?._id === id ? { ...c, unreadCount: 0 } : c
        )
      );
    } catch (err) {
      setThreadError(normalizeLoadError(err, 'Failed to load messages'));
      setThreadPeer(null);
      setMessages([]);
    } finally {
      setLoadingThread(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!peerId) {
      setThreadPeer(null);
      setMessages([]);
      setThreadError(null);
      return;
    }
    loadThread(peerId);
  }, [peerId, loadThread]);

  useEffect(() => {
    const t = setInterval(() => {
      fetchConversations();
      if (peerId && !draft.trim() && !sending) loadThread(peerId);
    }, 15000);
    return () => clearInterval(t);
  }, [fetchConversations, loadThread, peerId, draft, sending]);

  useEffect(() => {
    if (!bottomRef.current || !peerId) return;
    bottomRef.current.scrollIntoView({ behavior: 'auto' });
  }, [messages, peerId, loadingThread]);

  useEffect(() => {
    const q = searchQ.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      try {
        const res = await api.get('/api/messages/students/search', { params: { q } });
        setSearchResults(Array.isArray(res.data?.users) ? res.data.users : []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);
    return () => clearTimeout(handle);
  }, [searchQ]);

  const totalUnread = useMemo(
    () => conversations.reduce((s, c) => s + (Number(c.unreadCount) || 0), 0),
    [conversations]
  );

  const openPeer = (id) => {
    if (!id) return;
    navigate(`/messages/${id}`);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !peerId || sending) return;
    setSendError(null);
    setSending(true);
    try {
      const res = await api.post('/api/messages', { recipientId: peerId, body: text });
      const msg = res.data?.message;
      if (msg) setMessages((prev) => [...prev, msg]);
      setDraft('');
      fetchConversations();
    } catch (err) {
      const msg = err?.response?.data?.error || 'Could not send';
      setSendError(msg);
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId, scope) => {
    if (!messageId || !scope || deletingMessageId) return;
    const confirmText =
      scope === 'everyone'
        ? 'Delete this message for everyone? This cannot be undone.'
        : 'Delete this message only for you?';
    if (!window.confirm(confirmText)) return;

    setSendError(null);
    setDeletingMessageId(messageId);
    try {
      await api.delete(`/api/messages/${messageId}`, { data: { scope } });
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
      fetchConversations();
    } catch (err) {
      const msg = err?.response?.data?.error || 'Could not delete message';
      setSendError(msg);
    } finally {
      setDeletingMessageId(null);
    }
  };

  const showMobileThread = Boolean(peerId);

  return (
    <div className="space-y-6">
      <PageHero
        variant="large"
        overlayVariant="indigo"
        className="rounded-none shadow-none"
        title="Messages"
        subtitle="Private conversations with other students."
      />

      {totalUnread > 0 && (
        <p className="text-sm text-slate-600">
          You have{' '}
          <span className="font-semibold text-slate-900">
            {totalUnread} unread {totalUnread === 1 ? 'message' : 'messages'}
          </span>
          .
        </p>
      )}

      <div className="flex min-h-[480px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm md:flex-row md:min-h-[560px]">
        <aside
          className={`flex w-full flex-col border-b border-slate-200 md:w-[340px] md:shrink-0 md:border-b-0 md:border-r ${
            showMobileThread ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="border-b border-slate-100 p-4">
            <label className="block text-xs font-medium uppercase tracking-wide text-slate-500">Find a student</label>
            <input
              type="search"
              className={`${inputBase} mt-2`}
              placeholder="Search by name or email…"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              autoComplete="off"
            />
            {searchQ.trim().length >= 2 && (
              <div className="mt-2 max-h-48 overflow-auto rounded-xl border border-slate-100 bg-slate-50/80">
                {searching && <p className="px-3 py-2 text-xs text-slate-500">Searching…</p>}
                {!searching && searchResults.length === 0 && (
                  <p className="px-3 py-2 text-xs text-slate-500">No students match.</p>
                )}
                {!searching &&
                  searchResults.map((u) => (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => {
                        setSearchQ('');
                        setSearchResults([]);
                        openPeer(u._id);
                      }}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-white"
                    >
                      <PeerAvatar user={u} size="sm" />
                      <span className="min-w-0 flex-1 truncate font-medium text-slate-900">{u.name}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto" ref={listRef}>
            {loadingList && <p className="p-4 text-sm text-slate-500">Loading conversations…</p>}
            {listError && (
              <div className="p-4">
                <FailedLoadBlock message={listError.message} onRetry={fetchConversations} />
              </div>
            )}
            {!loadingList && !listError && conversations.length === 0 && (
              <p className="p-4 text-sm text-slate-500">No messages yet. Search for a student to start.</p>
            )}
            {!loadingList &&
              conversations.map((c) => {
                const active = peerId && c.peer?._id === peerId;
                return (
                  <button
                    key={c.peer._id}
                    type="button"
                    onClick={() => openPeer(c.peer._id)}
                    className={`flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                      active ? 'bg-indigo-50/80' : ''
                    }`}
                  >
                    <PeerAvatar user={c.peer} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium text-slate-900">{c.peer.name}</span>
                        {(c.unreadCount || 0) > 0 && (
                          <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
                            {c.unreadCount > 99 ? '99+' : c.unreadCount}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                        {c.lastMessage?.sentByMe ? 'You: ' : ''}
                        {c.lastMessage?.body || '—'}
                      </span>
                      <span className="mt-1 text-[10px] text-slate-400">{formatWhen(c.lastMessage?.createdAt)}</span>
                    </span>
                  </button>
                );
              })}
          </div>
        </aside>

        <section
          className={`flex min-h-[360px] flex-1 flex-col bg-slate-50/50 ${!showMobileThread ? 'hidden md:flex' : 'flex'}`}
        >
          <div className="flex items-center gap-3 border-b border-slate-200/80 bg-white px-4 py-3 md:px-5">
            <button
              type="button"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
              onClick={() => navigate('/messages')}
              aria-label="Back to conversations"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            {threadPeer ? (
              <>
                <PeerAvatar user={threadPeer} size="md" />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold text-slate-900">{threadPeer.name}</h2>
                  <p className="truncate text-xs text-slate-500">{threadPeer.email}</p>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">Select a conversation</p>
            )}
          </div>

          {!peerId && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center text-slate-500">
              <svg className="h-12 w-12 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
              <p className="max-w-sm text-sm">Choose someone from the list or search for a student to begin.</p>
            </div>
          )}

          {peerId && loadingThread && (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">Loading…</div>
          )}

          {peerId && threadError && (
            <div className="flex-1 p-6">
              <FailedLoadBlock message={threadError.message} onRetry={() => loadThread(peerId)} />
              <p className="mt-4 text-center text-sm">
                <Link to="/messages" className="text-indigo-600 hover:underline">
                  Back to inbox
                </Link>
              </p>
            </div>
          )}

          {peerId && !loadingThread && !threadError && (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 md:px-6">
                {messages.map((m) => (
                  <div key={m._id} className={`flex ${m.sentByMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                        m.sentByMe
                          ? 'rounded-br-md bg-indigo-600 text-white'
                          : 'rounded-bl-md border border-slate-200/90 bg-white text-slate-900'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.body}</p>
                      <p
                        className={`mt-1 text-[10px] ${m.sentByMe ? 'text-indigo-100' : 'text-slate-400'}`}
                      >
                        {formatWhen(m.createdAt)}
                      </p>
                      <div className={`mt-1 flex gap-2 text-[10px] ${m.sentByMe ? '' : 'justify-end'}`}>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(m._id, 'me')}
                          disabled={deletingMessageId === m._id}
                          className="underline underline-offset-2 opacity-90 hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Delete for me
                        </button>
                        {m.sentByMe && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(m._id, 'everyone')}
                            disabled={deletingMessageId === m._id}
                            className="underline underline-offset-2 opacity-90 hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Delete for everyone
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} className="border-t border-slate-200 bg-white p-4 md:p-5">
                {sendError && <p className="mb-2 text-xs text-rose-600">{sendError}</p>}
                <div className="flex gap-2">
                  <textarea
                    className={`${inputBase} min-h-[44px] resize-none`}
                    rows={2}
                    placeholder="Write a message…"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="shrink-0 self-end rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sending ? '…' : 'Send'}
                  </button>
                </div>
                <p className="mt-2 text-[10px] text-slate-400">Enter to send · Shift+Enter for new line</p>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
