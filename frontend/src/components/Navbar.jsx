import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function getInitials(name, email) {
  if (name && typeof name === 'string') {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    if (parts[0].length) return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && typeof email === 'string') return email.slice(0, 2).toUpperCase();
  return '?';
}

export default function Navbar({ isHomePage = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);

  const isTransparent = isHomePage && !scrolled;
  const isAdminUser = user?.role === 'admin';
  const isInstructorUser = user?.role === 'instructor';
  const isAdminWorkspace = isAdminUser && location.pathname.startsWith('/dashboard/admin');
  const shouldHideGeneralNav = isAdminWorkspace || isInstructorUser;

  useEffect(() => {
    if (!isHomePage) return;
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isHomePage]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/courses?search=${encodeURIComponent(q)}`);
      setSearchQuery('');
    } else {
      navigate('/courses');
    }
  };

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) => {
    const base = 'transition-colors duration-200';
    if (isTransparent) {
      return `${base} ${isActive ? 'text-white' : 'text-white/90 hover:text-white'}`;
    }
    return `${base} ${isActive ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'}`;
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isTransparent
          ? 'border-b border-white/10 bg-slate-950/[0.82] shadow-none backdrop-blur-md'
          : 'border-b border-slate-200/90 bg-white/[0.88] shadow-nav backdrop-blur-xl'
      }`}
    >
      <div className="container mx-auto flex items-center justify-between gap-4 px-4 py-3.5 sm:py-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0 transition-opacity duration-200 hover:opacity-90">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold uppercase tracking-wide shadow-sm ${
              isTransparent ? 'bg-white/20 text-white' : 'bg-indigo-600 text-white'
            }`}
          >
            SGF
          </span>
          <span
            className={`hidden text-sm font-semibold sm:inline ${
              isTransparent ? 'text-white' : 'text-slate-900'
            }`}
          >
            Learning Platform
          </span>
        </Link>

        <form onSubmit={handleSearchSubmit} className={`hidden sm:block flex-1 max-w-md mx-4 ${shouldHideGeneralNav ? 'invisible pointer-events-none' : ''}`}>
          <div className="relative">
            <span className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${isTransparent ? 'text-white/60' : 'text-slate-400'}`}>
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </span>
            <input
              type="search"
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-xl py-2.5 pl-9 pr-4 text-sm shadow-soft placeholder-slate-500 transition-all focus:outline-none focus:ring-2 ${
                isTransparent
                  ? 'border border-white/20 bg-white/10 text-white placeholder-white/60 focus:bg-white/12 focus:border-white/35 focus:ring-white/25'
                  : 'border border-slate-200/90 bg-white text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:ring-indigo-500/20'
              }`}
              aria-label="Search courses"
            />
          </div>
        </form>
        <nav className="flex items-center gap-5 text-sm font-medium">
          {!shouldHideGeneralNav && (
            <>
              <NavLink to="/" className={navLinkClass}>
                Home
              </NavLink>
              {!isAdminUser && (
                <>
                  <NavLink to="/courses" className={navLinkClass}>
                    Courses
                  </NavLink>
                  <NavLink to="/contact-us" className={navLinkClass}>
                    Contact Us
                  </NavLink>
                </>
              )}
            </>
          )}

          {user && !isAdminWorkspace && (
            <NavLink
              to={user.role === 'admin' ? '/dashboard/admin' : user.role === 'instructor' ? '/dashboard/instructor' : '/dashboard/student'}
              className={navLinkClass}
            >
              Dashboard
            </NavLink>
          )}

          {user && user.role === 'student' && (
            <NavLink to="/messages" className={navLinkClass}>
              Messages
            </NavLink>
          )}

          {!user && (
            <>
              <Link
                to="/login"
                className={`rounded-lg px-4 py-2 transition-colors duration-200 ${
                  isTransparent
                    ? 'border border-white/40 text-white hover:bg-white/10'
                    : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Login
              </Link>
              <Link
                to="/register"
                className={`rounded-lg px-4 py-2 font-medium transition-colors duration-200 ${
                  isTransparent
                    ? 'bg-white text-slate-900 hover:bg-white/90'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                Sign up
              </Link>
            </>
          )}

          {user && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  isTransparent
                    ? 'bg-white/20 text-white hover:bg-white/30 focus:ring-white/50 focus:ring-offset-slate-900'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300 focus:ring-indigo-500 focus:ring-offset-white'
                }`}
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
                aria-label="User menu"
              >
                {getInitials(user.name, user.email)}
              </button>
              {dropdownOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200/90 bg-white py-1 shadow-card-hover"
                  role="menu"
                >
                  <div className="border-b border-slate-100/90 bg-slate-50/80 px-4 py-2.5">
                    <p className="truncate text-xs font-semibold text-slate-900">{user.name ?? user.email}</p>
                    <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">{user.role}</p>
                  </div>
                  <Link
                    to={user.role === 'admin' ? '/dashboard/admin' : user.role === 'instructor' ? '/dashboard/instructor' : '/dashboard/student'}
                    onClick={() => setDropdownOpen(false)}
                    className="block px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
                    role="menuitem"
                  >
                    Dashboard
                  </Link>
                  {!isAdminUser && (
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="block px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
                      role="menuitem"
                    >
                      Profile
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50"
                    role="menuitem"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
