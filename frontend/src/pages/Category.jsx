import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import { getCategoryBySlug } from '../data/categories.js';

function instructorName(course) {
  const instr = course.instructor;
  if (!instr) return 'Instructor';
  return typeof instr === 'object' ? instr.name || instr.email || 'Instructor' : 'Instructor';
}

function CategoryImage({ category }) {
  if (category?.image) {
    return (
      <img
        src={category.image}
        alt=""
        className="h-full w-full object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-indigo-500/20 via-slate-900/10 to-slate-900/0">
      <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/20 blur-2xl" />
      <div className="absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-slate-900/10 blur-2xl" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_30%_10%,rgba(99,102,241,0.25),transparent)]" />
      <div className="relative flex h-full w-full items-center justify-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/70 shadow-sm ring-1 ring-slate-200 backdrop-blur">
          <svg className="h-10 w-10 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h10" />
          </svg>
        </div>
      </div>
    </div>
  );
}

export default function Category() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const category = useMemo(() => getCategoryBySlug(slug), [slug]);

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchCourses() {
      if (!category) {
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
  }, [category?.slug]);

  const relatedCourses = useMemo(() => {
    if (!category) return [];
    return courses.filter((c) => c?.category && c.category === category.slug);
  }, [courses, category]);

  if (!category) {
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
          <p className="text-sm font-semibold text-slate-500">Category not found</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">We couldn’t find this category</h1>
          <p className="mt-2 text-slate-600 text-sm">
            Try going back to the home page and selecting a category.
          </p>
          <div className="mt-6">
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              Go to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const subcats = (category.subcategories || []).slice(0, 6);

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 to-slate-50" />
        <div className="relative px-6 py-10 sm:px-10 sm:py-14">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </Link>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                {category.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {category.description}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to={`/courses?category=${encodeURIComponent(category.slug)}`}
                  className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                >
                  Browse all courses
                </Link>
                <a
                  href="#related-courses"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                >
                  View related courses
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="aspect-[4/3] w-full">
                  <CategoryImage category={category} />
                </div>
                <div className="border-t border-slate-100 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Curated focus
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    Premium learning paths tailored to {category.title.toLowerCase()}.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subcategories */}
      <section>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore subcategories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose a path and discover courses that match your goals.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subcats.map((sc) => (
            <div
              key={sc.slug}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-[1px] hover:shadow-md"
            >
              <div className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 bg-gradient-to-br from-indigo-50/70 to-transparent" />
              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-lg font-semibold text-slate-900 tracking-tight">
                    {sc.title}
                  </h3>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Discover curated courses in {sc.title.toLowerCase()}.
                </p>
                <div className="mt-5">
                  <Link
                    to={`/courses?category=${encodeURIComponent(category.slug)}`}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                  >
                    Discover courses
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Related courses */}
      <section id="related-courses">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Related courses
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Courses filtered by <span className="font-semibold">{category.title}</span>.
            </p>
          </div>
          <Link
            to={`/courses?category=${encodeURIComponent(category.slug)}`}
            className="shrink-0 text-sm font-medium text-indigo-600 transition-colors duration-200 hover:text-indigo-700"
          >
            View in marketplace →
          </Link>
        </div>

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
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            <p className="font-medium">Could not load related courses</p>
            <p className="mt-1">{error}</p>
            <Link
              to="/courses"
              className="mt-4 inline-block text-indigo-600 font-medium hover:text-indigo-700"
            >
              Go to courses →
            </Link>
          </div>
        )}

        {!loading && !error && (
          <>
            {relatedCourses.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-600 shadow-sm">
                <p className="font-medium">No related courses yet</p>
                <p className="mt-1 text-sm">
                  We couldn’t find courses in this category. Try browsing all courses.
                </p>
                <div className="mt-6">
                  <Link
                    to="/courses"
                    className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                  >
                    Browse courses
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {relatedCourses.map((course) => (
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
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="font-semibold text-slate-900 line-clamp-2 group-hover:text-indigo-600">
                          {course.title}
                        </h3>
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
                        View course
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

