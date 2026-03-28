import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { useAuth } from '../context/AuthContext.jsx';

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

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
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
            className={`group/img relative h-72 overflow-hidden rounded-2xl bg-slate-100 shadow-card ring-1 ring-slate-200/60 sm:h-80 md:h-[26rem] ${imageTranslateClass} ${imageOpacityClass} transition-all duration-700 ease-out`}
          >
            <img
              src={feature.image}
              alt=""
              className="h-full w-full object-cover object-top scale-[1.03] transition-transform duration-500 ease-out group-hover/img:scale-[1.06]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/15 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Text card on top (overlaps image on md+) */}
        <div
          className={`relative z-20 w-full md:w-[44%] md:max-w-xl ${
            imageOnRight ? 'md:order-1 md:-mr-16' : 'md:order-2 md:-ml-16'
          }`}
        >
          <div
            className={`surface-elevated border border-slate-100/90 p-8 shadow-card transition-all duration-700 ease-out lg:p-10 ${textEnterClass}`}
          >
            <h3 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {feature.title}
            </h3>
            <p className="mt-3 text-slate-600 leading-relaxed sm:text-base text-pretty">
              {feature.description}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

function CategoryIcon({ icon, className = 'h-8 w-8' }) {
  const name = (icon || 'folder').toLowerCase();
  const path = name === 'code' ? 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' : name === 'chart' ? 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm-3-5a2 2 0 012-2h2a2 2 0 012 2v2m0 4V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' : name === 'document' ? 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' : name === 'users' ? 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a4 4 0 014-4h3.5M4 21v-1a4 4 0 014-4h3.5' : name === 'chat' ? 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' : 'M4 6h16M4 12h16M4 18h10';
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={path} />
    </svg>
  );
}

function CategoryCardLink({ cat }) {
  return (
    <Link
      to={`/categories/${cat.slug}`}
      className="surface-interactive group relative flex min-w-[280px] max-w-[320px] shrink-0 flex-col overflow-hidden rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/35 focus-visible:ring-offset-2 sm:min-w-[300px]"
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100/80 transition-colors duration-200 group-hover:bg-brand-100">
          <CategoryIcon icon={cat.icon} className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-snug text-slate-900 tracking-tight transition-colors duration-200 group-hover:text-brand-700">
            {cat.name}
          </h3>
          {cat.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
              {cat.description}
            </p>
          )}
          <p className="mt-2 text-xs font-medium text-slate-500">
            {cat.courseCount ?? 0} course{(cat.courseCount ?? 0) !== 1 ? 's' : ''}
            {(cat.subcategories?.length ?? 0) > 0 && ` · ${cat.subcategories.length} subcategories`}
          </p>
        </div>
        <svg
          className="h-4 w-4 shrink-0 translate-x-0 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-brand-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </Link>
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
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const prefersReducedMotion = usePrefersReducedMotion();
  const dashboardPath = user
    ? (user.role === 'admin'
      ? '/dashboard/admin'
      : user.role === 'instructor'
        ? '/dashboard/instructor'
        : '/dashboard/student')
    : '/dashboard/student';
  const isInstructor = user?.role === 'instructor';
  const isStudent = user?.role === 'student';

  const ctaTitle = user
    ? (isInstructor ? 'Ready to manage your teaching workspace?' : 'Ready to continue learning?')
    : 'Ready to start learning?';

  const ctaDescription = user
    ? (isInstructor
      ? 'Open your instructor dashboard to manage courses, lessons, quizzes, and revenue.'
      : 'Jump back into your dashboard or discover new courses.')
    : 'Join thousands of learners. Browse our courses and take the first step today.';

  const primaryCta = isInstructor
    ? { to: '/dashboard/instructor', label: 'Go to instructor dashboard' }
    : { to: '/courses', label: 'Browse courses' };

  const secondaryCta = user
    ? (isInstructor
      ? { to: '/dashboard/instructor/create', label: 'Create a course' }
      : { to: dashboardPath, label: 'Go to dashboard' })
    : { to: '/register', label: 'Create an account' };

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
        overlayVariant="indigo"
        className="rounded-none shadow-none"
        backgroundImage="url('/hero-dev-team.png')"
        backgroundPosition="center center"
        title="Learn skills that matter"
        subtitle="Master new topics with structured courses, quizzes, and certificates."
        showSearch
        searchPlaceholder="Search courses, topics, or keywords…"
        actions={
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Link
              to="/#categories"
              className="focus-ring inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-700 shadow-lg shadow-black/15 transition-all duration-200 ease-out hover:bg-white/95 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h10" />
                </svg>
              </span>
              Browse categories
            </Link>
            <Link
              to="/courses"
              className="focus-ring inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 ease-out hover:border-white/35 hover:bg-white/15 hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </span>
              View all courses
            </Link>
          </div>
        }
      />

      <div className="container mx-auto space-y-20 px-4 py-14 sm:space-y-28 sm:py-20">
      {/* Categories (API-driven) — anchor for "Browse categories" */}
      <section id="categories" className="scroll-mt-24" aria-labelledby="home-catalog-heading">
        <div className="mb-10 flex flex-col gap-6 border-b border-slate-200/80 pb-10 sm:mb-12 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
          <div className="min-w-0 space-y-2">
            <p className="section-kicker">Catalog</p>
            <h2 id="home-catalog-heading" className="section-title">
              Explore by category
            </h2>
            <p className="section-subtitle max-w-xl text-pretty">
              Pick a domain to jump straight into relevant courses.
            </p>
          </div>
          <Link
            to="/courses"
            className="btn-secondary btn-sm shrink-0 self-start sm:self-auto"
          >
            View all courses
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>

        {categoriesLoading ? (
          <div className="page-bleed overflow-hidden">
            <div className="flex w-max gap-3 sm:gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div
                  key={i}
                  className="surface-card flex min-w-[280px] max-w-[320px] shrink-0 flex-col rounded-2xl p-4 sm:min-w-[300px]"
                >
                  <div className="flex items-start gap-3">
                    <div className="skeleton h-10 w-10 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2.5 pt-0.5">
                      <div className="skeleton h-4 w-2/3 rounded-lg" />
                      <div className="skeleton h-3 w-full rounded" />
                      <div className="skeleton h-3 w-4/5 rounded" />
                      <div className="skeleton mt-2 h-3 w-1/2 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          categories.length > 0 &&
          (prefersReducedMotion ? (
            <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
              {categories.map((cat) => (
                <CategoryCardLink key={cat._id} cat={cat} />
              ))}
            </div>
          ) : (
            <div
              className="page-bleed overflow-hidden"
              role="region"
              aria-label="Categories"
            >
              <div className="home-categories-marquee-track">
                {[...categories, ...categories].map((cat, i) => (
                  <CategoryCardLink key={`${cat._id}-${i}`} cat={cat} />
                ))}
              </div>
            </div>
          ))
        )}
        {!categoriesLoading && categories.length === 0 && (
          <div className="empty-state border border-dashed border-slate-200/90 bg-slate-50/50">
            <div className="empty-state-icon text-brand-500" aria-hidden>
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </div>
            <p className="font-semibold text-slate-800">No categories yet</p>
            <p className="mt-2 text-sm text-slate-600">
              Categories will appear here once they are added. Check back soon or browse all courses.
            </p>
            <Link to="/courses" className="link-primary mt-6 inline-flex text-sm font-semibold">
              Browse courses
            </Link>
          </div>
        )}
      </section>

      {/* Why learn with us — vertical storytelling, alternating image/text (M2I-style) */}
      <section aria-labelledby="home-features-heading">
        <div className="mx-auto mb-14 max-w-2xl text-center sm:mb-20">
          <p className="section-kicker">Learning experience</p>
          <h2 id="home-features-heading" className="section-title mt-3 sm:mt-4">
            Why learn with us
          </h2>
          <div
            className="mx-auto mt-5 h-px w-12 bg-gradient-to-r from-transparent via-brand-400/45 to-transparent sm:w-16"
            aria-hidden
          />
          <p className="section-subtitle mx-auto mt-6 max-w-prose text-pretty">
            A focused platform built for effective learning.
          </p>
        </div>
        <div className="flex flex-col">
          {FEATURES.map((feature, i) => (
            <FeatureRow key={i} feature={feature} index={i} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="surface-elevated relative overflow-hidden ring-1 ring-slate-200/60" aria-labelledby="home-cta-heading">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-50/80 via-white to-slate-50" />
        <div className="relative px-6 py-14 text-center sm:px-10 sm:py-16">
          <h2 id="home-cta-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {ctaTitle}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-slate-600 text-pretty">
            {ctaDescription}
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={primaryCta.to}
              className="btn-primary inline-flex gap-2 px-8 py-3.5 text-base shadow-lg shadow-brand-500/20"
            >
              {primaryCta.label}
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
            <Link to={secondaryCta.to} className="btn-secondary inline-flex px-8 py-3.5 text-base">
              {secondaryCta.label}
            </Link>
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
