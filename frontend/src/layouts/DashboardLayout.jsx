import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navLinkBase =
  'block rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 hover:bg-slate-800/60';

export default function DashboardLayout() {
  const { user } = useAuth();
  const role = user?.role || 'student';
  const showStudent = role === 'student';
  const showInstructor = role === 'instructor';
  const showAdmin = role === 'admin';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <div className="flex flex-1">
        <aside className="w-64 border-r border-slate-200 bg-slate-900 text-slate-100">
          <div className="p-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Dashboard
          </div>
          <nav className="space-y-1 px-2 pb-4">
            {showStudent && (
              <NavLink
                to="/dashboard/student"
                className={({ isActive }) =>
                  `${navLinkBase} ${isActive ? 'bg-slate-800 text-white' : 'text-slate-100/80'}`
                }
              >
                Student
              </NavLink>
            )}
            {showInstructor && (
              <NavLink
                to="/dashboard/instructor"
                className={({ isActive }) =>
                  `${navLinkBase} ${isActive ? 'bg-slate-800 text-white' : 'text-slate-100/80'}`
                }
              >
                Instructor
              </NavLink>
            )}
            {showAdmin && (
              <>
                <NavLink
                  to="/dashboard/admin"
                  className={({ isActive }) =>
                    `${navLinkBase} ${isActive ? 'bg-slate-800 text-white' : 'text-slate-100/80'}`
                  }
                >
                  Admin
                </NavLink>
                <NavLink
                  to="/dashboard/admin/categories"
                  className={({ isActive }) =>
                    `${navLinkBase} ${isActive ? 'bg-slate-800 text-white' : 'text-slate-100/80'}`
                  }
                >
                  Categories
                </NavLink>
              </>
            )}
          </nav>
        </aside>
        <main className="flex-1">
          <div className="container mx-auto px-4 py-6">
            <Outlet />
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}

