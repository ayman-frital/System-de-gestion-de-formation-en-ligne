import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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

const PIE_COLORS = ['#4f46e5', '#f59e0b'];
const BAR_COLOR = '#6366f1';

function ChartLegend({ items }) {
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} aria-hidden />
            <p className="text-xs font-semibold text-slate-700">{item.label}</p>
          </div>
          <p className="mt-1 text-sm font-semibold text-slate-900">{item.valueLabel}</p>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [usersCount, setUsersCount] = useState(0);
  const [coursesCount, setCoursesCount] = useState(0);
  const [paidEnrollments, setPaidEnrollments] = useState(0);
  const [grossRevenue, setGrossRevenue] = useState(0);
  const [adminRevenue, setAdminRevenue] = useState(0);
  const [instructorRevenue, setInstructorRevenue] = useState(0);
  const [revenueCourses, setRevenueCourses] = useState([]);
  const [contactCount, setContactCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, coursesRes, revenueRes, contactRes] = await Promise.all([
        api.get('/api/users'),
        api.get('/api/courses/admin'),
        api.get('/api/users/revenue-summary'),
        api.get('/api/contact/admin/messages'),
      ]);

      setUsersCount(Array.isArray(usersRes.data?.users) ? usersRes.data.users.length : 0);
      setCoursesCount(Array.isArray(coursesRes.data?.courses) ? coursesRes.data.courses.length : 0);
      setPaidEnrollments(revenueRes.data?.summary?.paidEnrollments ?? 0);
      setAdminRevenue(revenueRes.data?.summary?.adminRevenue ?? 0);
      setGrossRevenue(revenueRes.data?.summary?.grossRevenue ?? 0);
      setInstructorRevenue(revenueRes.data?.summary?.instructorRevenue ?? 0);
      setRevenueCourses(Array.isArray(revenueRes.data?.courses) ? revenueRes.data.courses : []);
      setContactCount(Array.isArray(contactRes.data?.messages) ? contactRes.data.messages.length : 0);
    } catch (err) {
      setError(normalizeLoadError(err, 'Failed to load admin overview'));
      setRevenueCourses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const statValues = useMemo(
    () => ({
      usersCount,
      coursesCount,
      paidEnrollments,
      grossRevenue,
      adminRevenue,
      instructorRevenue,
      contactCount,
    }),
    [usersCount, coursesCount, paidEnrollments, grossRevenue, adminRevenue, instructorRevenue, contactCount]
  );

  const revenueSplitData = useMemo(
    () => [
      { name: 'Instructor share', value: Number(statValues.instructorRevenue) || 0 },
      { name: 'Admin share', value: Number(statValues.adminRevenue) || 0 },
    ],
    [statValues.instructorRevenue, statValues.adminRevenue]
  );

  const topCoursesData = useMemo(
    () =>
      revenueCourses.slice(0, 5).map((course) => ({
        name:
          course.title && course.title.length > 24
            ? `${course.title.slice(0, 24)}...`
            : course.title || 'Untitled',
        revenue: Number(course.grossRevenue) || 0,
      })),
    [revenueCourses]
  );

  const topCourseCount = topCoursesData.length;

  return (
    <div className="page-section space-y-6">
      <PageHero
        variant="compact"
        overlayVariant="indigo"
        align="left"
        className="rounded-3xl shadow-none"
        title="Admin dashboard"
        subtitle="Platform snapshot with quick links to core admin workflows."
      />

      {error && <DashboardLoadError error={error} onRetry={fetchOverview} />}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Users" value={loading ? '—' : statValues.usersCount} />
        <StatCard label="Courses" value={loading ? '—' : statValues.coursesCount} />
        <StatCard label="Paid enrollments" value={loading ? '—' : statValues.paidEnrollments} />
        <StatCard label="Admin revenue (10%)" value={loading ? '—' : formatCurrency(statValues.adminRevenue)} />
        <StatCard label="Contact messages" value={loading ? '—' : statValues.contactCount} />
      </section>

      {!loading && !error && (
        <section className="section-block space-y-4">
          <div>
            <h3 className="section-heading mb-1">Revenue analytics</h3>
            <p className="text-sm text-slate-500">Clean snapshot of revenue split and top earning courses.</p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
          <div className="surface-card p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="card-title">Revenue split</h3>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Total {formatCurrency(statValues.grossRevenue)}
              </p>
            </div>
            {statValues.grossRevenue > 0 ? (
              <>
                <div className="h-64 sm:h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={revenueSplitData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={62}
                        outerRadius={95}
                      >
                        {revenueSplitData.map((entry, index) => (
                          <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ChartLegend
                  items={[
                    {
                      label: 'Instructor share',
                      color: PIE_COLORS[0],
                      valueLabel: formatCurrency(statValues.instructorRevenue),
                    },
                    {
                      label: 'Admin share',
                      color: PIE_COLORS[1],
                      valueLabel: formatCurrency(statValues.adminRevenue),
                    },
                  ]}
                />
              </>
            ) : (
              <div className="surface-muted px-6 py-8 text-center">
                <p className="font-semibold text-slate-800">No revenue data yet</p>
                <p className="mt-1 text-sm text-slate-500">This chart appears after the first paid enrollment.</p>
              </div>
            )}
          </div>

          <div className="surface-card p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="card-title">Top earning courses</h3>
              <p className="text-xs text-slate-500">Gross revenue per course</p>
            </div>
            {topCourseCount > 0 ? (
              <>
              <div className="h-64 sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topCoursesData} margin={{ top: 8, right: 4, left: -8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      interval={0}
                      angle={-16}
                      textAnchor="end"
                      height={52}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Bar dataKey="revenue" fill={BAR_COLOR} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 text-xs text-slate-500">Showing top {topCourseCount} course(s) by paid revenue.</p>
              </>
            ) : (
              <div className="surface-muted px-6 py-8 text-center">
                <p className="font-semibold text-slate-800">No course revenue yet</p>
                <p className="mt-1 text-sm text-slate-500">Top earning courses will appear as paid enrollments arrive.</p>
              </div>
            )}
          </div>
          </div>
        </section>
      )}

      <section className="section-block">
        <h3 className="section-heading">Quick actions</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/dashboard/admin/users" className="surface-interactive p-5">
          <p className="card-title">Manage users</p>
          <p className="card-description">Update roles and account access.</p>
        </Link>
        <Link to="/dashboard/admin/revenue" className="surface-interactive p-5">
          <p className="card-title">Revenue split</p>
          <p className="card-description">Track paid enrollments and revenue distribution.</p>
        </Link>
        <Link to="/dashboard/admin/messages" className="surface-interactive p-5">
          <p className="card-title">Contact messages</p>
          <p className="card-description">Review incoming requests and mark status.</p>
        </Link>
        <Link to="/dashboard/admin/categories" className="surface-interactive p-5">
          <p className="card-title">Categories</p>
          <p className="card-description">Manage categories and subcategories.</p>
        </Link>
        </div>
      </section>
    </div>
  );
}
