import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getApiErrorMessage, getPermissionOrApiMessage } from '../utils/apiErrors.js';
import ProfileAvatarPicker from '../components/profile/ProfileAvatarPicker.jsx';
import {
  ProfilePageShell,
  profileInputClass,
  profileLabelClass,
} from '../components/profile/profileShared.jsx';

export default function ProfileEdit() {
  const toast = useToast();
  const navigate = useNavigate();
  const { updateSession } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [role, setRole] = useState('student');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [profileFormError, setProfileFormError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});

  const applyUserToForm = useCallback((u) => {
    if (!u) return;
    setName(u.name ?? '');
    setEmail(u.email ?? '');
    setAvatar(u.avatar ?? '');
    setBio(u.bio ?? '');
    setPhone(u.phone ?? '');
    setLocation(u.location ?? '');
    setRole(u.role ?? 'student');
  }, []);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get('/api/users/profile');
      const { user: u } = res.data || {};
      if (!u) throw new Error('Invalid profile response');
      applyUserToForm(u);
      updateSession({ user: u });
    } catch (err) {
      setLoadError(getPermissionOrApiMessage(err, 'Could not load your profile.'));
    } finally {
      setLoading(false);
    }
  }, [applyUserToForm, updateSession]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const validateProfileClient = () => {
    const err = {};
    if (!name.trim()) err.name = 'Name is required';
    if (!email.trim()) err.email = 'Email is required';
    if (bio.length > 2000) err.bio = 'Bio must be at most 2000 characters';
    if (phone.length > 40) err.phone = 'Phone must be at most 40 characters';
    if (location.length > 120) err.location = 'Location must be at most 120 characters';
    if (avatar.length > 2048) err.avatar = 'URL is too long';
    return err;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileFormError('');
    setProfileFieldErrors({});
    const clientErr = validateProfileClient();
    if (Object.keys(clientErr).length) {
      setProfileFieldErrors(clientErr);
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        avatar: avatar.trim() || null,
        bio,
        phone: phone.trim(),
        location: location.trim(),
      };
      const res = await api.put('/api/users/profile', payload);
      const { user: u, token } = res.data || {};
      if (u) {
        applyUserToForm(u);
        updateSession({ user: u, token });
      }
      toast.success('Profile saved');
      navigate('/profile', { replace: true });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not save profile.');
      setProfileFormError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordFieldErrors({});

    const fieldErr = {};
    if (!currentPassword) fieldErr.currentPassword = 'Required';
    if (!newPassword) fieldErr.newPassword = 'Required';
    else if (newPassword.length < 6) fieldErr.newPassword = 'At least 6 characters';
    if (newPassword !== confirmPassword) fieldErr.confirmPassword = 'Does not match new password';
    if (Object.keys(fieldErr).length) {
      setPasswordFieldErrors(fieldErr);
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/api/users/profile/password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not update password.');
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <ProfilePageShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <span aria-hidden>←</span> Profile
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-sm font-semibold text-slate-900">Edit</span>
        </div>
      </div>

      {loadError && (
        <div className="mb-4 rounded-xl border border-amber-200/90 bg-amber-50/95 px-4 py-3 text-sm text-amber-950 shadow-sm">
          {loadError}{' '}
          <button type="button" onClick={() => fetchProfile()} className="font-semibold text-amber-900 underline">
            Retry
          </button>
        </div>
      )}

      {loading && !loadError ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200/80 bg-white/90 py-16 shadow-lg">
          <span className="h-9 w-9 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" aria-hidden />
          <p className="text-sm font-medium text-slate-500">Loading…</p>
        </div>
      ) : (
        <div className="mx-auto max-w-md space-y-8">
          <section className="flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:gap-8">
            <ProfileAvatarPicker
              avatarUrl={avatar}
              onAvatarUrlChange={setAvatar}
              name={name}
              email={email}
            />
            <div className="min-w-0 flex-1 text-center sm:pt-2 sm:text-left">
              <p className="text-sm font-semibold text-slate-900">{name || 'Your name'}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500">{email}</p>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Tap the photo to choose an image — it uploads right away. You can also paste a URL below.
              </p>
            </div>
          </section>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Profile details</h2>

            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label className={profileLabelClass} htmlFor="edit-avatar">
                  Photo URL (optional)
                </label>
                <input
                  id="edit-avatar"
                  type="text"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  className={profileInputClass}
                  placeholder="https://… or /uploads/…"
                  autoComplete="off"
                />
                {profileFieldErrors.avatar ? (
                  <p className="text-xs text-red-600">{profileFieldErrors.avatar}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <label className={profileLabelClass} htmlFor="edit-name">
                  Name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={profileInputClass}
                  autoComplete="name"
                />
                {profileFieldErrors.name ? <p className="text-xs text-red-600">{profileFieldErrors.name}</p> : null}
              </div>
              <div className="space-y-1.5">
                <label className={profileLabelClass} htmlFor="edit-email">
                  Email
                </label>
                <input
                  id="edit-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={profileInputClass}
                  autoComplete="email"
                />
                {profileFieldErrors.email ? <p className="text-xs text-red-600">{profileFieldErrors.email}</p> : null}
              </div>
              <div className="space-y-1.5">
                <label className={profileLabelClass} htmlFor="edit-bio">
                  Bio
                </label>
                <textarea
                  id="edit-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className={`${profileInputClass} min-h-[80px] resize-y leading-relaxed`}
                  placeholder="Short bio visible on your profile"
                />
                {profileFieldErrors.bio ? (
                  <p className="text-xs text-red-600">{profileFieldErrors.bio}</p>
                ) : (
                  <p className="text-[11px] text-slate-400">{bio.length}/2000</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className={profileLabelClass} htmlFor="edit-phone">
                  Phone
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={profileInputClass}
                  autoComplete="tel"
                />
                {profileFieldErrors.phone ? <p className="text-xs text-red-600">{profileFieldErrors.phone}</p> : null}
              </div>
              <div className="space-y-1.5">
                <label className={profileLabelClass} htmlFor="edit-location">
                  Location
                </label>
                <input
                  id="edit-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={profileInputClass}
                  autoComplete="address-level2"
                />
                {profileFieldErrors.location ? (
                  <p className="text-xs text-red-600">{profileFieldErrors.location}</p>
                ) : null}
              </div>
              <p className="text-[11px] text-slate-400">Role ({role}) is managed by an administrator.</p>
            </div>

            {profileFormError ? (
              <div className="rounded-xl border border-red-200/90 bg-red-50/90 px-3 py-2 text-sm text-red-800">{profileFormError}</div>
            ) : null}

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all duration-200 hover:from-indigo-500 hover:to-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingProfile ? 'Saving…' : 'Save profile'}
            </button>
          </form>

          <section className="border-t border-slate-200/80 pt-8">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Security</h2>
            <p className="mt-1 text-xs text-slate-500">Change your password. You’ll stay on this page after updating.</p>

            <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
              <div className="space-y-1.5">
                <label className={profileLabelClass} htmlFor="edit-pw-current">
                  Current password
                </label>
                <input
                  id="edit-pw-current"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={profileInputClass}
                  autoComplete="current-password"
                />
                {passwordFieldErrors.currentPassword ? (
                  <p className="text-xs text-red-600">{passwordFieldErrors.currentPassword}</p>
                ) : null}
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className={profileLabelClass} htmlFor="edit-pw-new">
                    New password
                  </label>
                  <input
                    id="edit-pw-new"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={profileInputClass}
                    autoComplete="new-password"
                  />
                  {passwordFieldErrors.newPassword ? (
                    <p className="text-xs text-red-600">{passwordFieldErrors.newPassword}</p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <label className={profileLabelClass} htmlFor="edit-pw-confirm">
                    Confirm
                  </label>
                  <input
                    id="edit-pw-confirm"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={profileInputClass}
                    autoComplete="new-password"
                  />
                  {passwordFieldErrors.confirmPassword ? (
                    <p className="text-xs text-red-600">{passwordFieldErrors.confirmPassword}</p>
                  ) : null}
                </div>
              </div>
              {passwordError ? (
                <div className="rounded-xl border border-red-200/90 bg-red-50/90 px-3 py-2 text-sm text-red-800">{passwordError}</div>
              ) : null}
              <button
                type="submit"
                disabled={savingPassword}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition-all duration-200 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-6"
              >
                {savingPassword ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </section>
        </div>
      )}
    </ProfilePageShell>
  );
}
