import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import CourseThumbnail from '../components/CourseThumbnail.jsx';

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
  const hasActiveFilters = Boolean(searchQuery.trim() || categoryFilter || levelFilter || priceFilter);

  const instructorName = (course) => {
    const instr = course.instructor;
    if (!instr) return 'Instructor';
    return typeof instr === 'object' ? instr.name || instr.email || 'Instructor' : 'Instructor';
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setCategoryFilter('');
    setLevelFilter('');
    setPriceFilter('');
    applyFiltersToUrl({ search: '', category: '', level: '', price: '' });
  };

  return (
    <div className="page-section">
      <PageHero
        variant="large"
        className="rounded-none shadow-none"
        title="Course marketplace"
        subtitle="Discover high-quality courses, refine by level or category, and start learning in minutes."
        overlayVariant="indigo"
        showSearch
        searchSlot={
          <div className="relative w-full overflow-hidden rounded-xl bg-white shadow-xl shadow-black/20 transition-ui sm:rounded-2xl sm:ring-1 sm:ring-white/10">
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

      {/* Filters and quick actions */}
      <section className="surface-panel space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="section-kicker">Refine results</p>
            <h2 className="section-heading mt-1">Filters</h2>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="btn-secondary btn-sm"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="filter-bar">
          <div className="w-full min-w-[11rem] flex-1 sm:w-auto sm:flex-none">
            <label htmlFor="category-filter" className="form-label mb-1.5">Category</label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => {
                const v = e.target.value;
                setCategoryFilter(v);
                applyFiltersToUrl({ category: v });
              }}
              className="select-field py-2 text-sm"
            >
              {categoryOptions.map((cat) => (
                <option key={cat.value || '__all__'} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full min-w-[9rem] flex-1 sm:w-auto sm:flex-none">
            <label htmlFor="level-filter" className="form-label mb-1.5">Level</label>
            <select
              id="level-filter"
              value={levelFilter}
              onChange={(e) => {
                const v = e.target.value;
                setLevelFilter(v);
                applyFiltersToUrl({ level: v });
              }}
              className="select-field py-2 text-sm"
            >
              <option value="">All levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="w-full min-w-[7rem] flex-1 sm:w-auto sm:flex-none">
            <label htmlFor="price-filter" className="form-label mb-1.5">Price</label>
            <select
              id="price-filter"
              value={priceFilter}
              onChange={(e) => {
                const v = e.target.value;
                setPriceFilter(v);
                applyFiltersToUrl({ price: v });
              }}
              className="select-field py-2 text-sm"
            >
              <option value="">All prices</option>
              <option value="free">Free</option>
            </select>
          </div>
        </div>
      </section>

      {/* Content */}
      {loading && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="surface-elevated overflow-hidden"
              aria-hidden
            >
              <div className="skeleton aspect-video" />
              <div className="space-y-3 p-4">
                <div className="skeleton h-5 w-3/4" />
                <div className="skeleton h-4 w-1/2" />
                <div className="skeleton h-9 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="alert-error">
          <p className="font-semibold">Could not load courses</p>
          <p className="mt-1 text-xs text-red-800/90">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-600">
                Showing <span className="font-semibold text-slate-900">{filteredCourses.length}</span>{' '}
                course{filteredCourses.length === 1 ? '' : 's'}
              </p>
            </div>

            {filteredCourses.length === 0 ? (
              <div className="empty-state text-slate-600">
                <div className="empty-state-icon" aria-hidden>
                  <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-4.35-4.35m1.85-5.65a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z" />
                  </svg>
                </div>
                <p className="font-semibold text-slate-900">
                  {hasActiveFilters ? 'No courses match these filters yet.' : 'No courses available right now.'}
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  {hasActiveFilters
                    ? 'Try broadening your search or removing one filter to see more courses.'
                    : 'Check back later for newly published courses.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="btn-secondary mt-5"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map((course) => (
                  <article
                    key={course._id}
                    className="surface-interactive group flex flex-col overflow-hidden"
                  >
                    <button
                      type="button"
                      className="flex flex-1 flex-col text-left"
                      onClick={() => navigate(`/courses/${course._id}`)}
                    >
                      <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                        <CourseThumbnail
                          course={course}
                          imgClassName="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/20 via-transparent to-transparent opacity-80" />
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
                      <div className="flex flex-1 flex-col p-5">
                        <h2 className="line-clamp-2 text-base font-semibold tracking-tight text-slate-900 transition-colors duration-200 group-hover:text-brand-700 sm:text-lg">
                          {course.title}
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                          {instructorName(course)}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {course.averageRating != null && course.totalReviews > 0 && (
                            <span className="badge-warning">
                              ★ {Number(course.averageRating).toFixed(1)}
                              <span className="ml-1 text-amber-800/90">({course.totalReviews})</span>
                            </span>
                          )}
                          {course.category && (
                            <span className="badge-neutral">{course.category}</span>
                          )}
                        </div>
                      </div>
                    </button>
                    <div className="border-t border-slate-100/90 p-4 pt-0">
                      <Link to={`/courses/${course._id}`} className="btn-primary block w-full py-3">
                        View course
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
