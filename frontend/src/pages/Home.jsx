import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { CATEGORIES } from '../data/categories.js';

const HOME_CATEGORIES = CATEGORIES;

const FEATURES = [
  {
    title: 'Learn at your pace',
    description: 'Watch lessons anytime and progress through courses on your own schedule.',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    title: 'Take quizzes',
    description: 'Test your knowledge with quizzes and reinforce what you\'ve learned.',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: 'Get certificates',
    description: 'Earn certificates when you complete courses and share your achievements.',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    ),
  },
  {
    title: 'Track progress',
    description: 'See your completion status and pick up right where you left off.',
    icon: (
      <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

function instructorName(course) {
  const instr = course.instructor;
  if (!instr) return 'Instructor';
  return typeof instr === 'object' ? instr.name || instr.email || 'Instructor' : 'Instructor';
}

export default function Home() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchCourses() {
      setCoursesLoading(true);
      setCoursesError(null);
      try {
        const res = await api.get('/api/courses');
        if (!cancelled && res.data?.courses) {
          setCourses(res.data.courses.slice(0, 6));
        }
      } catch (err) {
        if (!cancelled) {
          setCoursesError(err.response?.data?.error || err.message || 'Failed to load courses');
          setCourses([]);
        }
      } finally {
        if (!cancelled) setCoursesLoading(false);
      }
    }
    fetchCourses();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-xl">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 via-slate-900 to-slate-800" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.25),transparent)]" />
        <div className="relative px-6 py-16 sm:px-10 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Learn skills that matter
            </h1>
            <p className="mt-6 text-lg text-slate-300 sm:text-xl">
              Master new topics with structured courses, quizzes, and certificates. Start learning today.
            </p>
            <div className="mt-10">
              <Link
                to="/courses"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 transition-colors duration-200 hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-900"
              >
                Browse courses
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore by category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Pick a category to jump straight into relevant courses.
            </p>
          </div>
          <Link
            to="/courses"
            className="shrink-0 text-sm font-medium text-indigo-600 transition-colors duration-200 hover:text-indigo-700"
          >
            View all categories →
          </Link>
        </div>

        <div className="flex flex-wrap gap-3">
          {HOME_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/categories/${cat.slug}`}
              className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-[1px] hover:border-indigo-200 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-colors duration-200 group-hover:bg-indigo-100">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h10" />
                </svg>
              </span>
              <span>{cat.title}</span>
              <svg className="h-4 w-4 text-slate-400 transition-colors duration-200 group-hover:text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured courses */}
      <section>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Featured courses
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Explore popular courses and start your learning journey.
            </p>
          </div>
          <Link
            to="/courses"
            className="shrink-0 text-sm font-medium text-indigo-600 transition-colors duration-200 hover:text-indigo-700"
          >
            View all courses →
          </Link>
        </div>

        {coursesLoading && (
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

        {coursesError && !coursesLoading && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            <p className="font-medium">Could not load featured courses</p>
            <p className="mt-1">{coursesError}</p>
            <Link to="/courses" className="mt-4 inline-block text-indigo-600 font-medium hover:text-indigo-700">
              Go to courses →
            </Link>
          </div>
        )}

        {!coursesLoading && !coursesError && courses.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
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
                    Enroll
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {!coursesLoading && !coursesError && courses.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">
            <p className="font-medium">No courses yet</p>
            <p className="mt-1 text-sm">Check back soon for new courses.</p>
            <Link to="/courses" className="mt-4 inline-block text-indigo-600 font-medium hover:text-indigo-700">
              Go to courses →
            </Link>
          </div>
        )}
      </section>

      {/* Features */}
      <section>
        <div className="mb-10">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Why learn with us
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            A focused platform built for effective learning.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                {feature.icon}
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 to-slate-50" />
        <div className="relative px-6 py-14 sm:px-10 sm:py-16 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Ready to start learning?
          </h2>
          <p className="mt-4 max-w-xl mx-auto text-slate-600">
            Join thousands of learners. Browse our courses and take the first step today.
          </p>
          <div className="mt-8">
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 transition-colors duration-200 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Browse courses
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
