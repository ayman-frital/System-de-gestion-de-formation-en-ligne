import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';

const LEVEL_LABELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

export default function Courses() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [priceFilter, setPriceFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const didInitFromUrl = useRef(false);

  useEffect(() => {
    let cancelled = false;
    api.get('/api/categories').then((res) => {
      if (!cancelled && res.data?.categories) setCategories(res.data.categories);
    }).catch(() => { if (!cancelled) setCategories([]); });
    return () => { cancelled = true; };
  }, []);

  const queryParams = useMemo(() => {
    const p = {};
    if (searchQuery.trim()) p.search = searchQuery.trim();
    if (categoryFilter) p.category = categoryFilter;
    if (levelFilter) p.level = levelFilter;
    if (priceFilter) p.price = priceFilter;
    return p;
  }, [searchQuery, categoryFilter, levelFilter, priceFilter]);

  useEffect(() => {
    let cancelled = false;
    async function fetchCourses() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/api/courses', { params: queryParams });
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
  }, [queryParams.search, queryParams.category, queryParams.level, queryParams.price]);

  useEffect(() => {
    if (didInitFromUrl.current) return;
    didInitFromUrl.current = true;
    const rawUrlCategory = searchParams.get('category') || '';
    const urlSearch = searchParams.get('search') || searchParams.get('q') || '';
    setCategoryFilter(rawUrlCategory.trim().toLowerCase());
    setSearchQuery(urlSearch);
    setLevelFilter(searchParams.get('level') || '');
    setPriceFilter(searchParams.get('price') || '');
  }, []);

  useEffect(() => {
    const search = searchParams.get('search') || searchParams.get('q') || '';
    const cat = searchParams.get('category') || '';
    const lvl = searchParams.get('level') || '';
    const pr = searchParams.get('price') || '';
    if (search !== searchQuery) setSearchQuery(search);
    if (cat !== categoryFilter) setCategoryFilter(cat);
    if (lvl !== levelFilter) setLevelFilter(lvl);
    if (pr !== priceFilter) setPriceFilter(pr);
  }, [searchParams]);

  const applyFiltersToUrl = (updates) => {
    const sp = new URLSearchParams(searchParams);
    if (updates.search !== undefined) (updates.search ? sp.set('search', updates.search) : sp.delete('search'));
    if (updates.category !== undefined) (updates.category ? sp.set('category', updates.category) : sp.delete('category'));
    if (updates.level !== undefined) (updates.level ? sp.set('level', updates.level) : sp.delete('level'));
    if (updates.price !== undefined) (updates.price ? sp.set('price', updates.price) : sp.delete('price'));
    setSearchParams(sp, { replace: true });
  };

  const categoryOptions = useMemo(() => {
    const opts = [{ value: '', label: 'All categories' }];
    categories.forEach((c) => opts.push({ value: c.slug, label: `${c.name} (${c.courseCount ?? 0})` }));
    return opts;
  }, [categories]);

  const filteredCourses = courses;

  const instructorName = (course) => {
    const instr = course.instructor;
    if (!instr) return 'Instructor';
    return typeof instr === 'object' ? instr.name || instr.email || 'Instructor' : 'Instructor';
  };

  return (
    <div className="space-y-6">
      <PageHero
        variant="default"
        title="Course marketplace"
        subtitle="Browse and enroll in courses. Click a course or Enroll to view details."
        showSearch
        searchSlot={
          <div className="relative w-full overflow-hidden rounded-xl bg-white shadow-xl shadow-black/20 sm:rounded-2xl sm:ring-1 sm:ring-white/10">
            <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-slate-400">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="search"
              placeholder="Search by title, description, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onBlur={() => applyFiltersToUrl({ search: searchQuery.trim() })}
              onKeyDown={(e) => e.key === 'Enter' && applyFiltersToUrl({ search: searchQuery.trim() })}
              className="min-h-[3.25rem] w-full border-0 bg-transparent py-4 pl-12 pr-5 text-base text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-0"
              aria-label="Search courses"
            />
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="category-filter" className="text-sm font-medium text-slate-700">Category</label>
          <select
            id="category-filter"
            value={categoryFilter}
            onChange={(e) => { const v = e.target.value; setCategoryFilter(v); applyFiltersToUrl({ category: v }); }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {categoryOptions.map((cat) => (
              <option key={cat.value || '__all__'} value={cat.value}>{cat.label}</option>
            ))}
          </select>
          <label htmlFor="level-filter" className="text-sm font-medium text-slate-700">Level</label>
          <select
            id="level-filter"
            value={levelFilter}
            onChange={(e) => { const v = e.target.value; setLevelFilter(v); applyFiltersToUrl({ level: v }); }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <label htmlFor="price-filter" className="text-sm font-medium text-slate-700">Price</label>
          <select
            id="price-filter"
            value={priceFilter}
            onChange={(e) => { const v = e.target.value; setPriceFilter(v); applyFiltersToUrl({ price: v }); }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All</option>
            <option value="free">Free</option>
          </select>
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
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course) => (
                <article
                  key={course._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md"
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
                      <div className="absolute bottom-2 left-2 flex flex-wrap gap-1.5">
                        {course.level && (
                          <span className="rounded-md bg-slate-800/80 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                            {LEVEL_LABELS[course.level] || course.level}
                          </span>
                        )}
                        {(course.price == null || course.price === 0) ? (
                          <span className="rounded-md bg-emerald-600/90 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">Free</span>
                        ) : (
                          <span className="rounded-md bg-slate-800/80 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">{Number(course.price).toFixed(0)} €</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h2 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-600">
                        {course.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {instructorName(course)}
                      </p>
                      <div className="mt-2 flex items-center gap-2 flex-wrap">
                        {course.averageRating != null && course.totalReviews > 0 && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-sm font-medium text-amber-800">
                            ★ {Number(course.averageRating).toFixed(1)}
                            <span className="text-amber-700">({course.totalReviews})</span>
                          </span>
                        )}
                        {course.category && (
                          <span className="text-xs text-slate-500">{course.category}</span>
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="border-t border-slate-100 p-4 pt-0">
                    <Link
                      to={`/courses/${course._id}`}
                      className="block w-full rounded-xl bg-indigo-600 py-3 text-center text-sm font-semibold text-white transition-colors duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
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
  );
}
