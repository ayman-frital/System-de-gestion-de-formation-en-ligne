import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getCategoryBySlug } from '../data/categories.js';

function CategoryImage({ category }) {
  if (category?.image) {
    return <img src={category.image} alt="" className="h-full w-full object-cover" loading="lazy" />;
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

export default function CategoryPage() {
  const { categorySlug } = useParams();
  const category = useMemo(() => getCategoryBySlug(categorySlug), [categorySlug]);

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
          <p className="mt-2 text-slate-600 text-sm">Try selecting a category from the home page.</p>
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

  const subcats = category.subcategories || [];

  return (
    <div className="space-y-10 sm:space-y-14">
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
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="aspect-[4/3] w-full">
                  <CategoryImage category={category} />
                </div>
                <div className="border-t border-slate-100 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Curated focus</p>
                  <p className="mt-1 text-sm text-slate-700">
                    Explore learning paths tailored to {category.title.toLowerCase()}.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Explore subcategories</h2>
            <p className="mt-1 text-sm text-slate-600">Choose a path to see topics and matching courses.</p>
          </div>
          <Link
            to={`/courses?category=${encodeURIComponent(category.slug)}`}
            className="shrink-0 text-sm font-medium text-indigo-600 transition-colors duration-200 hover:text-indigo-700"
          >
            Browse all courses →
          </Link>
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
                  <h3 className="text-lg font-semibold text-slate-900 tracking-tight">{sc.title}</h3>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {Array.isArray(sc.topics) && sc.topics.length > 0
                    ? sc.topics.slice(0, 3).join(' • ')
                    : `Discover curated courses in ${sc.title.toLowerCase()}.`}
                </p>
                <div className="mt-5">
                  <Link
                    to={`/categories/${category.slug}/${sc.slug}`}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                  >
                    Explore
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

