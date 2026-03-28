import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getPermissionOrApiMessage } from '../utils/apiErrors.js';
import {
  ProfileIdentityHeader,
  ProfileMicroStatsRow,
  ProfilePageShell,
  StudentAchievementBadges,
  formatJoinedShort,
} from '../components/profile/profileShared.jsx';

export default function ProfileView() {
  const { updateSession } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [stats, setStats] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [bio, setBio] = useState('');
  const [role, setRole] = useState('student');
  const [joinedAt, setJoinedAt] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);

  const applyUser = useCallback((u) => {
    if (!u) return;
    setName(u.name ?? '');
    setEmail(u.email ?? '');
    setAvatar(u.avatar ?? '');
    setBio(u.bio ?? '');
    setRole(u.role ?? 'student');
    setJoinedAt(u.joinedAt ?? u.createdAt ?? null);
    setUpdatedAt(u.updatedAt ?? null);
  }, []);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get('/api/users/profile');
      const { user: u, stats: nextStats } = res.data || {};
      if (!u) throw new Error('Invalid profile response');
      applyUser(u);
      setStats(nextStats ?? null);
      updateSession({ user: u });
    } catch (err) {
      setLoadError(getPermissionOrApiMessage(err, 'Could not load your profile.'));
    } finally {
      setLoading(false);
    }
  }, [applyUser, updateSession]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const workspacePath =
    role === 'admin' ? '/dashboard/admin' : role === 'instructor' ? '/dashboard/instructor' : '/dashboard/student';

  return (
    <ProfilePageShell>
      <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
        <nav className="flex items-center gap-2 text-xs font-medium text-slate-500" aria-label="Breadcrumb">
          <Link to="/" className="transition-colors hover:text-slate-800">
            Home
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-slate-700">Profile</span>
        </nav>
        <Link
          to={workspacePath}
          className="group inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm shadow-slate-200/40 transition-all duration-200 hover:border-slate-300 hover:bg-white hover:text-slate-900 hover:shadow-md"
        >
          Workspace
          <span className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden>
            →
          </span>
        </Link>
      </div>

      {loadError && (
        <div className="mb-4 rounded-xl border border-amber-200/90 bg-amber-50/95 px-4 py-3 text-sm text-amber-950 shadow-sm backdrop-blur-sm">
          {loadError}{' '}
          <button
            type="button"
            onClick={() => fetchProfile()}
            className="font-semibold text-amber-900 underline decoration-amber-800/40 underline-offset-2 hover:decoration-amber-900"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !loadError ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200/80 bg-white/90 py-20 shadow-lg shadow-slate-200/40 backdrop-blur-sm">
          <span
            className="h-9 w-9 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600"
            aria-hidden
          />
          <p className="text-sm font-medium text-slate-500">Loading your profile…</p>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-5">
          <ProfileIdentityHeader
            name={name}
            email={email}
            avatar={avatar}
            role={role}
            joinedAt={joinedAt}
            bioDisplay={bio}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <Link
              to="/profile/edit"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all duration-200 hover:from-indigo-500 hover:to-indigo-600 hover:shadow-lg hover:shadow-indigo-500/30 sm:w-auto sm:min-w-[140px]"
            >
              Edit profile
            </Link>
          </div>

          <ProfileMicroStatsRow role={role} stats={stats} />
          {role === 'student' ? <StudentAchievementBadges stats={stats} /> : null}

          {updatedAt ? (
            <p className="px-1 text-center text-[11px] text-slate-400 sm:text-left">
              Last updated {formatJoinedShort(updatedAt)}
            </p>
          ) : null}
        </div>
      )}
    </ProfilePageShell>
  );
}
