import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { getApiErrorMessage } from '../utils/apiErrors.js';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/api/auth/register', {
        name,
        email,
        password,
        role: 'student'
      });

      const { token, user } = response.data || {};
      if (token && user) {
        await login({ token, user });
        const role = user.role || 'student';
        if (role === 'admin') {
          navigate('/dashboard/admin', { replace: true });
        } else if (role === 'instructor') {
          navigate('/dashboard/instructor', { replace: true });
        } else {
          navigate('/dashboard/student', { replace: true });
        }
        return;
      }

      navigate('/login', { replace: true });
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Unable to register. Please review your details and try again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <header className="space-y-1.5">
        <p className="section-kicker">Get started</p>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">Create your account</h2>
        <p className="text-sm text-slate-600">Enter your details to create an account and start learning.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div className="space-y-1.5">
          <label className="form-label" htmlFor="register-name">
            Name
          </label>
          <input
            id="register-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
            placeholder="Your name"
            autoComplete="name"
            required
          />
        </div>
        <div className="space-y-1.5">
          <label className="form-label" htmlFor="register-email">
            Email
          </label>
          <input
            id="register-email"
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
          <label className="form-label" htmlFor="register-password">
            Password
          </label>
          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
            placeholder="••••••••"
            autoComplete="new-password"
            required
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" disabled={loading} className="btn-primary mt-1 w-full">
          {loading ? 'Creating account…' : 'Register'}
        </button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="link-primary">
          Login
        </Link>
      </p>
    </div>
  );
}
