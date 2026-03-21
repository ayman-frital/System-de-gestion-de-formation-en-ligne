import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const DEFAULT_BACKGROUND_IMAGE = "url('/hero-bg.png')";

/** @type {Record<string, { main: string; radial: string }>} */
const OVERLAY_LAYERS = {
  brand: {
    main: `linear-gradient(to bottom,
      rgba(55, 25, 35, 0.72) 0%,
      rgba(70, 28, 42, 0.65) 40%,
      rgba(60, 22, 35, 0.78) 100%)`,
    radial:
      'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(90, 30, 45, 0.35), transparent 70%)',
  },
  indigo: {
    main: `linear-gradient(to bottom,
      rgba(30, 27, 75, 0.78) 0%,
      rgba(49, 46, 129, 0.65) 45%,
      rgba(30, 27, 60, 0.82) 100%)`,
    radial:
      'radial-gradient(ellipse 80% 60% at 50% 35%, rgba(99, 102, 241, 0.38), transparent 70%)',
  },
  slate: {
    main: `linear-gradient(to bottom,
      rgba(15, 23, 42, 0.85) 0%,
      rgba(30, 41, 59, 0.75) 50%,
      rgba(15, 23, 42, 0.9) 100%)`,
    radial:
      'radial-gradient(ellipse 75% 55% at 50% 30%, rgba(71, 85, 105, 0.32), transparent 65%)',
  },
};

/**
 * Shared premium hero (homepage visual language): image + overlay, white typography,
 * optional search bar and actions. Variants control height and type scale only.
 *
 * @param {object} props
 * @param {string} [props.title]
 * @param {string} [props.subtitle]
 * @param {Array<{ label: string, to?: string }>|React.ReactNode} [props.breadcrumb]
 * @param {React.ReactNode} [props.actions]
 * @param {boolean} [props.showSearch]
 * @param {React.ReactNode} [props.searchSlot] — custom search UI; if omitted and showSearch, uses built-in navigate-to-/courses search
 * @param {string} [props.searchPlaceholder]
 * @param {'large'|'default'|'compact'} [props.variant]
 * @param {'brand'|'indigo'|'slate'} [props.overlayVariant]
 * @param {'center'|'left'} [props.align]
 * @param {string} [props.backgroundImage] — CSS url(...) or path; pass `url('...')`
 * @param {string} [props.backgroundPosition]
 * @param {React.ReactNode} [props.icon]
 * @param {string} [props.className]
 * @param {string} [props.ariaLabel]
 */
export default function PageHero({
  title,
  subtitle,
  breadcrumb,
  actions,
  showSearch,
  searchSlot,
  searchPlaceholder = 'Search courses, topics, or keywords…',
  variant = 'default',
  overlayVariant = 'brand',
  align = 'center',
  backgroundImage,
  backgroundPosition = 'center top',
  icon,
  className = '',
  ariaLabel = 'Page hero',
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const layers = OVERLAY_LAYERS[overlayVariant] ?? OVERLAY_LAYERS.brand;
  const bgImage = backgroundImage ?? DEFAULT_BACKGROUND_IMAGE;

  const isCenter = align === 'center';
  const alignText = isCenter ? 'text-center' : 'text-left';
  const alignItems = isCenter ? 'items-center' : 'items-start';
  const contentMax = variant === 'large' ? 'max-w-4xl' : variant === 'default' ? 'max-w-5xl' : 'max-w-6xl';

  const titleClasses =
    variant === 'large'
      ? 'text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-6xl'
      : variant === 'default'
        ? 'text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl'
        : 'text-xl font-semibold tracking-tight text-white sm:text-2xl lg:text-3xl';

  const subtitleClasses =
    variant === 'large'
      ? 'mt-4 max-w-2xl text-lg text-white/90 sm:text-xl lg:text-xl'
      : variant === 'default'
        ? 'mt-3 max-w-3xl text-base leading-relaxed text-white/88 sm:text-lg'
        : 'mt-1 max-w-3xl text-sm text-white/80 sm:text-base';

  const innerPy =
    variant === 'large'
      ? 'py-16 sm:py-20 lg:py-28'
      : variant === 'default'
        ? 'py-12 sm:py-16 lg:py-20'
        : 'py-6 sm:py-8 md:py-10';

  const minHClass =
    variant === 'large'
      ? 'min-h-[60vh] sm:min-h-[70vh] lg:min-h-[80vh]'
      : variant === 'default'
        ? 'min-h-[44vh] sm:min-h-[48vh] lg:min-h-[52vh]'
        : '';

  const handleBuiltInSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) navigate(`/courses?search=${encodeURIComponent(q)}`);
    else navigate('/courses');
  };

  const renderBreadcrumb = () => {
    if (!breadcrumb) return null;
    if (typeof breadcrumb === 'object' && !Array.isArray(breadcrumb) && breadcrumb?.type) {
      return (
        <nav aria-label="Breadcrumb" className={`mb-4 ${alignText}`}>
          {breadcrumb}
        </nav>
      );
    }
    const items = Array.isArray(breadcrumb) ? breadcrumb : [];
    if (items.length === 0) return null;
    return (
      <nav aria-label="Breadcrumb" className={`mb-4 ${alignText}`}>
        <ol
          className={`flex flex-wrap gap-x-2 gap-y-1 text-sm ${isCenter ? 'justify-center' : 'justify-start'}`}
        >
          {items.map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && (
                <li className="text-white/35 select-none" aria-hidden>
                  /
                </li>
              )}
              <li>
                {item.to != null ? (
                  <Link
                    to={item.to}
                    className="font-medium text-white/85 transition-colors duration-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/40 focus:ring-offset-2 focus:ring-offset-slate-900 rounded"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    className={
                      i === items.length - 1
                        ? 'font-semibold text-white'
                        : 'text-white/85'
                    }
                    aria-current={i === items.length - 1 ? 'page' : undefined}
                  >
                    {item.label}
                  </span>
                )}
              </li>
            </React.Fragment>
          ))}
        </ol>
      </nav>
    );
  };

  const builtInSearch =
    showSearch && !searchSlot ? (
      <form
        onSubmit={handleBuiltInSearch}
        className={`mt-8 w-full ${variant === 'compact' ? 'max-w-xl' : 'max-w-2xl'} ${isCenter ? 'mx-auto' : ''}`}
      >
        <div className="flex flex-col gap-0 overflow-hidden rounded-xl bg-white shadow-xl shadow-black/20 sm:flex-row sm:rounded-2xl sm:ring-1 sm:ring-white/10">
          <label htmlFor="page-hero-search" className="sr-only">
            Search courses
          </label>
          <input
            id="page-hero-search"
            type="search"
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-h-[3.25rem] flex-1 border-0 bg-white px-5 py-4 text-base text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-0 sm:rounded-l-2xl sm:rounded-r-none rounded-t-xl"
            autoComplete="off"
          />
          <button
            type="submit"
            className="min-h-[3.25rem] shrink-0 bg-indigo-600 px-8 py-4 font-semibold text-white transition-colors duration-200 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-900 sm:rounded-r-2xl sm:rounded-l-none rounded-b-xl flex items-center justify-center gap-2"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            Search
          </button>
        </div>
      </form>
    ) : null;

  const searchBlock =
    showSearch && searchSlot ? (
      <div
        className={`mt-8 w-full ${variant === 'compact' ? 'max-w-md' : 'max-w-2xl'} ${isCenter ? 'mx-auto' : ''}`}
      >
        {searchSlot}
      </div>
    ) : null;

  const actionsBlock = actions ? (
    <div
      className={`mt-8 flex flex-wrap gap-3 ${isCenter ? 'justify-center' : 'justify-start'} ${variant === 'compact' ? 'md:mt-0 md:justify-end' : ''}`}
    >
      {actions}
    </div>
  ) : null;

  const titleRow =
    icon && variant !== 'compact' ? (
      <div
        className={`flex gap-4 ${alignItems} ${isCenter ? 'flex-col sm:flex-row sm:justify-center' : 'flex-row'}`}
      >
        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-sm">
          {icon}
        </span>
        <div className={`min-w-0 flex-1 ${alignText}`}>
          {title && <h1 className={titleClasses}>{title}</h1>}
          {subtitle && <p className={`${subtitleClasses} ${isCenter ? 'mx-auto' : ''}`}>{subtitle}</p>}
        </div>
      </div>
    ) : (
      <>
        {title && <h1 className={titleClasses}>{title}</h1>}
        {subtitle && (
          <p className={`${subtitleClasses} ${isCenter && !icon ? 'mx-auto' : ''}`}>{subtitle}</p>
        )}
      </>
    );

  const compactLayout = variant === 'compact' && !isCenter;

  return (
    <section
      className={`relative flex w-full flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-xl ${minHClass} ${className}`}
      aria-label={ariaLabel}
      data-variant={variant}
      data-overlay={overlayVariant}
    >
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: bgImage,
          backgroundPosition,
        }}
      />
      <div className="absolute inset-0" style={{ background: layers.main }} />
      <div className="absolute inset-0" style={{ background: layers.radial }} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/25" />

      <div
        className={`relative z-10 flex w-full flex-1 flex-col justify-center px-4 sm:px-6 lg:px-10 ${innerPy}`}
      >
        {compactLayout ? (
          <div className={`mx-auto flex w-full ${contentMax} flex-col gap-6 md:flex-row md:items-center md:justify-between`}>
            <div className={`min-w-0 flex flex-col ${alignText} md:text-left md:items-start`}>
              {renderBreadcrumb()}
              {icon && (
                <span className="mb-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
                  {icon}
                </span>
              )}
              {title && <h1 className={titleClasses}>{title}</h1>}
              {subtitle && <p className={subtitleClasses}>{subtitle}</p>}
              {(builtInSearch || searchBlock) && !actions ? (
                <div className="mt-6 w-full md:max-w-md">{builtInSearch || searchBlock}</div>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col gap-4 md:items-end">
              {(builtInSearch || searchBlock) && actions ? (
                <div className="w-full md:w-auto md:min-w-[280px]">{builtInSearch || searchBlock}</div>
              ) : null}
              {actionsBlock}
            </div>
          </div>
        ) : (
          <div className={`mx-auto flex w-full ${contentMax} flex-col ${alignItems} ${alignText}`}>
            {icon && variant === 'compact' && (
              <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
                {icon}
              </span>
            )}
            {renderBreadcrumb()}
            {titleRow}
            {builtInSearch}
            {searchBlock}
            {actionsBlock}
          </div>
        )}
      </div>
    </section>
  );
}
