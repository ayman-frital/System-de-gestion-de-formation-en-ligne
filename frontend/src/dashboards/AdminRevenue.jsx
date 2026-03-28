import React, { useCallback, useState } from 'react';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { DashboardLoadError } from '../components/RequestErrorAlert.jsx';
import { normalizeLoadError } from '../utils/apiErrors.js';

function formatCurrency(value) {
  const n = Number(value) || 0;
  return `${n.toFixed(2)} MAD`;
}

function StatCard({ label, value }) {
  return (
    <div className="stat-tile">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

export default function AdminRevenue() {
  const [summary, setSummary] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRevenue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/users/revenue-summary');
      setSummary(res.data?.summary || null);
      setCourses(Array.isArray(res.data?.courses) ? res.data.courses : []);
    } catch (err) {
      setError(normalizeLoadError(err, 'Failed to load revenue split'));
      setSummary(null);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  return (
    <div className="page-section space-y-6">
      <PageHero
        variant="compact"
        overlayVariant="indigo"
        align="left"
        className="rounded-3xl shadow-none"
        title="Revenue split"
        subtitle="Detailed 10% admin / 90% instructor split across paid enrollments."
      />

      <section className="section-block">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Paid enrollments" value={loading ? '—' : (summary?.paidEnrollments ?? 0)} />
        <StatCard label="Gross revenue" value={loading ? '—' : formatCurrency(summary?.grossRevenue)} />
        <StatCard label="Instructor share (90%)" value={loading ? '—' : formatCurrency(summary?.instructorRevenue)} />
        <StatCard label="Admin share (10%)" value={loading ? '—' : formatCurrency(summary?.adminRevenue)} />
        </div>
      </section>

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
      {error && <DashboardLoadError error={error} onRetry={fetchRevenue} />}

      {!loading && !error && courses.length === 0 && (
        <div className="surface-muted px-8 py-10 text-center">
          <div className="empty-state-icon mb-3">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M3 17l6-6 4 4 8-8" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M14 7h7v7" />
            </svg>
          </div>
          <p className="font-semibold text-slate-800">No paid enrollments yet</p>
          <p className="mt-1 text-sm text-slate-500">Revenue details will appear here after paid enrollments.</p>
          <button type="button" onClick={fetchRevenue} className="btn-secondary btn-sm mt-3">
            Refresh
          </button>
        </div>
      )}

      {!loading && !error && courses.length > 0 && (
        <section className="table-shell">
          <div className="table-scroll">
            <table className="table-base">
              <thead className="table-head">
                <tr>
                  <th className="table-th">Course</th>
                  <th className="table-th">Paid enrollments</th>
                  <th className="table-th">Gross</th>
                  <th className="table-th">Instructor 90%</th>
                  <th className="table-th">Admin 10%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {courses.map((course) => (
                  <tr key={course.courseId} className="table-row-hover">
                    <td className="table-td">
                      <p className="font-medium text-slate-900">{course.title || 'Untitled course'}</p>
                      {course.instructor?.name ? (
                        <p className="text-xs text-slate-500">{course.instructor.name}</p>
                      ) : null}
                    </td>
                    <td className="table-td">{course.paidEnrollments}</td>
                    <td className="table-td">{formatCurrency(course.grossRevenue)}</td>
                    <td className="table-td">{formatCurrency(course.instructorRevenue)}</td>
                    <td className="table-td">{formatCurrency(course.adminRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
