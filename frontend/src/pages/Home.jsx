import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';

/** Hook: true when the element is in view (with threshold). Used for scroll reveal. */
function useInView(options = {}) {
  const { threshold = 0.15, rootMargin = '0px 0px -40px 0px' } = options;
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold, rootMargin }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold, rootMargin]);
  return [ref, inView];
}

/**
 * One row in "Why learn with us": alternating image left/right with text.
 * Image overlaps into the text card for a layered, premium look (md+ only).
 * - Even index: text left, image right (image overlaps into left card from the right).
 * - Odd index: image left, text right (image overlaps into right card from the left).
 */
function FeatureRow({ feature, index }) {
  const [rowRef, inView] = useInView();
  const imageOnRight = index % 2 === 0; // section 1: image right, section 2: image left, etc.

  const imageTranslateClass = inView
    ? 'md:translate-x-0'
    : imageOnRight
      ? 'md:translate-x-10'
      : 'md:-translate-x-10';

  const imageOpacityClass = inView ? 'opacity-100' : 'opacity-0';
  const textEnterClass = inView ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0';

  return (
    <article ref={rowRef} className="relative py-16 sm:py-20">
      <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between md:gap-12">
        {/* Image behind */}
        <div
          className={`relative z-10 w-full md:w-[56%] ${imageOnRight ? 'md:order-2' : 'md:order-1'}`}
        >
          <div
            className={`relative h-72 overflow-hidden rounded-2xl bg-slate-100 shadow-lg sm:h-80 md:h-[26rem] ${imageTranslateClass} ${imageOpacityClass} transition-all duration-700 ease-out`}
          >
            <img
              src={feature.image}
              alt=""
              className="h-full w-full object-cover object-top scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/10 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Text card on top (overlaps image on md+) */}
        <div
          className={`relative z-20 w-full md:w-[44%] md:max-w-xl ${
            imageOnRight ? 'md:order-1 md:-mr-16' : 'md:order-2 md:-ml-16'
          }`}
        >
          <div
            className={`rounded-3xl bg-white border border-slate-100 shadow-xl p-8 lg:p-10 transition-all duration-700 ease-out ${textEnterClass}`}
          >
            <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {feature.title}
            </h3>
            <p className="mt-3 text-slate-600 leading-relaxed sm:text-base">
              {feature.description}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

function CategoryIcon({ icon }) {
  const name = (icon || 'folder').toLowerCase();
  const path = name === 'code' ? 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' : name === 'chart' ? 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm-3-5a2 2 0 012-2h2a2 2 0 012 2v2m0 4V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' : name === 'document' ? 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' : name === 'users' ? 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a4 4 0 014-4h3.5M4 21v-1a4 4 0 014-4h3.5' : name === 'chat' ? 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' : 'M4 6h16M4 12h16M4 18h10';
  return (
    <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={path} />
    </svg>
  );
}

const FEATURES = [
  {
    title: 'Learn at your pace',
    description: 'Watch lessons anytime and progress through courses on your own schedule.',
    image: '/feature-learn-pace.png',
  },
  {
    title: 'Take quizzes',
    description: 'Test your knowledge with quizzes and reinforce what you\'ve learned.',
    image: '/feature-quiz.png',
  },
  {
    title: 'Get certificates',
    description: 'Earn certificates when you complete courses and share your achievements.',
    image: '/feature-certificate.png',
  },
  {
    title: 'Track progress',
    description: 'See your completion status and pick up right where you left off.',
    image: '/feature-progress.png',
  },
];

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function fetchCategories() {
      setCategoriesLoading(true);
      try {
        const res = await api.get('/api/categories');
        if (!cancelled && res.data?.categories) setCategories(res.data.categories);
      } catch {
        if (!cancelled) setCategories([]);
      } finally {
        if (!cancelled) setCategoriesLoading(false);
      }
    }
    fetchCategories();
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <PageHero
        variant="large"
        className="rounded-none shadow-none"
        title="Learn skills that matter"
        subtitle="Master new topics with structured courses, quizzes, and certificates."
        showSearch
        searchPlaceholder="Search courses, topics, or keywords…"
        actions={
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-sm font-medium">
            <Link
              to="/#categories"
              className="inline-flex items-center gap-2 text-white/90 transition-colors duration-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 focus:ring-offset-slate-900 rounded-lg"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white/90">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h10" />
                </svg>
              </span>
              Browse categories
            </Link>
            <span className="text-white/40" aria-hidden>·</span>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 text-white/90 transition-colors duration-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 focus:ring-offset-slate-900 rounded-lg"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white/90">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </span>
              View all courses
            </Link>
          </div>
        }
      />

      <div className="container mx-auto px-4 py-12 sm:py-16 space-y-20 sm:space-y-24">
      {/* Categories (API-driven, M2I-style cards) — anchor for "Browse categories" */}
      <section id="categories">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore by category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Pick a domain to jump straight into relevant courses.
            </p>
          </div>
          <Link
            to="/courses"
            className="shrink-0 text-sm font-medium text-indigo-600 transition-colors duration-200 hover:text-indigo-700"
          >
            View all courses →
          </Link>
        </div>

        {categoriesLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6 animate-pulse">
                <div className="h-12 w-12 rounded-xl bg-slate-200" />
                <div className="mt-4 h-5 w-2/3 rounded bg-slate-200" />
                <div className="mt-2 h-4 w-full rounded bg-slate-100" />
                <div className="mt-2 h-4 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/categories/${cat.slug}`}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-[1px] hover:shadow-md hover:border-indigo-100"
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors duration-200 group-hover:bg-indigo-100">
                    <CategoryIcon icon={cat.icon} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-900 tracking-tight group-hover:text-indigo-700">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="mt-1 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    )}
                    <p className="mt-2 text-xs font-medium text-slate-500">
                      {cat.courseCount ?? 0} course{(cat.courseCount ?? 0) !== 1 ? 's' : ''}
                      {(cat.subcategories?.length ?? 0) > 0 && ` · ${cat.subcategories.length} subcategories`}
                    </p>
                  </div>
                  <svg className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
        {!categoriesLoading && categories.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-slate-600">
            <p className="font-medium">No categories yet</p>
            <p className="mt-1 text-sm">Categories will appear here once they are added.</p>
          </div>
        )}
      </section>

      {/* Why learn with us — vertical storytelling, alternating image/text (M2I-style) */}
      <section>
        <div className="mx-auto mb-16 max-w-2xl text-center sm:mb-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-indigo-600/90 sm:text-xs">
            Learning experience
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl sm:tracking-tight">
            Why learn with us
          </h2>
          <div
            className="mx-auto mt-5 h-px w-12 bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent sm:w-16"
            aria-hidden
          />
          <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg sm:leading-relaxed">
            A focused platform built for effective learning.
          </p>
        </div>
        <div className="flex flex-col gap-16 sm:gap-20 lg:gap-24">
          {FEATURES.map((feature, i) => (
            <FeatureRow key={i} feature={feature} index={i} />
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
    </>
  );
}
