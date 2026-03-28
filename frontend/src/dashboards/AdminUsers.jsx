import React, { useCallback, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { DashboardLoadError } from '../components/RequestErrorAlert.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';

function roleBadgeClass(role) {
  if (role === 'admin') return 'badge-role-admin';
  if (role === 'instructor') return 'badge-role-instructor';
  return 'badge-role-student';
}

function roleLabel(role) {
  if (!role) return 'Unknown';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default function AdminUsers() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [updatingRoleId, setUpdatingRoleId] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/users');
      setUsers(Array.isArray(res.data?.users) ? res.data.users : []);
    } catch (err) {
      setError(normalizeLoadError(err, 'Failed to load users'));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filtered = useMemo(() => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q)
    );
  }, [users, query]);

  const handleRoleChange = async (userId, role) => {
    setUpdatingRoleId(userId);
    try {
      await api.put(`/api/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role } : u)));
      toast.success('Role updated.');
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to update role.'));
    } finally {
      setUpdatingRoleId(null);
    }
  };

  return (
    <div className="page-section space-y-6">
      <PageHero
        variant="compact"
        overlayVariant="indigo"
        align="left"
        className="rounded-3xl shadow-none"
        title="Users management"
        subtitle="Search users and manage roles."
      />

      <section className="section-block">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="section-heading">
            Users <span className="badge-neutral ml-2 align-middle">{filtered.length}</span>
          </h3>
          <div className="w-full max-w-xs">
            <label htmlFor="admin-users-search" className="form-label mb-1">Search users</label>
            <input
              id="admin-users-search"
              type="search"
              placeholder="Search name or email…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input-field py-2 text-sm"
            />
          </div>
        </div>

        {loading && (
          <div className="surface-card overflow-hidden p-0">
            <div className="animate-pulse divide-y divide-slate-100">
              <div className="h-11 bg-slate-100/80" />
              <div className="h-14 bg-white" />
              <div className="h-14 bg-white" />
              <div className="h-14 bg-white" />
            </div>
          </div>
        )}
        {error && <DashboardLoadError error={error} onRetry={fetchUsers} />}

        {!loading && !error && filtered.length > 0 && (
          <div className="table-shell">
            <div className="table-scroll">
              <table className="table-base">
                <thead className="table-head">
                  <tr>
                    <th className="table-th">Name</th>
                    <th className="table-th">Email</th>
                    <th className="table-th">Role</th>
                    <th className="table-th">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filtered.map((user) => (
                    <tr key={user._id} className="table-row-hover">
                      <td className="table-td text-slate-900">{user.name ?? '—'}</td>
                      <td className="table-td text-slate-600">{user.email ?? '—'}</td>
                      <td className="table-td">
                        <span className={roleBadgeClass(user.role)}>{roleLabel(user.role)}</span>
                      </td>
                      <td className="table-td">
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

        {!loading && !error && filtered.length === 0 && (
          <div className="surface-muted px-8 py-10 text-center">
            <div className="empty-state-icon mb-3">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M5 8a3 3 0 013-3h8a3 3 0 013 3v8a3 3 0 01-3 3H8a3 3 0 01-3-3V8z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M9 12h6M9 16h4" />
              </svg>
            </div>
            <p className="font-semibold text-slate-800">No users found</p>
            {query.trim() ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="btn-secondary btn-sm mt-3"
              >
                Clear search
              </button>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
