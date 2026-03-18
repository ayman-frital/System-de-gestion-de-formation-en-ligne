import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { CATEGORIES, normalizeCategorySlug } from '../data/categories.js';

export default function Courses() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const didInitFromUrl = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchCourses() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/api/courses');
        if (!cancelled && res.data?.courses) setCourses(res.data.courses);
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
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (didInitFromUrl.current) return;
    didInitFromUrl.current = true;
    const rawUrlCategory = searchParams.get('category') || '';
    const normalized = normalizeCategorySlug(rawUrlCategory);
    setCategoryFilter(normalized);

    // Back-compat: legacy URLs used category titles; normalize them into slugs in-place.
    if (rawUrlCategory && normalized && rawUrlCategory !== normalized) {
      const sp = new URLSearchParams(searchParams);
      sp.set('category', normalized);
      setSearchParams(sp, { replace: true });
    }
  }, [searchParams]);

  const categories = useMemo(() => {
    // Keep UI labels stable (titles), but use slugs as values.
    // Prefer the curated categories list, but only show ones that exist in current course data.
    const present = new Set();
    courses.forEach((c) => {
      if (c?.category) present.add(String(c.category));
    });

    const curated = CATEGORIES
      .filter((cat) => present.size === 0 || present.has(cat.slug))
      .map((cat) => ({ value: cat.slug, label: cat.title }));

    // If backend returns a slug that isn't in our curated list, still allow filtering it (label=slug).
    const curatedValues = new Set(curated.map((c) => c.value));
    const unknown = Array.from(present)
      .filter((slug) => !curatedValues.has(slug))
      .sort()
      .map((slug) => ({ value: slug, label: slug }));

    return [{ value: '', label: 'All' }, ...curated, ...unknown];
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      const matchTitle = !q || (c.title && c.title.toLowerCase().includes(q));
      const matchCategory = !categoryFilter || c.category === categoryFilter;
      return matchTitle && matchCategory;
    });
  }, [courses, searchQuery, categoryFilter]);

  const instructorName = (course) => {
    const instr = course.instructor;
    if (!instr) return 'Instructor';
    return typeof instr === 'object' ? instr.name || instr.email || 'Instructor' : 'Instructor';
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Course marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse and enroll in courses. Click a course or Enroll to view details.
          </p>
        </div>
      </header>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            type="search"
            placeholder="Search by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-900 placeholder-slate-500 transition-colors duration-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            aria-label="Search courses by title"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="category-filter" className="text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="category-filter"
            value={categoryFilter}
            onChange={(e) => {
              const next = e.target.value;
              setCategoryFilter(next);
              const sp = new URLSearchParams(searchParams);
              if (next) sp.set('category', next);
              else sp.delete('category');
              setSearchParams(sp, { replace: true });
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 transition-colors duration-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {categories.map((cat) => (
              <option key={cat.value || '__all__'} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              aria-hidden
            >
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
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-medium">Could not load courses</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {filteredCourses.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">
              <p className="font-medium">No courses match your filters.</p>
              <p className="mt-1 text-sm">
                Try adjusting the search or category, or check back later for new courses.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-200 text-slate-400">
                          <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h2 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-600">
                        {course.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {instructorName(course)}
                      </p>
                      {course.averageRating != null && (
                        <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-700">
                          <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                            ★ {Number(course.averageRating).toFixed(1)}
                          </span>
                          {course.totalReviews != null && (
                            <span className="text-slate-500">({course.totalReviews})</span>
                          )}
                        </div>
                      )}
                    </div>
                  </button>
                  <div className="border-t border-slate-100 p-4 pt-0">
                    <Link
                      to={`/courses/${course._id}`}
                      className="block w-full rounded-lg bg-indigo-600 py-2.5 text-center text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                    >
                      Enroll
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
