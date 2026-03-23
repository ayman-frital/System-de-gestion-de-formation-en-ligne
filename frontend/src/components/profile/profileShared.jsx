import React from 'react';
import { Link } from 'react-router-dom';
import { normalizeAvatarUrl } from '../../utils/avatarUrl.js';

/** @type {string} */
export const profileInputClass =
  'w-full rounded-xl border border-slate-200/90 bg-slate-50/40 px-3 py-2 text-sm text-slate-800 shadow-sm transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300/90 hover:bg-white focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15';

/** @type {string} */
export const profileLabelClass = 'block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500';

export function formatJoinedShort(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function getInitials(name, email) {
  if (name && typeof name === 'string') {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    if (parts[0]?.length) return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && typeof email === 'string') return email.slice(0, 2).toUpperCase();
  return '?';
}

export function roleLabel(role) {
  if (role === 'admin') return 'Administrator';
  if (role === 'instructor') return 'Instructor';
  return 'Student';
}

export function roleBadgeStyles(role) {
  if (role === 'admin') return 'border-violet-200/80 bg-violet-50 text-violet-800';
  if (role === 'instructor') return 'border-emerald-200/80 bg-emerald-50 text-emerald-800';
  return 'border-indigo-200/80 bg-indigo-50 text-indigo-800';
}

function StatItem({ value, label }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-2 py-1 text-center">
      <span className="text-lg font-semibold tabular-nums tracking-tight text-slate-900 sm:text-xl">{value}</span>
      <span className="mt-0.5 max-w-[6rem] text-[10px] font-medium uppercase leading-tight tracking-wider text-slate-500 sm:max-w-none sm:text-[11px]">
        {label}
      </span>
    </div>
  );
}

function StatRowSeparator() {
  return <div className="hidden h-10 w-px shrink-0 bg-gradient-to-b from-transparent via-slate-200 to-transparent sm:block" aria-hidden />;
}

/**
 * Instagram-style micro stats (3 columns): role-specific labels.
 */
export function ProfileMicroStatsRow({ role, stats }) {
  if (!stats) return null;

  let items = null;
  if (role === 'student') {
    items = (
      <>
        <StatItem value={stats.enrolledCoursesCount ?? 0} label="Courses" />
        <StatRowSeparator />
        <StatItem value={stats.certificatesCount ?? 0} label="Certificates" />
        <StatRowSeparator />
        <StatItem value={`${stats.averageProgressPercent ?? 0}%`} label="Progress" />
      </>
    );
  } else if (role === 'instructor') {
    items = (
      <>
        <StatItem value={stats.createdCoursesCount ?? 0} label="Courses" />
        <StatRowSeparator />
        <StatItem value={stats.publishedCoursesCount ?? 0} label="Published" />
        <StatRowSeparator />
        <StatItem value={stats.totalStudentEnrollments ?? 0} label="Learners" />
      </>
    );
  } else if (role === 'admin') {
    items = (
      <>
        <StatItem value={stats.totalUsers ?? 0} label="Users" />
        <StatRowSeparator />
        <StatItem value={stats.totalCourses ?? 0} label="Courses" />
        <StatRowSeparator />
        <StatItem value={stats.totalEnrollments ?? 0} label="Enrollments" />
      </>
    );
  }

  if (!items) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white/60 shadow-md shadow-slate-200/40 backdrop-blur-sm">
      <div className="flex flex-wrap items-stretch justify-between gap-y-3 px-1 py-3 sm:flex-nowrap sm:px-2 sm:py-4">
        {items}
      </div>
      {role === 'admin' ? (
        <div className="border-t border-slate-100/90 bg-slate-50/50 px-4 py-2 text-center text-[11px] text-slate-500">
          Platform tools:{' '}
          <Link to="/dashboard/admin" className="font-medium text-indigo-600 transition-colors hover:text-indigo-500">
            Admin console
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function ProfileIdentityHeader({ name, email, avatar, role, joinedAt, bioDisplay }) {
  const bioClamped = bioDisplay?.trim();

  return (
    <header className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-lg shadow-slate-200/50 ring-1 ring-slate-100/80">
      <div className="relative px-4 pb-5 pt-6 sm:px-6 sm:pb-6 sm:pt-7">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-indigo-50/90 via-slate-50/40 to-transparent sm:h-28"
          aria-hidden
        />
        <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-end sm:gap-8 sm:pb-1">
          <div className="relative shrink-0">
            <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-indigo-400/30 via-white to-violet-300/25 blur-sm" aria-hidden />
            {avatar?.trim() ? (
              <img
                src={normalizeAvatarUrl(avatar.trim()) || avatar.trim()}
                alt=""
                className="relative h-28 w-28 rounded-full border-[3px] border-white object-cover shadow-xl shadow-slate-300/40 ring-2 ring-slate-100 sm:h-32 sm:w-32"
              />
            ) : (
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-[3px] border-white bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-700 text-2xl font-bold tracking-tight text-white shadow-xl shadow-indigo-300/35 ring-2 ring-slate-100 sm:h-32 sm:w-32 sm:text-3xl">
                {getInitials(name, email)}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 text-center sm:pb-1 sm:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.65rem] sm:leading-tight">
              {name || 'Your name'}
            </h1>
            <p className="mt-1 truncate text-sm text-slate-500" title={email}>
              {email || '—'}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide shadow-sm ${roleBadgeStyles(role)}`}
              >
                {roleLabel(role)}
              </span>
              <span className="text-xs text-slate-400">Joined {formatJoinedShort(joinedAt)}</span>
            </div>

            {bioClamped ? (
              <p className="mt-4 line-clamp-3 max-w-xl text-left text-sm leading-relaxed text-slate-600 sm:mx-0 sm:text-[15px]">
                {bioClamped}
              </p>
            ) : (
              <p className="mt-4 text-sm text-slate-400">No bio yet.</p>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function ProfilePageShell({ children }) {
  return (
    <div className="relative -mx-1 sm:-mx-0">
      <div
        className="pointer-events-none absolute inset-x-0 -top-6 bottom-0 -z-10 bg-gradient-to-b from-slate-100/90 via-white to-slate-50/80 sm:-top-8"
        aria-hidden
      />
      <div className="relative mx-auto max-w-2xl px-3 pb-12 pt-1 sm:px-4 sm:pt-2">{children}</div>
    </div>
  );
}
