import React, { useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { FailedLoadBlock, PermissionDeniedBlock } from '../components/RequestErrorAlert.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';
import { normalizeAvatarUrl } from '../utils/avatarUrl.js';

const inputBase =
  'w-full rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-sm text-slate-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-slate-400 transition-shadow focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25';

function ChevronLeftIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function ChatBubbleIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  );
}

function ReplyCountIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
    </svg>
  );
}

function ClockIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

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
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  } catch {
    return '';
  }
}

function AuthorAvatar({ author, size = 'md' }) {
  const url = normalizeAvatarUrl(author?.avatar);
  const initial = (author?.name || author?.email || '?').trim().charAt(0).toUpperCase() || '?';
  const sizeCls =
    size === 'xl' ? 'h-14 w-14 text-lg' : size === 'lg' ? 'h-11 w-11 text-base' : 'h-9 w-9 text-sm';

  if (url) {
    return (
      <img
        src={url}
        alt=""
        className={`${sizeCls} shrink-0 rounded-2xl object-cover shadow-md ring-2 ring-white ring-offset-2 ring-offset-slate-50`}
      />
    );
  }
  return (
    <div
      className={`${sizeCls} shrink-0 flex items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-600 to-indigo-700 font-semibold text-white shadow-md ring-2 ring-white ring-offset-2 ring-offset-slate-50`}
      aria-hidden
    >
      {initial}
    </div>
  );
}

function RoleBadge({ role }) {
  if (!role || role === 'student') return null;
  const label = role === 'admin' ? 'Admin' : 'Instructor';
  const cls =
    role === 'admin'
      ? 'bg-rose-50 text-rose-700 ring-rose-200/80'
      : 'bg-indigo-50 text-indigo-800 ring-indigo-200/80';
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ${cls}`}>
      {label}
    </span>
  );
}

function BackNavLink({ to, children }) {
  return (
    <Link
      to={to}
      className="group mb-6 inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-2 text-sm font-medium text-slate-600 shadow-sm backdrop-blur-sm transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-800 hover:shadow-md"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors group-hover:bg-indigo-100 group-hover:text-indigo-700">
        <ChevronLeftIcon className="h-4 w-4" />
      </span>
      {children}
    </Link>
  );
}

function AmbientBackground() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[28rem] w-[min(100%,56rem)] -translate-x-1/2 rounded-[40%] bg-gradient-to-b from-indigo-400/15 via-violet-400/8 to-transparent blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-40 right-0 -z-10 h-72 w-72 translate-x-1/4 rounded-full bg-emerald-400/10 blur-3xl"
      />
    </>
  );
}

export default function CourseDiscussion() {
  const { courseId, threadId } = useParams();
  const navigate = useNavigate();

  const [listLoading, setListLoading] = useState(!threadId);
  const [listError, setListError] = useState(null);
  const [courseTitle, setCourseTitle] = useState('');
  const [threads, setThreads] = useState([]);
  const [totalThreads, setTotalThreads] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 15;

  const [threadLoading, setThreadLoading] = useState(!!threadId);
  const [threadError, setThreadError] = useState(null);
  const [threadDetail, setThreadDetail] = useState(null);
  const [replies, setReplies] = useState([]);

  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState(null);

  const fetchList = useCallback(async () => {
    if (!courseId) return;
    setListLoading(true);
    setListError(null);
    try {
      const res = await api.get(`/api/learning/courses/${courseId}/discussion/threads`, {
        params: { page, limit },
      });
      setCourseTitle(res.data.course?.title || '');
      setThreads(res.data.threads || []);
      setTotalThreads(res.data.total ?? 0);
    } catch (err) {
      setListError(normalizeLoadError(err, 'Could not load discussion.'));
      setThreads([]);
      setTotalThreads(0);
    } finally {
      setListLoading(false);
    }
  }, [courseId, page, limit]);

  const fetchThread = useCallback(async () => {
    if (!courseId || !threadId) return;
    setThreadLoading(true);
    setThreadError(null);
    try {
      const res = await api.get(`/api/learning/courses/${courseId}/discussion/threads/${threadId}`);
      setCourseTitle(res.data.course?.title || '');
      setThreadDetail(res.data.thread);
      setReplies(res.data.replies?.items || []);
    } catch (err) {
      setThreadError(normalizeLoadError(err, 'Could not load this topic.'));
      setThreadDetail(null);
      setReplies([]);
    } finally {
      setThreadLoading(false);
    }
  }, [courseId, threadId]);

  useLayoutEffect(() => {
    if (threadId) {
      setThreadLoading(true);
      setThreadError(null);
      setThreadDetail(null);
      setReplies([]);
    } else {
      setListLoading(true);
      setListError(null);
    }
  }, [threadId]);

  useEffect(() => {
    if (threadId) {
      fetchThread();
    } else {
      fetchList();
    }
  }, [threadId, fetchThread, fetchList]);

  const handleCreateThread = async (e) => {
    e.preventDefault();
    setCreateError(null);
    const title = newTitle.trim();
    const body = newBody.trim();
    if (!title || !body) {
      setCreateError('Add a title and a message.');
      return;
    }
    setCreating(true);
    try {
      const res = await api.post(`/api/learning/courses/${courseId}/discussion/threads`, { title, body });
      const t = res.data.thread;
      setNewTitle('');
      setNewBody('');
      navigate(`/learning/${courseId}/discussion/${t._id}`);
    } catch (err) {
      setCreateError(getPermissionOrApiMessage(err, 'Could not start the topic.'));
    } finally {
      setCreating(false);
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!threadId) return;
    setReplyError(null);
    const body = replyBody.trim();
    if (!body) {
      setReplyError('Write a message.');
      return;
    }
    setReplying(true);
    try {
      const res = await api.post(`/api/learning/courses/${courseId}/discussion/threads/${threadId}/replies`, {
        body,
      });
      setReplyBody('');
      setReplies((prev) => [...prev, res.data.reply]);
      if (threadDetail && res.data.thread) {
        setThreadDetail((prev) =>
          prev
            ? {
                ...prev,
                replyCount: res.data.thread.replyCount,
                lastReplyAt: res.data.thread.lastReplyAt,
              }
            : prev
        );
      }
    } catch (err) {
      setReplyError(getPermissionOrApiMessage(err, 'Could not post your reply.'));
    } finally {
      setReplying(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalThreads / limit));

  if (threadId) {
    if (threadLoading && !threadDetail) {
      return (
        <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6">
          <AmbientBackground />
          <div className="animate-pulse space-y-6">
            <div className="h-11 w-48 rounded-full bg-slate-200/90" />
            <div className="h-32 rounded-3xl bg-gradient-to-r from-slate-200/90 via-slate-100/80 to-slate-200/70" />
            <div className="h-48 rounded-3xl bg-slate-200/70" />
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-slate-200/60" />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (threadError) {
      return (
        <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6">
          <AmbientBackground />
          <BackNavLink to={`/learning/${courseId}/discussion`}>All topics</BackNavLink>
          {threadError.permission ? (
            <PermissionDeniedBlock message={threadError.message} onRetry={fetchThread} />
          ) : (
            <FailedLoadBlock title="Could not load topic" message={threadError.message} onRetry={fetchThread} />
          )}
        </div>
      );
    }

    if (!threadDetail) return null;

    return (
      <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <AmbientBackground />

        <BackNavLink to={`/learning/${courseId}/discussion`}>All topics</BackNavLink>

        <PageHero
          variant="large"
          overlayVariant="indigo"
          className="mb-10 rounded-none shadow-none"
          title="Course discussion"
          subtitle={courseTitle ? `“${courseTitle}”` : 'Learn together with your cohort.'}
          breadcrumb={[
            { label: 'Courses', to: '/courses' },
            { label: courseTitle || 'Course', to: `/courses/${courseId}` },
            { label: 'Discussion', to: `/learning/${courseId}/discussion` },
            { label: threadDetail.title },
          ]}
        />

        <article className="mb-10 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/5 ring-1 ring-slate-900/5">
          <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500" aria-hidden />
          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <AuthorAvatar author={threadDetail.author} size="xl" />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.65rem] leading-snug">
                  {threadDetail.title}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                  <span className="font-semibold text-slate-800">{threadDetail.author?.name || 'Member'}</span>
                  <RoleBadge role={threadDetail.author?.role} />
                  <span className="hidden text-slate-300 sm:inline" aria-hidden>
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <ClockIcon className="h-3.5 w-3.5 text-slate-400" />
                    <time dateTime={threadDetail.createdAt}>{formatWhen(threadDetail.createdAt)}</time>
                  </span>
                </div>
                <div className="mt-6">
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">{threadDetail.body}</p>
                </div>
              </div>
            </div>
          </div>
        </article>

        <section className="mb-10" aria-labelledby="replies-heading">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 id="replies-heading" className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
              Conversation
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              <ReplyCountIcon className="h-3.5 w-3.5 text-indigo-500" />
              {threadDetail.replyCount ?? replies.length}{' '}
              {threadDetail.replyCount === 1 ? 'reply' : 'replies'}
            </span>
          </div>

          {replies.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-gradient-to-b from-slate-50/90 to-white px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                <ChatBubbleIcon className="h-7 w-7" />
              </div>
              <p className="text-base font-semibold text-slate-800">No replies yet</p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-600">Share a thought below and kick off the thread.</p>
            </div>
          ) : (
            <ul className="relative space-y-4 pl-0 sm:pl-2">
              <span
                className="absolute left-[1.125rem] top-3 bottom-3 hidden w-px bg-gradient-to-b from-indigo-200 via-slate-200 to-transparent sm:block"
                aria-hidden
              />
              {replies.map((r) => (
                <li key={r._id} className="relative">
                  <div className="group rounded-2xl border border-slate-100 bg-gradient-to-br from-white to-slate-50/80 p-5 shadow-sm transition-all duration-200 hover:border-indigo-100 hover:shadow-md sm:ml-8">
                    <div className="flex gap-4">
                      <div className="relative shrink-0">
                        <AuthorAvatar author={r.author} />
                        <span
                          className="absolute -left-1 top-1/2 hidden h-2 w-2 -translate-x-[1.15rem] -translate-y-1/2 rounded-full border-2 border-white bg-indigo-400 shadow sm:block"
                          aria-hidden
                        />
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold text-slate-900">{r.author?.name || 'Member'}</span>
                          <RoleBadge role={r.author?.role} />
                          <span className="text-slate-300">·</span>
                          <time className="text-xs font-medium text-slate-500" dateTime={r.createdAt}>
                            {formatWhen(r.createdAt)}
                          </time>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">{r.body}</p>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-3xl border border-indigo-200/60 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/40 p-6 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-100/60 sm:p-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Add a reply</h3>
              <p className="mt-1 text-sm text-slate-600">Tips, questions, or encouragement for your classmates.</p>
            </div>
          </div>
          <form onSubmit={handleReply} className="mt-6 space-y-4">
            <label htmlFor="reply-body" className="sr-only">
              Your reply
            </label>
            <textarea
              id="reply-body"
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              rows={4}
              placeholder="Write your reply…"
              className={inputBase}
            />
            {replyError && (
              <p className="flex items-center gap-2 text-sm text-red-600">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden />
                {replyError}
              </p>
            )}
            <div className="flex justify-end border-t border-indigo-100/80 pt-4">
              <button
                type="submit"
                disabled={replying}
                className="inline-flex min-w-[8.5rem] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60"
              >
                {replying ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Posting…
                  </>
                ) : (
                  'Post reply'
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  if (listLoading) {
    return (
      <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <AmbientBackground />
        <div className="animate-pulse space-y-6">
          <div className="h-11 w-56 rounded-full bg-slate-200/90" />
          <div className="h-40 rounded-3xl bg-gradient-to-r from-indigo-100/80 via-slate-100/80 to-violet-100/60" />
          <div className="h-52 rounded-3xl bg-slate-200/70" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/55" />
          ))}
        </div>
      </div>
    );
  }

  if (listError) {
    return (
      <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <AmbientBackground />
        <BackNavLink to={`/learning/${courseId}`}>Back to learning</BackNavLink>
        {listError.permission ? (
          <PermissionDeniedBlock message={listError.message} onRetry={fetchList} />
        ) : (
          <FailedLoadBlock title="Could not load discussion" message={listError.message} onRetry={fetchList} />
        )}
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <AmbientBackground />

      <BackNavLink to={`/learning/${courseId}`}>Back to learning</BackNavLink>

      <PageHero
        variant="large"
        overlayVariant="indigo"
        className="mb-10 rounded-none shadow-none"
        title="Course discussion"
        subtitle="Ask questions, share notes, and learn with others enrolled in this course."
        breadcrumb={[
          { label: 'Courses', to: '/courses' },
          { label: courseTitle || 'Course', to: `/courses/${courseId}` },
          { label: 'Discussion' },
        ]}
      />

      <section className="relative mb-12 overflow-hidden rounded-3xl border border-indigo-200/50 bg-gradient-to-br from-white via-indigo-50/40 to-violet-50/30 p-6 shadow-xl shadow-indigo-500/5 ring-1 ring-indigo-100/50 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-400/20 blur-2xl"
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-lg shadow-indigo-600/30">
            <ChatBubbleIcon className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Start a topic</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Only learners enrolled in this course can read and post—your space to collaborate.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateThread} className="relative mt-8 space-y-5 border-t border-indigo-100/70 pt-8">
          <div className="grid gap-5 sm:grid-cols-1">
            <div>
              <label htmlFor="topic-title" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Title
              </label>
              <input
                id="topic-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Stuck on the mid-module exercise"
                className={inputBase}
              />
            </div>
            <div>
              <label htmlFor="topic-body" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Message
              </label>
              <textarea
                id="topic-body"
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                rows={5}
                placeholder="What would you like to discuss?"
                className={`${inputBase} min-h-[8rem] resize-y`}
              />
            </div>
          </div>
          {createError && (
            <p className="flex items-center gap-2 text-sm text-red-600">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden />
              {createError}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex min-w-[9rem] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60"
            >
              {creating ? (
                <>
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Posting…
                </>
              ) : (
                'Post topic'
              )}
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="topics-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="topics-heading" className="text-xl font-bold tracking-tight text-slate-900">
              Topics
            </h2>
            <p className="mt-1 text-sm text-slate-500">Open a thread to read the full conversation.</p>
          </div>
          {totalThreads > 0 && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-600">
              {totalThreads} total
            </span>
          )}
        </div>

        {threads.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-gradient-to-b from-slate-50 to-white px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 text-slate-400 ring-1 ring-slate-200/80">
              <ChatBubbleIcon className="h-8 w-8" />
            </div>
            <p className="text-lg font-semibold text-slate-800">No topics yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-600">Be the first to start a conversation using the form above.</p>
          </div>
        ) : (
          <ul className="space-y-4">
            {threads.map((t) => (
              <li key={t._id}>
                <Link
                  to={`/learning/${courseId}/discussion/${t._id}`}
                  className="group relative block overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm ring-1 ring-slate-900/5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:p-6"
                >
                  <span
                    className="absolute inset-y-0 left-0 w-1 rounded-l-2xl bg-gradient-to-b from-indigo-500 to-violet-500 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                    aria-hidden
                  />
                  <div className="flex gap-4 pl-0 sm:gap-5 sm:pl-1">
                    <div className="shrink-0 pt-0.5">
                      <AuthorAvatar author={t.author} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-slate-900 transition-colors group-hover:text-indigo-900 line-clamp-2">
                        {t.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">{t.body}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">{t.author?.name || 'Member'}</span>
                        <RoleBadge role={t.author?.role} />
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <ReplyCountIcon className="h-3.5 w-3.5 text-indigo-400" />
                          <span className="font-medium text-slate-600">
                            {t.replyCount ?? 0} {t.replyCount === 1 ? 'reply' : 'replies'}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ClockIcon className="h-3.5 w-3.5 text-slate-400" />
                          <span>{formatWhen(t.lastReplyAt)}</span>
                        </span>
                      </div>
                    </div>
                    <div className="hidden shrink-0 self-center text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-400 sm:block" aria-hidden>
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-35"
            >
              <ChevronLeftIcon className="h-4 w-4" />
              Previous
            </button>
            <span className="min-w-[7rem] text-center text-sm font-medium tabular-nums text-slate-600">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-35"
            >
              Next
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
