import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem('sgf_auth');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed.user);
      } catch {
        localStorage.removeItem('sgf_auth');
        localStorage.removeItem('sgf_token');
      }
    }
  }, []);

  const login = useCallback(async ({ token, user: nextUser }) => {
    localStorage.setItem('sgf_token', token);
    localStorage.setItem('sgf_auth', JSON.stringify({ user: nextUser }));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('sgf_token');
    localStorage.removeItem('sgf_auth');
    setUser(null);
  }, []);

  const value = { user, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

