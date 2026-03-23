import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import CourseThumbnail from '../components/CourseThumbnail.jsx';
import PageHero from '../components/PageHero.jsx';
import { DashboardLoadError } from '../components/RequestErrorAlert.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';

function roleBadgeClass(role) {
  if (role === 'admin') return 'badge-role-admin';
  if (role === 'instructor') return 'badge-role-instructor';
  return 'badge-role-student';
}

// -------- Shared blocks (consistent with InstructorDashboard) --------
function LoadingBlock({ message = 'Loading…' }) {
  return (
    <div className="state-loading min-h-[120px]">
      <p>{message}</p>
    </div>
  );
}

function EmptyBlock({ title, subtitle }) {
  return (
    <div className="surface-muted px-8 py-10 text-center">
      <p className="font-semibold text-slate-800">{title}</p>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}

// -------- Summary cards --------
function StatCard({ label, value, icon }) {
  return (
    <div className="stat-tile">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
        </div>
        {icon && <div className="text-slate-300">{icon}</div>}
      </div>
    </div>
  );
}

// -------- Users section --------
function UsersSection({ users, loading, error, onRetry, searchQuery, onSearchChange, onRoleChange, updatingRoleId }) {
  const filtered = useMemo(() => {
    if (!users?.length) return [];
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q))
    );
  }, [users, searchQuery]);

  const handleRoleChange = (userId, newRole) => {
    if (newRole && onRoleChange) onRoleChange(userId, newRole);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="section-heading">Users</h3>
        <input
          type="search"
          placeholder="Search by name or email…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="input-field max-w-xs py-2 text-sm"
        />
      </div>

      {loading && <LoadingBlock message="Loading users…" />}
      {error && <DashboardLoadError error={error} onRetry={onRetry} />}

      {!loading && !error && users?.length === 0 && (
        <EmptyBlock title="No users" subtitle="No users have been created yet." />
      )}

      {!loading && !error && users?.length > 0 && filtered.length === 0 && (
        <EmptyBlock title="No matches" subtitle={`No users match "${searchQuery}".`} />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="surface-card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/95">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-700">Name</th>
                  <th className="px-4 py-3 font-medium text-slate-700">Email</th>
                  <th className="px-4 py-3 font-medium text-slate-700">Role</th>
                  <th className="px-4 py-3 font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filtered.map((user) => (
                  <tr key={user._id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 text-slate-900">{user.name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{user.email ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={roleBadgeClass(user.role)}>
                        {user.role ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={user.role ?? ''}
                        onChange={(e) => handleRoleChange(user._id, e.target.value)}
                        disabled={updatingRoleId === user._id}
                        className="select-field max-w-[9rem] py-1.5 text-xs font-medium disabled:opacity-50"
                      >
                        <option value="student">student</option>
                        <option value="instructor">instructor</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

// -------- Courses section --------
function CoursesSection({ courses, loading, error, onRetry, onTogglePublish, togglingPublishId }) {
  return (
    <section className="space-y-4">
      <h3 className="section-heading">Courses</h3>

      {loading && <LoadingBlock message="Loading courses…" />}
      {error && <DashboardLoadError error={error} onRetry={onRetry} />}

      {!loading && !error && (!courses || courses.length === 0) && (
        <EmptyBlock title="No courses" subtitle="No courses yet." />
      )}

      {!loading && !error && courses?.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const isPublished = course.isPublished !== false;
            const isToggling = togglingPublishId === course._id;
            return (
              <div key={course._id} className="surface-interactive overflow-hidden">
                <div className="aspect-video bg-slate-200 relative">
                  <CourseThumbnail course={course} imgClassName="h-full w-full object-cover" />
                  <span
                    className={`absolute right-2 top-2 ${isPublished ? 'badge-published' : 'badge-draft'}`}
                  >
                    {isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="p-4">
                  <h4 className="font-semibold text-slate-900 line-clamp-2">
                    {course.title || 'Untitled course'}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    {course.category || '—'}
                    {course.instructor &&
                      ` · ${typeof course.instructor === 'object' ? course.instructor.name : 'Instructor'}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => onTogglePublish?.(course._id, !isPublished)}
                    disabled={isToggling}
                    className="btn-secondary btn-sm mt-3 w-full py-2 text-xs"
                  >
                    {isToggling ? 'Updating…' : isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// -------- Main component --------
export default function AdminDashboard() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [usersError, setUsersError] = useState(null);
  const [coursesError, setCoursesError] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [updatingRoleId, setUpdatingRoleId] = useState(null);
  const [togglingPublishId, setTogglingPublishId] = useState(null);

  const fetchUsers = useCallback(async () => {
    setUsersError(null);
    setUsersLoading(true);
    try {
      const res = await api.get('/api/users');
      setUsers(Array.isArray(res.data?.users) ? res.data.users : []);
    } catch (err) {
      setUsersError(normalizeLoadError(err, 'Failed to load users'));
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const fetchCourses = useCallback(async () => {
    setCoursesError(null);
    setCoursesLoading(true);
    try {
      const res = await api.get('/api/courses/admin');
      setCourses(Array.isArray(res.data?.courses) ? res.data.courses : []);
    } catch (err) {
      setCoursesError(normalizeLoadError(err, 'Failed to load courses'));
      setCourses([]);
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  const handleRoleChange = async (userId, role) => {
    setUpdatingRoleId(userId);
    try {
      await api.put(`/api/users/${userId}/role`, { role });
      toast.success('Role updated.');
      fetchUsers();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to update role.'));
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleTogglePublish = async (courseId, isPublished) => {
    setTogglingPublishId(courseId);
    try {
      await api.put(`/api/courses/${courseId}`, { isPublished });
      toast.success(isPublished ? 'Course published.' : 'Course unpublished.');
      fetchCourses();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to update.'));
    } finally {
      setTogglingPublishId(null);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const stats = useMemo(() => {
    const totalUsers = users?.length ?? 0;
    const totalInstructors = users?.filter((u) => u.role === 'instructor').length ?? 0;
    const totalStudents = users?.filter((u) => u.role === 'student').length ?? 0;
    const totalCourses = courses?.length ?? 0;
    return { totalUsers, totalCourses, totalInstructors, totalStudents };
  }, [users, courses]);

  return (
    <div className="page-section">
      <PageHero
        variant="large"
        overlayVariant="indigo"
        className="rounded-none shadow-none"
        title="Admin dashboard"
        subtitle="Platform overview, user management, courses visibility, and categories."
        actions={
          <Link
            to="/dashboard/admin/categories"
            className="inline-flex items-center rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 focus:ring-offset-2 focus:ring-offset-slate-900"
          >
            Manage categories & subcategories →
          </Link>
        }
      />

      {/* Summary cards — derived from users + courses (no dedicated stats API) */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total users"
          value={usersLoading ? '—' : stats.totalUsers}
          icon={
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a4 4 0 014-4h3.5M4 21v-1a4 4 0 014-4h3.5" />
            </svg>
          }
        />
        <StatCard
          label="Total courses"
          value={coursesLoading ? '—' : stats.totalCourses}
          icon={
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          }
        />
        <StatCard
          label="Instructors"
          value={usersLoading ? '—' : stats.totalInstructors}
          icon={
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          }
        />
        <StatCard
          label="Students"
          value={usersLoading ? '—' : stats.totalStudents}
          icon={
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
        />
      </section>

      <UsersSection
        users={users}
        loading={usersLoading}
        error={usersError}
        onRetry={fetchUsers}
        searchQuery={userSearch}
        onSearchChange={setUserSearch}
        onRoleChange={handleRoleChange}
        updatingRoleId={updatingRoleId}
      />

      <CoursesSection
        courses={courses}
        loading={coursesLoading}
        error={coursesError}
        onRetry={fetchCourses}
        onTogglePublish={handleTogglePublish}
        togglingPublishId={togglingPublishId}
      />
    </div>
  );
}
