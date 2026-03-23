import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardLayout() {
  const { user } = useAuth();
  const role = user?.role || 'student';
  const showStudent = role === 'student';
  const showInstructor = role === 'instructor';
  const showAdmin = role === 'admin';

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex flex-1">
        <aside className="w-56 shrink-0 border-r border-slate-200/90 bg-white/95 shadow-soft backdrop-blur-md sm:w-64">
          <div className="border-b border-slate-100 px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Workspace</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">Dashboard</p>
          </div>
          <nav className="space-y-1 p-3">
            <NavLink
              to="/profile"
              className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
            >
              My profile
            </NavLink>
            {showStudent && (
              <NavLink
                to="/dashboard/student"
                className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
              >
                Student
              </NavLink>
            )}
            {showInstructor && (
              <NavLink
                to="/dashboard/instructor"
                className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
              >
                Instructor
              </NavLink>
            )}
            {showAdmin && (
              <>
                <NavLink
                  to="/dashboard/admin"
                  className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                >
                  Admin
                </NavLink>
                <NavLink
                  to="/dashboard/admin/categories"
                  className={({ isActive }) => (isActive ? 'dash-nav-link-active' : 'dash-nav-link')}
                >
                  Categories
                </NavLink>
              </>
            )}
          </nav>
        </aside>
        <main className="min-w-0 flex-1">
          <div className="container mx-auto px-4 py-8 sm:px-6 sm:py-10">
            <Outlet />
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}
