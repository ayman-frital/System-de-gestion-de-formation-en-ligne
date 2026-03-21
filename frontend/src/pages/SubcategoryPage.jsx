import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';

function instructorName(course) {
  const instr = course.instructor;
  if (!instr) return 'Instructor';
  return typeof instr === 'object' ? instr.name || instr.email || 'Instructor' : 'Instructor';
}

function normalizeLevel(input) {
  const raw = (input ?? '').toString().trim().toLowerCase();
  if (raw === 'beginner' || raw === 'intermediate' || raw === 'advanced') return raw;
  return 'unknown';
}

function levelLabel(level) {
  if (level === 'beginner') return 'Beginner';
  if (level === 'intermediate') return 'Intermediate';
  if (level === 'advanced') return 'Advanced';
  if (level === 'unknown') return 'Unknown level';
  return 'Level';
}

function getDurationMinutes(course) {
  const asNumber = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const mins =
    asNumber(course?.durationMinutes) ??
    asNumber(course?.duration) ??
    (asNumber(course?.durationHours) != null ? asNumber(course?.durationHours) * 60 : null) ??
    (asNumber(course?.hours) != null ? asNumber(course?.hours) * 60 : null);
  if (mins == null || mins <= 0) return null;
  return Math.round(mins);
}

function getDurationBucket(course) {
  const mins = getDurationMinutes(course);
  if (mins == null) return 'unknown';
  if (mins < 120) return '<2h';
  if (mins < 360) return '2-6h';
  if (mins < 720) return '6-12h';
  return '12h+';
}

function formatDuration(course) {
  const mins = getDurationMinutes(course);
  if (mins == null) return null;
  const hours = mins / 60;
  if (hours < 2) return `${Math.max(1, Math.round(hours * 10) / 10)}h`;
  return `${Math.round(hours)}h`;
}

export default function SubcategoryPage() {
  const { categorySlug, subcategorySlug } = useParams();
  const navigate = useNavigate();
  const [subcategoryData, setSubcategoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filterLevel, setFilterLevel] = useState('');
  const [filterPrice, setFilterPrice] = useState('');
  const [filterRating, setFilterRating] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!categorySlug || !subcategorySlug) {
      setLoading(false);
      setSubcategoryData(null);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .get(`/api/categories/${encodeURIComponent(categorySlug)}/subcategories/${encodeURIComponent(subcategorySlug)}`)
      .then((res) => {
        if (!cancelled && res.data) setSubcategoryData(res.data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Failed to load');
          setSubcategoryData(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [categorySlug, subcategorySlug]);

  const category = subcategoryData?.subcategory?.category ?? null;
  const subcategory = subcategoryData?.subcategory ?? null;
  const rawCourses = subcategoryData?.courses ?? [];

  const filteredCourses = useMemo(() => {
    return rawCourses.filter((c) => {
      const lvl = normalizeLevel(c?.level);
      if (filterLevel && lvl !== filterLevel) return false;
      if (filterPrice === 'free' && (c?.price ?? 0) > 0) return false;
      if (filterPrice === 'paid' && (c?.price ?? 0) <= 0) return false;
      const rating = c?.averageRating ?? 0;
      if (filterRating === '4+' && rating < 4) return false;
      if (filterRating === '3+' && rating < 3) return false;
      return true;
    });
  }, [rawCourses, filterLevel, filterPrice, filterRating]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden animate-pulse">
              <div className="aspect-video bg-slate-200" />
              <div className="space-y-3 p-4">
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-4 w-1/2 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !subcategory) {
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"> <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /> </svg>
          Back to home
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Not found</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">We couldn't find this subcategory</h1>
          <p className="mt-2 text-slate-600 text-sm">{error || 'Try selecting from the category page.'}</p>
          <div className="mt-6">
            <Link to={category ? `/categories/${category.slug}` : '/'} className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700">
              Go to category
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <PageHero
        variant="default"
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: category?.name ?? 'Category', to: category?.slug ? `/categories/${category.slug}` : undefined },
          { label: subcategory.name },
        ]}
        title={subcategory.name}
        subtitle={subcategory.description || `${filteredCourses.length} course${filteredCourses.length !== 1 ? 's' : ''} · Use filters below.`}
        actions={
          <Link
            to={`/courses?category=${encodeURIComponent(category?.slug ?? '')}`}
            className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 focus:ring-offset-2 focus:ring-offset-slate-900"
          >
            Browse all in category
          </Link>
        }
      />

      <section className="grid gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Filters</h2>
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Level</p>
                <select
                  value={filterLevel}
                  onChange={(e) => setFilterLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">All levels</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Price</p>
                <select
                  value={filterPrice}
                  onChange={(e) => setFilterPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">Any price</option>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Rating</p>
                <select
                  value={filterRating}
                  onChange={(e) => setFilterRating(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">Any rating</option>
                  <option value="4+">4+ stars</option>
                  <option value="3+">3+ stars</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setFilterLevel(''); setFilterPrice(''); setFilterRating(''); }}
              className="mt-4 w-full rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Reset filters
            </button>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-5">
          <h2 className="text-lg font-bold text-slate-900">Courses</h2>

          {filteredCourses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-600 shadow-sm">
              <p className="font-medium">No courses in this subcategory yet</p>
              <p className="mt-1 text-sm">Try another subcategory or browse all courses.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to={`/categories/${category?.slug}`} className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700">
                  Back to category
                </Link>
                <Link to="/courses" className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Browse all courses
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((course) => (
                <article
                  key={course._id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow"
                >
                  <button
                    type="button"
                    className="group flex flex-1 flex-col text-left"
                    onClick={() => navigate(`/courses/${course._id}`)}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                      {course.thumbnail ? (
                        <img src={course.thumbnail} alt="" className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform" loading="lazy" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-200 text-slate-400">
                          <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                          </svg>
                        </div>
                      )}
                      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                        <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200 backdrop-blur">
                          {levelLabel(normalizeLevel(course?.level))}
                        </span>
                        {formatDuration(course) && (
                          <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200 backdrop-blur">
                            {formatDuration(course)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-600">{course.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{instructorName(course)}</p>
                      {course.description && <p className="mt-2 text-sm text-slate-600 line-clamp-2">{course.description}</p>}
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                        {course.price != null && (
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                            {Number(course.price) > 0 ? `$${Number(course.price).toFixed(2)}` : 'Free'}
                          </span>
                        )}
                        {course.averageRating != null && (
                          <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                            ★ {Number(course.averageRating).toFixed(1)}
                            {course.totalReviews != null && ` (${course.totalReviews})`}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="border-t border-slate-100 p-4 pt-0">
                    <Link
                      to={`/courses/${course._id}`}
                      className="block w-full rounded-lg bg-indigo-600 py-2.5 text-center text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      View course
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
