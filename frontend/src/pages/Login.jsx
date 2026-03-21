import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { getApiErrorMessage } from '../utils/apiErrors.js';

const PENDING_ENROLL_KEY = 'sgf_pending_enroll';

function isSafeInternalPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/')) return false;
  if (path.startsWith('//')) return false;
  if (/^\s*javascript:/i.test(path)) return false;
  return true;
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [from] = useState(() => {
    const fromState = location.state?.from;
    if (fromState && isSafeInternalPath(fromState)) return fromState;
    try {
      const s = sessionStorage.getItem('sgf_return_to');
      if (s && isSafeInternalPath(s)) {
        sessionStorage.removeItem('sgf_return_to');
        return s;
      }
    } catch (_) {}
    return undefined;
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.post('/api/auth/login', {
        email,
        password
      });

      const { token, user } = response.data || {};
      if (!token || !user) {
        throw new Error('Invalid response from server.');
      }

      await login({ token, user });

      let pendingEnrollCourseId = null;
      try {
        pendingEnrollCourseId = sessionStorage.getItem(PENDING_ENROLL_KEY);
      } catch (_) {}
      if (pendingEnrollCourseId && from && isSafeInternalPath(from) && from === `/courses/${pendingEnrollCourseId}`) {
        try {
          await api.post('/api/enrollments/enroll', { courseId: pendingEnrollCourseId });
          try {
            sessionStorage.removeItem(PENDING_ENROLL_KEY);
          } catch (_) {}
          toast.success('You\'re enrolled! Taking you to the course.');
          navigate(`/learning/${pendingEnrollCourseId}`, { replace: true });
          return;
        } catch (err) {
          try {
            sessionStorage.removeItem(PENDING_ENROLL_KEY);
          } catch (_) {}
          toast.error(err.response?.data?.error || err.message || 'Enrollment failed');
          navigate(from, { replace: true });
          return;
        }
      }

      if (from && isSafeInternalPath(from)) {
        navigate(from, { replace: true });
        return;
      }
      const role = user.role || 'student';
      if (role === 'admin') {
        navigate('/dashboard/admin', { replace: true });
      } else if (role === 'instructor') {
        navigate('/dashboard/instructor', { replace: true });
      } else {
        navigate('/dashboard/student', { replace: true });
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Unable to login. Please check your credentials and try again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-900">Sign in to your account</h2>
        <p className="text-xs text-slate-600">
          Enter your email and password to continue.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm transition-colors duration-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm transition-colors duration-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="••••••••"
            required
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? 'Signing in…' : 'Login'}
        </button>
      </form>

      <p className="text-center text-xs text-slate-600">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
          Sign up
        </Link>
      </p>
    </div>
  );
}

