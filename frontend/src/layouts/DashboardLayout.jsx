import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const role = user?.role || 'student';
  const showStudent = role === 'student';
  const showInstructor = role === 'instructor';
  const showAdmin = role === 'admin';
  const showProfileLink = !showAdmin;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex flex-1 bg-gradient-to-b from-transparent to-slate-100/30">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-slate-900/35 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-slate-200/80 bg-white/95 shadow-soft backdrop-blur-md transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="border-b border-slate-100 px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Workspace</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {showAdmin ? 'Admin panel' : 'Dashboard'}
            </p>
          </div>
          <div className="p-3 space-y-4">
            <nav className="space-y-1">
              {showProfileLink && (
                <NavLink
                  to="/profile"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                >
                  My profile
                </NavLink>
              )}
              {showStudent && (
                <NavLink
                  to="/dashboard/student"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                >
                  Student
                </NavLink>
              )}
              {showInstructor && (
                <>
                  <NavLink
                    to="/dashboard/instructor"
                    end
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Instructor overview
                  </NavLink>
                  <NavLink
                    to="/dashboard/instructor/courses"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    My courses
                  </NavLink>
                  <NavLink
                    to="/dashboard/instructor/create"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Create course
                  </NavLink>
                  <NavLink
                    to="/dashboard/instructor/revenue"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Revenue insights
                  </NavLink>
                </>
              )}
              {showAdmin && (
                <>
                  <NavLink
                    to="/dashboard/admin"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Dashboard
                  </NavLink>
                  <NavLink
                    to="/dashboard/admin/categories"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Categories management
                  </NavLink>
                  <NavLink
                    to="/dashboard/admin/users"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Users management
                  </NavLink>
                  <NavLink
                    to="/dashboard/admin/revenue"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Revenue split
                  </NavLink>
                  <NavLink
                    to="/dashboard/admin/messages"
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                  >
                    Contact messages
                  </NavLink>
                </>
              )}
            </nav>

            {showInstructor && (
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Instructor workspace
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  Features are now split into focused pages in the menu above.
                </p>
              </section>
            )}
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          <div className="page-shell">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 lg:hidden"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              Workspace menu
            </button>
            <Outlet />
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}
