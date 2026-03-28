import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { getApiErrorMessage, getPermissionOrApiMessage } from '../utils/apiErrors.js';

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
          if (err?.response?.status === 402) {
            toast.info('This course requires payment. Please complete checkout to continue.');
            navigate(from, { replace: true });
            return;
          }
          toast.error(getPermissionOrApiMessage(err, 'Enrollment failed'));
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
    <div className="auth-card">
      <header className="space-y-1.5">
        <p className="section-kicker">Welcome back</p>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">Sign in to your account</h2>
        <p className="text-sm text-slate-600">Enter your email and password to continue.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="space-y-1.5">
          <label className="form-label" htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>
        <div className="space-y-1.5">
          <label className="form-label" htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" disabled={loading} className="btn-primary mt-1 w-full">
          {loading ? 'Signing in…' : 'Login'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="link-primary">
          Sign up
        </Link>
      </p>
    </div>
  );
}
