import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { getSubcategoryBySlugs } from '../data/categories.js';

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
  // Keep existing model: only derive if fields already exist.
  // Supported optional shapes:
  // - durationMinutes: number (minutes)
  // - duration: number (minutes) [used on Lesson, but sometimes duplicated on Course by seeders]
  // - durationHours / hours: number (hours)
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

function getModality(course) {
  // Keep existing model: treat modality as optional.
  const raw = (course?.modality ?? course?.deliveryMode ?? course?.mode ?? '').toString().trim().toLowerCase();
  if (!raw) return 'unknown';
  if (raw.includes('self')) return 'self-paced';
  if (raw.includes('async')) return 'self-paced';
  if (raw.includes('instructor') || raw.includes('live') || raw.includes('led')) return 'instructor-led';
  if (raw.includes('blend') || raw.includes('hybrid')) return 'blended';
  return raw;
}

function modalityLabel(modality) {
  if (modality === 'self-paced') return 'Self-paced';
  if (modality === 'instructor-led') return 'Instructor-led';
  if (modality === 'blended') return 'Blended';
  if (modality === 'unknown') return 'Unknown';
  return modality;
}

export default function SubcategoryPage() {
  const { categorySlug, subcategorySlug } = useParams();
  const navigate = useNavigate();
  const { category, subcategory } = useMemo(
    () => getSubcategoryBySlugs(categorySlug, subcategorySlug),
    [categorySlug, subcategorySlug]
  );

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedLevels, setSelectedLevels] = useState(() => new Set());
  const [selectedDurations, setSelectedDurations] = useState(() => new Set());
  const [selectedModalities, setSelectedModalities] = useState(() => new Set());

  useEffect(() => {
    let cancelled = false;
    async function fetchCourses() {
      if (!category || !subcategory) {
        setLoading(false);
        setCourses([]);
        setError(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/api/courses');
        const list = res.data?.courses ?? [];
        if (!cancelled) setCourses(list);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Failed to load courses');
          setCourses([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchCourses();
    return () => {
      cancelled = true;
    };
  }, [category?.slug, subcategory?.slug]);

  const baseCourses = useMemo(() => {
    if (!category || !subcategory) return [];
    return courses.filter(
      (c) => c?.category === category.slug && c?.subcategorySlug === subcategory.slug
    );
  }, [courses, category, subcategory]);

  const filteredCourses = useMemo(() => {
    const levels = selectedLevels;
    const durations = selectedDurations;
    const modalities = selectedModalities;

    return baseCourses.filter((c) => {
      const lvl = normalizeLevel(c?.level);
      const durationBucket = getDurationBucket(c);
      const modality = getModality(c);

      const matchLevel = levels.size === 0 || levels.has(lvl);
      const matchDuration = durations.size === 0 || durations.has(durationBucket);
      const matchModality = modalities.size === 0 || modalities.has(modality);

      return matchLevel && matchDuration && matchModality;
    });
  }, [baseCourses, selectedLevels, selectedDurations, selectedModalities]);

  const filterMeta = useMemo(() => {
    const counts = {
      level: { beginner: 0, intermediate: 0, advanced: 0, unknown: 0 },
      duration: { '<2h': 0, '2-6h': 0, '6-12h': 0, '12h+': 0, unknown: 0 },
      modality: { 'self-paced': 0, 'instructor-led': 0, blended: 0, unknown: 0 },
    };
    baseCourses.forEach((c) => {
      const lvl = normalizeLevel(c?.level);
      const dur = getDurationBucket(c);
      const mod = getModality(c);

      if (counts.level[lvl] != null) counts.level[lvl] += 1;
      else counts.level.unknown += 1;

      if (counts.duration[dur] != null) counts.duration[dur] += 1;
      else counts.duration.unknown += 1;

      if (counts.modality[mod] != null) counts.modality[mod] += 1;
      else counts.modality.unknown += 1;
    });

    const activeCount = selectedLevels.size + selectedDurations.size + selectedModalities.size;

    return { counts, activeCount };
  }, [baseCourses, selectedLevels, selectedDurations, selectedModalities]);

  const resetFilters = () => {
    setSelectedLevels(new Set());
    setSelectedDurations(new Set());
    setSelectedModalities(new Set());
  };

  const toggleInSet = (set, value) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  if (!category || !subcategory) {
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to home
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Not found</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">We couldn’t find this subcategory</h1>
          <p className="mt-2 text-slate-600 text-sm">Try selecting a subcategory from the category page.</p>
          <div className="mt-6">
            <Link
              to={category ? `/categories/${category.slug}` : '/'}
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              Go to category
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="px-6 py-8 sm:px-10 sm:py-10">
          <nav aria-label="Breadcrumb" className="text-sm">
            <ol className="flex flex-wrap items-center gap-2 text-slate-600">
              <li>
                <Link to="/" className="font-medium hover:text-indigo-600 transition-colors">
                  Home
                </Link>
              </li>
              <li className="text-slate-300" aria-hidden>
                /
              </li>
              <li>
                <Link
                  to={`/categories/${category.slug}`}
                  className="font-medium hover:text-indigo-600 transition-colors"
                >
                  {category.title}
                </Link>
              </li>
              <li className="text-slate-300" aria-hidden>
                /
              </li>
              <li className="font-semibold text-slate-900" aria-current="page">
                {subcategory.title}
              </li>
            </ol>
          </nav>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Training catalogue
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {subcategory.title}
              </h1>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Browse <span className="font-semibold">{category.title}</span> courses, refined to{' '}
                <span className="font-semibold">{subcategory.title}</span>. Use filters to narrow by level, duration, and modality.
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2">
              <Link
                to={`/courses?category=${encodeURIComponent(category.slug)}`}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
              >
                Open marketplace
              </Link>
              <p className="text-xs text-slate-500">
                {filteredCourses.length} of {baseCourses.length} course{baseCourses.length !== 1 ? 's' : ''}
                {filterMeta.activeCount > 0 ? ` • ${filterMeta.activeCount} filter${filterMeta.activeCount !== 1 ? 's' : ''} applied` : ''}
              </p>
            </div>
          </div>

          {Array.isArray(subcategory.topics) && subcategory.topics.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {subcategory.topics.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        {/* Filter sidebar */}
        <aside className="lg:col-span-3">
          <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Filters</h2>
                <p className="mt-1 text-xs text-slate-600">Refine the list instantly (client-side)</p>
              </div>
              <button
                type="button"
                className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                onClick={resetFilters}
                disabled={filterMeta.activeCount === 0}
              >
                Reset filters
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Level</p>
                <div className="mt-2 space-y-2">
                  {[
                    { value: 'beginner', label: 'Beginner' },
                    { value: 'intermediate', label: 'Intermediate' },
                    { value: 'advanced', label: 'Advanced' },
                    { value: 'unknown', label: 'Unknown' },
                  ].map((opt) => (
                    <label key={opt.value} className="flex items-center justify-between gap-3 text-sm text-slate-700">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          checked={selectedLevels.has(opt.value)}
                          onChange={() => setSelectedLevels((prev) => toggleInSet(prev, opt.value))}
                        />
                        {opt.label}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{filterMeta.counts.level[opt.value] || 0}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Duration</p>
                <div className="mt-2 space-y-2">
                  {[
                    { value: '<2h', label: '< 2h' },
                    { value: '2-6h', label: '2–6h' },
                    { value: '6-12h', label: '6–12h' },
                    { value: '12h+', label: '12h+' },
                    { value: 'unknown', label: 'Unknown' },
                  ].map((opt) => (
                    <label key={opt.value} className="flex items-center justify-between gap-3 text-sm text-slate-700">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          checked={selectedDurations.has(opt.value)}
                          onChange={() => setSelectedDurations((prev) => toggleInSet(prev, opt.value))}
                        />
                        {opt.label}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{filterMeta.counts.duration[opt.value] || 0}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Modality</p>
                <div className="mt-2 space-y-2">
                  {[
                    { value: 'self-paced', label: 'Self-paced' },
                    { value: 'instructor-led', label: 'Instructor-led' },
                    { value: 'blended', label: 'Blended' },
                    { value: 'unknown', label: 'Unknown' },
                  ].map((opt) => (
                    <label key={opt.value} className="flex items-center justify-between gap-3 text-sm text-slate-700">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          checked={selectedModalities.has(opt.value)}
                          onChange={() => setSelectedModalities((prev) => toggleInSet(prev, opt.value))}
                        />
                        {opt.label}
                      </span>
                      <span className="text-xs font-medium text-slate-500">{filterMeta.counts.modality[opt.value] || 0}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Course list */}
        <div className="lg:col-span-9 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Courses</h2>
              <p className="mt-1 text-sm text-slate-600">
                Showing <span className="font-semibold">{filteredCourses.length}</span> result(s)
              </p>
            </div>
          </div>

          {loading && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" aria-hidden>
                  <div className="aspect-video animate-pulse bg-slate-200" />
                  <div className="space-y-3 p-4">
                    <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
                    <div className="h-9 w-full animate-pulse rounded-lg bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && !loading && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
              <p className="font-medium">Could not load courses</p>
              <p className="mt-1">{error}</p>
            </div>
          )}

          {!loading && !error && (
            <>
              {filteredCourses.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-600 shadow-sm">
                  <p className="font-medium">No courses found for this subcategory yet</p>
                  <p className="mt-1 text-sm">
                    This page filters by category + subcategory. If your backend doesn’t store subcategory yet, you’ll see
                    zero results.
                  </p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <Link
                      to={`/courses?category=${encodeURIComponent(category.slug)}`}
                      className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                    >
                      Browse category courses
                    </Link>
                    <Link
                      to="/courses"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                    >
                      Browse all courses
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCourses.map((course) => (
                    <article
                      key={course._id}
                      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md"
                    >
                      <button
                        type="button"
                        className="group flex flex-1 flex-col text-left"
                        onClick={() => navigate(`/courses/${course._id}`)}
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                          {course.thumbnail ? (
                            <img
                              src={course.thumbnail}
                              alt=""
                              className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-slate-200 text-slate-400">
                              <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={1.5}
                                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                                />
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
                          <h3 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-600">
                            {course.title}
                          </h3>
                          <p className="mt-1 text-sm text-slate-600">{instructorName(course)}</p>
                          {course.description && (
                            <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                              {course.description}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                              {modalityLabel(getModality(course))}
                            </span>
                            {course.price != null && (
                              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
                                {Number(course.price) > 0 ? `$${Number(course.price).toFixed(2)}` : 'Free'}
                              </span>
                            )}
                          </div>
                          {course.averageRating != null && (
                            <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-700">
                              <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                                ★ {Number(course.averageRating).toFixed(1)}
                              </span>
                              {course.totalReviews != null && <span className="text-slate-500">({course.totalReviews})</span>}
                            </div>
                          )}
                        </div>
                      </button>
                      <div className="border-t border-slate-100 p-4 pt-0">
                        <Link
                          to={`/courses/${course._id}`}
                          className="block w-full rounded-lg bg-indigo-600 py-2.5 text-center text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                        >
                          View course
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

