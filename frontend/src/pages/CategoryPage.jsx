import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';

function CategoryIcon({ icon }) {
  const name = (icon || 'folder').toLowerCase();
  const path = name === 'code' ? 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' : name === 'chart' ? 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm-3-5a2 2 0 012-2h2a2 2 0 012 2v2m0 4V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' : name === 'document' ? 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' : name === 'users' ? 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a4 4 0 014-4h3.5M4 21v-1a4 4 0 014-4h3.5' : name === 'chat' ? 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z' : 'M4 6h16M4 12h16M4 18h10';
  return (
    <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={path} />
    </svg>
  );
}

export default function CategoryPage() {
  const { categorySlug } = useParams();
  const navigate = useNavigate();
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categoryHeroSearch, setCategoryHeroSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!categorySlug) {
      setLoading(false);
      setCategory(null);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .get(`/api/categories/${encodeURIComponent(categorySlug)}`)
      .then((res) => {
        if (!cancelled && res.data?.category) setCategory(res.data.category);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Failed to load category');
          setCategory(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [categorySlug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-12 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-6 w-full max-w-2xl animate-pulse rounded bg-slate-100" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6 animate-pulse">
              <div className="h-6 w-2/3 rounded bg-slate-200" />
              <div className="mt-2 h-4 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !category) {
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
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">We couldn't find this category</h1>
          <p className="mt-2 text-slate-600 text-sm">{error || 'Try selecting a category from the home page.'}</p>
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
      <PageHero
        variant="large"
        overlayVariant="indigo"
        className="rounded-none shadow-none"
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: category.name },
        ]}
        title={category.name}
        subtitle={category.description || `${category.courseCount ?? 0} course${(category.courseCount ?? 0) !== 1 ? 's' : ''} in this category.`}
        icon={<CategoryIcon icon={category.icon} />}
        showSearch
        searchPlaceholder={`Search in ${category.name}…`}
        searchSlot={
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = categoryHeroSearch.trim();
              const base = `/courses?category=${encodeURIComponent(category.slug)}`;
              navigate(q ? `${base}&search=${encodeURIComponent(q)}` : base);
            }}
            className="w-full"
          >
            <div className="flex flex-col gap-0 overflow-hidden rounded-xl bg-white shadow-xl shadow-black/20 sm:flex-row sm:rounded-2xl sm:ring-1 sm:ring-white/10">
              <label htmlFor="category-hero-search" className="sr-only">
                Search courses in this category
              </label>
              <input
                id="category-hero-search"
                type="search"
                value={categoryHeroSearch}
                onChange={(e) => setCategoryHeroSearch(e.target.value)}
                placeholder={`Search in ${category.name}…`}
                className="min-h-[3.25rem] flex-1 border-0 bg-white px-5 py-4 text-base text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-0 sm:rounded-l-2xl sm:rounded-r-none rounded-t-xl"
                autoComplete="off"
              />
              <button
                type="submit"
                className="min-h-[3.25rem] shrink-0 bg-indigo-600 px-8 py-4 font-semibold text-white transition-colors duration-200 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-900 sm:rounded-r-2xl sm:rounded-l-none rounded-b-xl flex items-center justify-center gap-2"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search
              </button>
            </div>
          </form>
        }
        actions={
          <Link
            to={`/courses?category=${encodeURIComponent(category.slug)}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 focus:ring-offset-2 focus:ring-offset-slate-900"
          >
            Browse all courses in this category
            <span aria-hidden>→</span>
          </Link>
        }
      />

      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Explore subcategories</h2>
          <p className="mt-1 text-sm text-slate-600">Choose a path to see matching courses.</p>
        </div>

        {subcats.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm text-slate-600">
            <p className="font-medium">No subcategories yet</p>
            <p className="mt-1 text-sm">Subcategories will appear here once they are added.</p>
            <Link
              to={`/courses?category=${encodeURIComponent(category.slug)}`}
              className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Browse courses →
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subcats.map((sc) => (
              <div
                key={sc._id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-[1px] hover:shadow-md"
              >
                <div className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 bg-gradient-to-br from-indigo-50/70 to-transparent" />
                <div className="relative">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-lg font-semibold text-slate-900 tracking-tight">{sc.name}</h3>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </span>
                  </div>
                  {sc.description && (
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {sc.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    {sc.courseCount ?? 0} course{(sc.courseCount ?? 0) !== 1 ? 's' : ''}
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
        )}
      </section>
    </div>
  );
}
