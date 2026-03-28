import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api.js';
import CourseThumbnail from '../components/CourseThumbnail.jsx';
import CourseThumbnailEditor from '../components/CourseThumbnailEditor.jsx';
import PageHero from '../components/PageHero.jsx';
import { DashboardLoadError } from '../components/RequestErrorAlert.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';

// -------- Helpers --------
function getInstructorId(instructor) {
  if (!instructor) return null;
  return typeof instructor === 'object' ? instructor._id : instructor;
}

function formatCurrency(value) {
  const n = Number(value) || 0;
  return `${n.toFixed(2)} MAD`;
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function InstructorQuickStats({ courses }) {
  const publishedCount = courses.filter((course) => course.isPublished !== false).length;
  const draftCount = courses.length - publishedCount;
  const pricedCount = courses.filter((course) => Number(course.price) > 0).length;
  const freeCount = courses.length - pricedCount;

  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total courses</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{courses.length}</p>
      </div>
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Published</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{publishedCount}</p>
      </div>
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Drafts</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{draftCount}</p>
      </div>
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Free / Paid</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">
          {freeCount} / {pricedCount}
        </p>
      </div>
    </section>
  );
}

function RevenueCards({ summary, loading }) {
  const paidEnrollments = summary?.paidEnrollments ?? 0;
  const grossRevenue = summary?.grossRevenue ?? 0;
  const instructorRevenue = summary?.instructorRevenue ?? 0;
  const adminRevenue = summary?.adminRevenue ?? 0;

  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Paid enrollments</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{loading ? '—' : paidEnrollments}</p>
      </div>
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Gross paid revenue</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{loading ? '—' : formatCurrency(grossRevenue)}</p>
      </div>
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Your share (90%)</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{loading ? '—' : formatCurrency(instructorRevenue)}</p>
      </div>
      <div className="stat-tile">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Admin share (10%)</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{loading ? '—' : formatCurrency(adminRevenue)}</p>
      </div>
    </section>
  );
}

function RevenueCharts({ summary, courses, loading }) {
  const splitData = [
    { name: 'Your share', value: Number(summary?.instructorRevenue) || 0 },
    { name: 'Admin share', value: Number(summary?.adminRevenue) || 0 },
  ];

  const topCoursesData = (Array.isArray(courses) ? courses : []).slice(0, 6).map((course) => ({
    name:
      course.title && course.title.length > 22
        ? `${course.title.slice(0, 22)}...`
        : course.title || 'Untitled',
    revenue: Number(course.instructorRevenue) || 0,
    enrollments: Number(course.paidEnrollments) || 0,
  }));

  if (loading) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card h-80 p-0 animate-pulse bg-slate-100/70" />
        <div className="surface-card h-80 p-0 animate-pulse bg-slate-100/70" />
      </div>
    );
  }

  if (!summary?.grossRevenue || splitData.every((slice) => slice.value <= 0)) {
    return (
      <div className="surface-muted px-6 py-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 ring-1 ring-indigo-200/80">
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M4 19h16M7 15l3-3 2 2 5-6" />
          </svg>
        </div>
        <p className="font-semibold text-slate-800">No chart data yet</p>
        <p className="mt-1 text-sm text-slate-500">Charts will appear after your first paid enrollment.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="surface-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="card-title">Revenue split</h3>
          <p className="text-xs text-slate-500">{formatCurrency(summary?.grossRevenue)} gross</p>
        </div>
        <div className="h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={splitData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96}>
                <Cell fill="#4f46e5" />
                <Cell fill="#f59e0b" />
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" aria-hidden />
              <p className="text-xs font-semibold text-slate-700">Your share</p>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatCurrency(summary?.instructorRevenue)}</p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden />
              <p className="text-xs font-semibold text-slate-700">Admin share</p>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatCurrency(summary?.adminRevenue)}</p>
          </div>
        </div>
      </div>

      <div className="surface-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="card-title">Top course earnings</h3>
          <p className="text-xs text-slate-500">Your 90% share by course</p>
        </div>
        {topCoursesData.length > 0 ? (
          <>
          <div className="h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCoursesData} margin={{ top: 8, right: 4, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  interval={0}
                  angle={-16}
                  textAnchor="end"
                  height={52}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value, key) => (key === 'revenue' ? formatCurrency(value) : value)} />
                <Bar dataKey="revenue" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-xs text-slate-500">Showing top {topCoursesData.length} course(s) by your earnings.</p>
          </>
        ) : (
          <div className="surface-muted px-6 py-8 text-center">
            <p className="font-semibold text-slate-800">No paid courses yet</p>
            <p className="mt-1 text-sm text-slate-500">Course earnings will appear here as students buy your courses.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function InstructorFocusCards() {
  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Link to="/dashboard/instructor/courses" className="surface-interactive p-4">
        <p className="card-title">Course management</p>
        <p className="card-description">Edit course info, publish state, and visibility.</p>
      </Link>
      <Link to="/dashboard/instructor/create" className="surface-interactive p-4">
        <p className="card-title">Create a new course</p>
        <p className="card-description">Start a new course with category, level, and pricing.</p>
      </Link>
      <Link to="/dashboard/instructor/courses" className="surface-interactive p-4">
        <p className="card-title">Curriculum and quizzes</p>
        <p className="card-description">Manage sections, lessons, and assessments per course.</p>
      </Link>
      <Link to="/dashboard/instructor/revenue" className="surface-interactive p-4">
        <p className="card-title">Revenue insights</p>
        <p className="card-description">Track paid enrollments and your instructor share.</p>
      </Link>
    </section>
  );
}

// -------- Loading / Error / Empty blocks --------
function LoadingBlock({ message = 'Loading…' }) {
  return (
    <div className="state-loading min-h-[120px]">
      <p>{message}</p>
    </div>
  );
}

function EmptyBlock({ title, subtitle, action }) {
  return (
    <div className="surface-muted px-8 py-10 text-center">
      <p className="font-semibold text-slate-800">{title}</p>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      {action}
    </div>
  );
}

// -------- Course cards (list view) --------
function CourseCard({ course, sectionCount, onManage, onEdit, onTogglePublish, togglingPublishId }) {
  const isPublished = course.isPublished !== false;
  const isToggling = togglingPublishId === course._id;
  const courseId = course?._id;

  const handleTogglePublish = () => {
    if (isToggling) return;
    onTogglePublish(course, !isPublished);
  };

  return (
    <div className="surface-interactive overflow-hidden">
      <div className="aspect-video bg-slate-200 relative">
        <CourseThumbnail course={course} imgClassName="h-full w-full object-cover" />
        <div className="absolute top-2 right-2 flex items-center gap-2">
          <span className={isPublished ? 'badge-published' : 'badge-draft'}>
            {isPublished ? 'Published' : 'Draft'}
          </span>
          <button
            type="button"
            onClick={handleTogglePublish}
            disabled={isToggling}
            className="btn-secondary btn-sm border-white/80 bg-black/20 text-white hover:bg-black/30 disabled:opacity-50"
            title={isPublished ? 'Unpublish' : 'Publish'}
          >
            {isToggling ? '…' : isPublished ? 'Unpublish' : 'Publish'}
          </button>
        </div>
      </div>
      <div className="p-4">
        <h4 className="font-semibold text-slate-900 line-clamp-2">{course.title || 'Untitled course'}</h4>
        <p className="mt-1 text-xs text-slate-500">
          {course.categoryId?.name ?? course.category ?? '—'}
          {course.subcategoryId?.name ? ` · ${course.subcategoryId.name}` : ''}
          {sectionCount != null ? ` · ${sectionCount} section(s)` : ''}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          {Number(course.price) > 0 ? formatCurrency(course.price) : 'Free'}
          {' · Updated '}
          {formatDateTime(course.updatedAt || course.createdAt)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => onManage(course)} className="btn-primary btn-sm">
            Manage
          </button>
          <button type="button" onClick={() => onEdit(course)} className="btn-secondary btn-sm">
            Edit
          </button>
          <Link to={`/courses/${courseId}`} className="btn-ghost btn-sm bg-slate-100 hover:bg-slate-200">
            Preview
          </Link>
        </div>
      </div>
    </div>
  );
}

// -------- Create / Edit course form --------
const LEVEL_OPTIONS = ['beginner', 'intermediate', 'advanced'];

function CourseForm({ course, onSubmit, onCancel, loading, error }) {
  const [title, setTitle] = useState(course?.title ?? '');
  const [description, setDescription] = useState(course?.description ?? '');
  const [categoryId, setCategoryId] = useState(course?.categoryId?._id ?? course?.categoryId ?? '');
  const [subcategoryId, setSubcategoryId] = useState(course?.subcategoryId?._id ?? course?.subcategoryId ?? '');
  const [thumbnail, setThumbnail] = useState(course?.thumbnail ?? '');
  const [level, setLevel] = useState(course?.level ?? 'beginner');
  const [price, setPrice] = useState(course?.price != null ? String(course.price) : '0');

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api.get('/api/categories').then((res) => {
      if (!cancelled && res.data?.categories) setCategories(res.data.categories);
    }).catch(() => { if (!cancelled) setCategories([]); }).finally(() => { if (!cancelled) setCategoriesLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const selectedCategory = categories.find((c) => c._id === categoryId || c._id === categoryId?._id);
  const subcategories = selectedCategory?.subcategories ?? [];

  useEffect(() => {
    if (!subcategories.some((s) => s._id === subcategoryId || s._id === subcategoryId?._id)) {
      setSubcategoryId('');
    }
  }, [categoryId, subcategories, subcategoryId]);

  useEffect(() => {
    setThumbnail(course?.thumbnail ?? '');
  }, [course?._id, course?.thumbnail]);

  const isEdit = Boolean(course?._id);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!categoryId || !subcategoryId) {
      return;
    }
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      categoryId,
      subcategoryId,
      thumbnail: thumbnail.trim() ? thumbnail.trim() : null,
      level: level || 'beginner',
      price: price === '' ? 0 : Number(price),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <div>
        <label htmlFor="course-title" className="form-label mb-1">
          Title
        </label>
        <input
          id="course-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="input-field"
          placeholder="Course title"
        />
      </div>
      <div>
        <label htmlFor="course-description" className="form-label mb-1">
          Description
        </label>
        <textarea
          id="course-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={4}
          className="textarea-field"
          placeholder="Course description"
        />
      </div>
      <div>
        <label htmlFor="course-category" className="form-label mb-1">
          Category
        </label>
        <select
          id="course-category"
          value={categoryId?._id ?? categoryId}
          onChange={(e) => { setCategoryId(e.target.value); setSubcategoryId(''); }}
          required
          disabled={categoriesLoading}
          className="select-field disabled:opacity-70"
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="course-subcategory" className="form-label mb-1">
          Subcategory
        </label>
        <select
          id="course-subcategory"
          value={subcategoryId?._id ?? subcategoryId}
          onChange={(e) => setSubcategoryId(e.target.value)}
          required
          disabled={!selectedCategory}
          className="select-field disabled:opacity-70"
        >
          <option value="">Select subcategory</option>
          {subcategories.map((s) => (
            <option key={s._id} value={s._id}>{s.name}</option>
          ))}
        </select>
      </div>
      <CourseThumbnailEditor
        value={thumbnail}
        onChange={setThumbnail}
        disabled={loading}
      />
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="course-level" className="form-label mb-1">
            Level
          </label>
          <select
            id="course-level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="select-field"
          >
            {LEVEL_OPTIONS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="course-price" className="form-label mb-1">
            Price
          </label>
          <input
            id="course-price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="input-field"
          />
        </div>
      </div>
      {error && (
        <p className="form-error">{error}</p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="btn-primary"
        >
          {loading ? 'Saving…' : isEdit ? 'Update course' : 'Create course'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="btn-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// -------- Manage course: sections & lessons --------
function SectionItem({ section, lessons, loadingLessons, onAddLesson, onEditLesson, onDeleteLesson, onEditSection, onDeleteSection, refetchSections }) {
  const toast = useToast();
  const [showAddLesson, setShowAddLesson] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [editingSection, setEditingSection] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [publishingId, setPublishingId] = useState(null);
  const [bulkPublishing, setBulkPublishing] = useState(false);
  const totalLessons = Array.isArray(lessons) ? lessons.length : 0;
  const publishedLessons = Array.isArray(lessons) ? lessons.filter((lesson) => lesson.isPublished === true).length : 0;
  const draftLessons = Math.max(0, totalLessons - publishedLessons);
  const publishRate = totalLessons > 0 ? Math.round((publishedLessons / totalLessons) * 100) : 0;

  const handlePublishAllDrafts = async () => {
    if (!Array.isArray(lessons) || draftLessons === 0 || bulkPublishing) return;
    const draftIds = lessons.filter((lesson) => lesson.isPublished !== true).map((lesson) => lesson._id);
    if (draftIds.length === 0) return;

    setBulkPublishing(true);
    try {
      await Promise.all(draftIds.map((lessonId) => api.put(`/api/lessons/${lessonId}`, { isPublished: true })));
      toast.success(`Published ${draftIds.length} draft lesson(s).`);
      onEditLesson?.();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Could not publish all draft lessons'));
    } finally {
      setBulkPublishing(false);
    }
  };

  return (
    <li className="rounded-lg border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
        {editingSection ? (
          <SectionEditForm
            section={section}
            onSave={async (data) => {
              await api.put(`/api/sections/${section._id}`, data);
              setEditingSection(false);
              refetchSections();
            }}
            onCancel={() => setEditingSection(false)}
          />
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <h3 className="font-medium text-slate-900">{section.title || 'Untitled section'}</h3>
              {section.description && <p className="mt-1 text-sm text-slate-600">{section.description}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{totalLessons} lesson(s)</span>
                <span>•</span>
                <span>{publishedLessons} published</span>
                {draftLessons > 0 && (
                  <>
                    <span>•</span>
                    <span>{draftLessons} draft</span>
                  </>
                )}
              </div>
              <div className="mt-2 h-1.5 w-full max-w-xs rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, publishRate))}%` }}
                />
              </div>
            </div>
            <div className="flex gap-2">
              {draftLessons > 0 && (
                <button
                  type="button"
                  onClick={handlePublishAllDrafts}
                  disabled={bulkPublishing}
                  className="btn-primary btn-sm disabled:opacity-60"
                  title="Publish all draft lessons in this section"
                >
                  {bulkPublishing ? 'Publishing…' : `Publish drafts (${draftLessons})`}
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingSection(true)}
                className="btn-secondary btn-sm"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setConfirmState({ open: true, title: 'Delete section', message: 'Delete this section and all its lessons? This cannot be undone.', onConfirm: async () => { await api.delete(`/api/sections/${section._id}`); refetchSections(); } })}
                className="btn-danger btn-sm"
              >
                Delete
              </button>
            </div>
          </>
        )}
      </div>
      <ul className="divide-y divide-slate-100">
        {loadingLessons ? (
          <li className="px-4 py-3 text-sm text-slate-500">Loading lessons…</li>
        ) : Array.isArray(lessons) && lessons.length > 0 ? (
          lessons.map((lesson) => (
            <li key={lesson._id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm group">
              {editingLessonId === lesson._id ? (
                <LessonEditForm
                  lesson={lesson}
                  onSave={async (data) => {
                    await api.put(`/api/lessons/${lesson._id}`, data);
                    setEditingLessonId(null);
                    onEditLesson?.();
                  }}
                  onCancel={() => setEditingLessonId(null)}
                />
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 text-xs font-medium">
                      {lesson.order != null ? lesson.order + 1 : '—'}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-slate-800 truncate">{lesson.title || 'Untitled lesson'}</p>
                        {lesson.isPublished === true ? (
                          <span className="badge-success shrink-0 uppercase tracking-wide">
                            Published
                          </span>
                        ) : (
                          <span className="badge-warning shrink-0 uppercase tracking-wide">
                            Draft
                          </span>
                        )}
                      </div>
                      {lesson.duration != null && lesson.duration > 0 && (
                        <p className="text-xs text-slate-500">{Math.floor(lesson.duration / 60)} min</p>
                      )}
                      {lesson.isPublished !== true && (
                        <p className="text-xs text-amber-800/90 mt-1">
                          Hidden from the public course page until published.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                    {lesson.isPublished !== true && (
                      <button
                        type="button"
                        disabled={publishingId === lesson._id}
                        onClick={async () => {
                          setPublishingId(lesson._id);
                          try {
                            await api.put(`/api/lessons/${lesson._id}`, { isPublished: true });
                            toast.success('Lesson published and visible on the course page.');
                            onEditLesson?.();
                          } catch (err) {
                            toast.error(getPermissionOrApiMessage(err, 'Could not publish lesson'));
                          } finally {
                            setPublishingId(null);
                          }
                        }}
                        className="btn-primary btn-sm disabled:opacity-60"
                      >
                        {publishingId === lesson._id ? 'Publishing…' : 'Publish'}
                      </button>
                    )}
                    <div
                      className={`flex gap-1 transition-opacity ${
                        lesson.isPublished !== true ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setEditingLessonId(lesson._id)}
                        className="btn-secondary btn-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmState({ open: true, title: 'Delete lesson', message: 'Delete this lesson? This cannot be undone.', onConfirm: async () => { await api.delete(`/api/lessons/${lesson._id}`); onDeleteLesson?.(); } })}
                        className="btn-danger btn-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </>
              )}
            </li>
          ))
        ) : (
          <li className="px-4 py-2.5 text-sm text-slate-500">No lessons yet.</li>
        )}
        {showAddLesson && (
          <li className="px-4 py-3 bg-slate-50 border-t border-slate-100">
            <LessonAddForm
              sectionId={section._id}
              order={Array.isArray(lessons) ? lessons.length : 0}
              onSuccess={() => {
                setShowAddLesson(false);
                onAddLesson?.();
              }}
              onCancel={() => setShowAddLesson(false)}
            />
          </li>
        )}
      </ul>
      <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/50">
        <button
          type="button"
          onClick={() => setShowAddLesson(true)}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          + Add lesson
        </button>
      </div>
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteLoading}
        onConfirm={async () => {
          setDeleteLoading(true);
          try {
            await confirmState.onConfirm?.();
            setConfirmState({ open: false, title: '', message: '', onConfirm: null });
          } finally {
            setDeleteLoading(false);
          }
        }}
        onCancel={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null })}
      />
    </li>
  );
}

function SectionEditForm({ section, onSave, onCancel }) {
  const [title, setTitle] = useState(section?.title ?? '');
  const [description, setDescription] = useState(section?.description ?? '');

  return (
    <div className="flex-1 flex gap-2 flex-wrap items-start">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Section title"
        className="flex-1 min-w-[120px] rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <input
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        className="flex-1 min-w-[120px] rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <button type="button" onClick={() => onSave({ title, description })} className="rounded bg-indigo-600 px-2 py-1.5 text-xs text-white hover:bg-indigo-700">
        Save
      </button>
      <button type="button" onClick={onCancel} className="rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
        Cancel
      </button>
    </div>
  );
}

function LessonAddForm({ sectionId, order, onSuccess, onCancel }) {
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('0');
  const [isPublished, setIsPublished] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/api/lessons', {
        sectionId,
        title: title.trim(),
        videoUrl: videoUrl.trim(),
        description: description.trim() || undefined,
        duration: duration === '' ? 0 : Number(duration),
        order,
        isPublished,
      });
      onSuccess?.();
    } catch (err) {
      setError(getPermissionOrApiMessage(err, 'Failed to add lesson'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Lesson title"
        required
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <input
        type="url"
        value={videoUrl}
        onChange={(e) => setVideoUrl(e.target.value)}
        placeholder="Video URL"
        required
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <input
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <input
        type="number"
        min="0"
        value={duration}
        onChange={(e) => setDuration(e.target.value)}
        placeholder="Duration (seconds)"
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
        <input
          type="checkbox"
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span className="min-w-0">
          <span className="font-medium text-slate-800">Published (visible on course page)</span>
          <span className="mt-0.5 block text-xs text-slate-600">
            Turn off to save as a draft. Draft lessons stay in your dashboard but are hidden from learners.
          </span>
        </span>
      </label>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="rounded bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-700 disabled:opacity-50">
          {loading ? 'Adding…' : 'Add lesson'}
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

function LessonEditForm({ lesson, onSave, onCancel }) {
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [videoUrl, setVideoUrl] = useState(lesson?.videoUrl ?? '');
  const [description, setDescription] = useState(lesson?.description ?? '');
  const [duration, setDuration] = useState(lesson?.duration != null ? String(lesson.duration) : '0');
  const [isPublished, setIsPublished] = useState(lesson?.isPublished !== false);

  useEffect(() => {
    setTitle(lesson?.title ?? '');
    setVideoUrl(lesson?.videoUrl ?? '');
    setDescription(lesson?.description ?? '');
    setDuration(lesson?.duration != null ? String(lesson.duration) : '0');
    setIsPublished(lesson?.isPublished !== false);
  }, [lesson]);

  return (
    <div className="flex w-full flex-col gap-3 py-1">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="min-w-[120px] flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
        />
        <input
          type="url"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          placeholder="Video URL"
          className="min-w-[180px] flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
        />
        <input
          type="number"
          min="0"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          title="Duration in seconds"
          placeholder="sec"
          className="w-24 rounded border border-slate-300 px-2 py-1.5 text-sm"
        />
      </div>
      <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm">
        <input
          type="checkbox"
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <span className="min-w-0">
          <span className="font-medium text-slate-800">Published (visible on course page)</span>
          <span className="mt-0.5 block text-xs text-slate-600">
            Uncheck to hide this lesson from the public course page without deleting it.
          </span>
        </span>
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() =>
            onSave({
              title,
              videoUrl,
              description,
              duration: duration === '' ? 0 : Number(duration),
              isPublished,
            })}
          className="rounded bg-indigo-600 px-2 py-1.5 text-xs text-white hover:bg-indigo-700"
        >
          Save
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </div>
  );
}

// -------- Quiz management (instructor) --------
function QuizManageBlock({ courseId }) {
  const toast = useToast();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateQuiz, setShowCreateQuiz] = useState(false);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchQuiz = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/quizzes/course/${courseId}`);
      setQuiz(res.data.quiz);
      setQuestions(res.data.questions || []);
    } catch (err) {
      if (err.response?.status === 404) {
        setQuiz(null);
        setQuestions([]);
      } else {
        setError(getPermissionOrApiMessage(err, 'Failed to load quiz'));
      }
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchQuiz();
  }, [fetchQuiz]);

  const handleCreateQuiz = async (data) => {
    try {
      await api.post(`/api/quizzes/course/${courseId}`, data);
      setShowCreateQuiz(false);
      fetchQuiz();
    } catch (err) {
      setError(getPermissionOrApiMessage(err, 'Failed to create quiz'));
    }
  };

  const handleUpdateQuiz = async (data) => {
    if (!quiz?._id) return;
    try {
      await api.put(`/api/quizzes/${quiz._id}`, data);
      setEditingQuiz(false);
      fetchQuiz();
    } catch (err) {
      setError(getPermissionOrApiMessage(err, 'Failed to update quiz'));
    }
  };

  const handleDeleteQuiz = () => {
    if (!quiz?._id) return;
    setConfirmState({
      open: true,
      title: 'Delete quiz',
      message: 'Delete this quiz and all its questions? This cannot be undone.',
      onConfirm: async () => {
        await api.delete(`/api/quizzes/${quiz._id}`);
        setQuiz(null);
        setQuestions([]);
      },
    });
  };

  const handleAddQuestion = async (data) => {
    if (!quiz?._id) return;
    try {
      await api.post(`/api/quizzes/${quiz._id}/questions`, data);
      setShowAddQuestion(false);
      fetchQuiz();
    } catch (err) {
      setError(getPermissionOrApiMessage(err, 'Failed to add question'));
    }
  };

  const handleUpdateQuestion = async (questionId, data) => {
    if (!quiz?._id) return;
    try {
      await api.put(`/api/quizzes/${quiz._id}/questions/${questionId}`, data);
      setEditingQuestionId(null);
      fetchQuiz();
    } catch (err) {
      setError(getPermissionOrApiMessage(err, 'Failed to update question'));
    }
  };

  const handleDeleteQuestion = (questionId) => {
    if (!quiz?._id) return;
    setConfirmState({
      open: true,
      title: 'Delete question',
      message: 'Delete this question? This cannot be undone.',
      onConfirm: async () => {
        await api.delete(`/api/quizzes/${quiz._id}/questions/${questionId}`);
        setEditingQuestionId(null);
        fetchQuiz();
      },
    });
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
        <h3 className="text-base font-semibold text-slate-800 mb-2">Quiz</h3>
        <p className="text-sm text-slate-500">Loading quiz…</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-800">Quiz</h3>
        {!quiz && !showCreateQuiz && (
          <button
            type="button"
            onClick={() => setShowCreateQuiz(true)}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700"
          >
            Create quiz
          </button>
        )}
      </div>
      <div className="p-4 space-y-4">
        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}
        {showCreateQuiz && !quiz && (
          <QuizCreateForm
            onSave={handleCreateQuiz}
            onCancel={() => setShowCreateQuiz(false)}
          />
        )}
        {quiz && (
          <>
            {editingQuiz ? (
              <QuizEditForm
                quiz={quiz}
                onSave={handleUpdateQuiz}
                onCancel={() => setEditingQuiz(false)}
              />
            ) : (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="font-medium text-slate-900">{quiz.title}</p>
                  <p className="text-xs text-slate-500">
                    Passing: {quiz.passingScore}% · {questions.length} question(s)
                    {quiz.isPublished ? ' · Published' : ' · Draft'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingQuiz(true)}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit quiz
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteQuiz}
                    className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    Delete quiz
                  </button>
                </div>
              </div>
            )}
            <div className="border-t border-slate-100 pt-4">
              <h4 className="text-sm font-medium text-slate-700 mb-2">Questions</h4>
              {questions.length === 0 && !showAddQuestion && (
                <p className="text-sm text-slate-500 mb-2">No questions yet.</p>
              )}
              <ul className="space-y-2">
                {questions.map((q) => (
                  <li key={q._id} className="rounded-lg border border-slate-100 bg-slate-50/50 p-3">
                    {editingQuestionId === q._id ? (
                      <QuestionEditForm
                        question={q}
                        onSave={(data) => handleUpdateQuestion(q._id, data)}
                        onCancel={() => setEditingQuestionId(null)}
                      />
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-800">{q.text}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            Options: {q.options?.join(', ')} · Correct: index {q.correctAnswer}
                          </p>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingQuestionId(q._id)}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q._id)}
                            className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700 hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {!showAddQuestion ? (
                <button
                  type="button"
                  onClick={() => setShowAddQuestion(true)}
                  className="mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  + Add question
                </button>
              ) : (
                <QuestionAddForm
                  onSave={handleAddQuestion}
                  onCancel={() => setShowAddQuestion(false)}
                />
              )}
            </div>
          </>
        )}
      </div>
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Delete"
        variant="danger"
        loading={confirmLoading}
        onConfirm={async () => {
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm?.();
            setConfirmState({ open: false, title: '', message: '', onConfirm: null });
          } finally {
            setConfirmLoading(false);
          }
        }}
        onCancel={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null })}
      />
    </div>
  );
}

function QuizCreateForm({ onSave, onCancel }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passingScore, setPassingScore] = useState('70');
  const [timeLimit, setTimeLimit] = useState('');
  const [isPublished, setIsPublished] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      passingScore: passingScore === '' ? 70 : Number(passingScore),
      timeLimit: timeLimit === '' ? undefined : Number(timeLimit),
      isPublished,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Quiz title"
        required
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
      />
      <input
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
      />
      <div className="flex gap-4 flex-wrap">
        <div>
          <label className="block text-xs text-slate-600 mb-0.5">Passing score %</label>
          <input
            type="number"
            min="0"
            max="100"
            value={passingScore}
            onChange={(e) => setPassingScore(e.target.value)}
            className="w-20 rounded border border-slate-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-600 mb-0.5">Time limit (min, optional)</label>
          <input
            type="number"
            min="0"
            value={timeLimit}
            onChange={(e) => setTimeLimit(e.target.value)}
            placeholder="—"
            className="w-20 rounded border border-slate-300 px-2 py-1.5 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Published
        </label>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-indigo-700">
          Create quiz
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

function QuizEditForm({ quiz, onSave, onCancel }) {
  const [title, setTitle] = useState(quiz?.title ?? '');
  const [description, setDescription] = useState(quiz?.description ?? '');
  const [passingScore, setPassingScore] = useState(quiz?.passingScore != null ? String(quiz.passingScore) : '70');
  const [timeLimit, setTimeLimit] = useState(quiz?.timeLimit != null ? String(quiz.timeLimit) : '');
  const [isPublished, setIsPublished] = useState(quiz?.isPublished ?? false);

  return (
    <div className="space-y-3">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Quiz title"
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <input
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description"
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <div className="flex gap-2 flex-wrap items-center">
        <input
          type="number"
          min="0"
          max="100"
          value={passingScore}
          onChange={(e) => setPassingScore(e.target.value)}
          className="w-16 rounded border border-slate-300 px-2 py-1.5 text-sm"
        />
        <input
          type="number"
          min="0"
          value={timeLimit}
          onChange={(e) => setTimeLimit(e.target.value)}
          placeholder="Time limit (min)"
          className="w-24 rounded border border-slate-300 px-2 py-1.5 text-sm"
        />
        <label className="flex items-center gap-1 text-sm">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Published
        </label>
        <button
          type="button"
          onClick={() => onSave({ title, description, passingScore: Number(passingScore), timeLimit: timeLimit === '' ? undefined : Number(timeLimit), isPublished })}
          className="rounded bg-indigo-600 px-2 py-1.5 text-xs text-white hover:bg-indigo-700"
        >
          Save
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </div>
  );
}

function QuestionAddForm({ onSave, onCancel }) {
  const [text, setText] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [correctAnswer, setCorrectAnswer] = useState(0);

  const addOption = () => setOptions((prev) => [...prev, '']);
  const setOption = (idx, val) => setOptions((prev) => {
    const next = [...prev];
    next[idx] = val;
    return next;
  });
  const removeOption = (idx) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
    if (correctAnswer >= options.length - 1) setCorrectAnswer(Math.max(0, correctAnswer - 1));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (opts.length < 2) return;
    onSave({ text: text.trim(), options: opts, correctAnswer, order: 0 });
  };

  return (
    <form onSubmit={handleSubmit} className="mt-3 rounded-lg border border-slate-200 bg-white p-3 space-y-2">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Question text"
        required
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      <div className="text-xs font-medium text-slate-600">Options (correct = index)</div>
      {options.map((opt, idx) => (
        <div key={idx} className="flex gap-2">
          <label className="flex items-center gap-1 shrink-0">
            <input
              type="radio"
              name="correct"
              checked={correctAnswer === idx}
              onChange={() => setCorrectAnswer(idx)}
              className="text-indigo-600"
            />
            <span className="text-xs">{idx}</span>
          </label>
          <input
            type="text"
            value={opt}
            onChange={(e) => setOption(idx, e.target.value)}
            placeholder={`Option ${idx + 1}`}
            className="flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
          />
          <button type="button" onClick={() => removeOption(idx)} className="rounded border border-red-200 px-1.5 text-xs text-red-700 hover:bg-red-50">
            ×
          </button>
        </div>
      ))}
      <button type="button" onClick={addOption} className="text-xs text-indigo-600 hover:text-indigo-700">+ Add option</button>
      <div className="flex gap-2 pt-1">
        <button type="submit" className="rounded bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-700">
          Add question
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

function QuestionEditForm({ question, onSave, onCancel }) {
  const [text, setText] = useState(question?.text ?? '');
  const [options, setOptions] = useState(question?.options?.length ? [...question.options] : ['', '']);
  const [correctAnswer, setCorrectAnswer] = useState(question?.correctAnswer ?? 0);

  const addOption = () => setOptions((prev) => [...prev, '']);
  const setOption = (idx, val) => setOptions((prev) => {
    const next = [...prev];
    next[idx] = val;
    return next;
  });
  const removeOption = (idx) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
    if (correctAnswer >= options.length - 1) setCorrectAnswer(Math.max(0, correctAnswer - 1));
  };

  return (
    <div className="space-y-2">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Question text"
        className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
      />
      {options.map((opt, idx) => (
        <div key={idx} className="flex gap-2">
          <label className="flex items-center gap-1 shrink-0">
            <input
              type="radio"
              name={`correct-${question._id}`}
              checked={correctAnswer === idx}
              onChange={() => setCorrectAnswer(idx)}
              className="text-indigo-600"
            />
            <span className="text-xs">{idx}</span>
          </label>
          <input
            type="text"
            value={opt}
            onChange={(e) => setOption(idx, e.target.value)}
            className="flex-1 rounded border border-slate-300 px-2 py-1.5 text-sm"
          />
          <button type="button" onClick={() => removeOption(idx)} className="rounded border border-red-200 px-1.5 text-xs text-red-700">×</button>
        </div>
      ))}
      <button type="button" onClick={addOption} className="text-xs text-indigo-600">+ Add option</button>
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSave({ text, options: options.filter(Boolean), correctAnswer })}
          className="rounded bg-indigo-600 px-2 py-1.5 text-xs text-white hover:bg-indigo-700"
        >
          Save
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-slate-300 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </div>
  );
}

function SectionAddForm({ courseId, order, onSuccess, onCancel }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/api/sections', {
        courseId,
        title: title.trim(),
        description: description.trim() || undefined,
        order,
      });
      onSuccess?.();
    } catch (err) {
      setError(getPermissionOrApiMessage(err, 'Failed to add section'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-slate-200 bg-slate-50/80 p-4 space-y-3">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Section title"
        required
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
      />
      <input
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white transition-colors duration-200 hover:bg-indigo-700 disabled:opacity-50">
          {loading ? 'Adding…' : 'Add section'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

function ManageCourseView({ course, onBack, refetchCourses }) {
  const toast = useToast();
  const [sections, setSections] = useState([]);
  const [lessonsBySection, setLessonsBySection] = useState({});
  const [loadingSections, setLoadingSections] = useState(true);
  const [errorSections, setErrorSections] = useState(null);
  const [showAddSection, setShowAddSection] = useState(false);
  const [loadingLessons, setLoadingLessons] = useState({});
  const [bulkPublishingAll, setBulkPublishingAll] = useState(false);

  const courseId = course?._id;

  const fetchSections = useCallback(async () => {
    if (!courseId) return;
    setLoadingSections(true);
    setErrorSections(null);
    try {
      const res = await api.get(`/api/sections/course/${courseId}`);
      const list = res.data?.sections ?? [];
      setSections(list);
      setLessonsBySection({});
      list.forEach((sec) => {
        api.get(`/api/lessons/section/${sec._id}`).then((r) => {
          setLessonsBySection((prev) => ({ ...prev, [sec._id]: r.data?.lessons ?? [] }));
        }).catch(() => {
          setLessonsBySection((prev) => ({ ...prev, [sec._id]: [] }));
        });
      });
    } catch (err) {
      setErrorSections(normalizeLoadError(err, 'Failed to load sections'));
      setSections([]);
    } finally {
      setLoadingSections(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

  const refreshLessonList = useCallback((sectionId) => {
    if (!sectionId) return;
    setLoadingLessons((prev) => ({ ...prev, [sectionId]: true }));
    api.get(`/api/lessons/section/${sectionId}`).then((r) => {
      setLessonsBySection((prev) => ({ ...prev, [sectionId]: r.data?.lessons ?? [] }));
    }).catch(() => {
      setLessonsBySection((prev) => ({ ...prev, [sectionId]: [] }));
    }).finally(() => {
      setLoadingLessons((prev) => ({ ...prev, [sectionId]: false }));
    });
  }, []);

  const progressStats = useMemo(() => {
    const sectionCount = sections.length;
    const lessonEntries = Object.values(lessonsBySection).filter((value) => Array.isArray(value));
    const totalLessons = lessonEntries.reduce((sum, lessons) => sum + lessons.length, 0);
    const publishedLessons = lessonEntries.reduce(
      (sum, lessons) => sum + lessons.filter((lesson) => lesson.isPublished === true).length,
      0
    );
    const draftLessons = Math.max(0, totalLessons - publishedLessons);
    const publishRate = totalLessons > 0 ? Math.round((publishedLessons / totalLessons) * 100) : 0;

    return {
      sectionCount,
      totalLessons,
      publishedLessons,
      draftLessons,
      publishRate,
    };
  }, [sections, lessonsBySection]);

  const handlePublishAllDraftLessons = async () => {
    if (bulkPublishingAll || progressStats.draftLessons === 0) return;
    const draftLessonIds = Object.values(lessonsBySection)
      .flatMap((lessons) => (Array.isArray(lessons) ? lessons : []))
      .filter((lesson) => lesson?.isPublished !== true && lesson?._id)
      .map((lesson) => lesson._id);

    if (draftLessonIds.length === 0) return;

    setBulkPublishingAll(true);
    try {
      await Promise.all(draftLessonIds.map((lessonId) => api.put(`/api/lessons/${lessonId}`, { isPublished: true })));
      toast.success(`Published ${draftLessonIds.length} draft lesson(s) across this course.`);
      await fetchSections();
      refetchCourses?.();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Could not publish all draft lessons'));
    } finally {
      setBulkPublishingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          ← Back to courses
        </button>
        <h2 className="text-lg font-semibold text-slate-900">{course?.title || 'Manage course'}</h2>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Course progress</h3>
          {progressStats.draftLessons > 0 && (
            <button
              type="button"
              onClick={handlePublishAllDraftLessons}
              disabled={bulkPublishingAll}
              className="btn-primary btn-sm disabled:opacity-60"
              title="Publish all draft lessons in this course"
            >
              {bulkPublishingAll ? 'Publishing…' : `Publish all drafts (${progressStats.draftLessons})`}
            </button>
          )}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-muted p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Sections</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{progressStats.sectionCount}</p>
          </div>
          <div className="surface-muted p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Lessons</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{progressStats.totalLessons}</p>
          </div>
          <div className="surface-muted p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Published lessons</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{progressStats.publishedLessons}</p>
          </div>
          <div className="surface-muted p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Draft lessons</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">{progressStats.draftLessons}</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
            <span>Publishing completion</span>
            <span>{progressStats.publishRate}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${Math.min(100, Math.max(0, progressStats.publishRate))}%` }}
            />
          </div>
        </div>
      </section>

      {loadingSections ? (
        <LoadingBlock message="Loading sections…" />
      ) : errorSections ? (
        <ErrorBlock message={errorSections} onRetry={fetchSections} />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-800">Sections & lessons</h3>
            {!showAddSection && (
              <button
                type="button"
                onClick={() => setShowAddSection(true)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700"
              >
                Add section
              </button>
            )}
          </div>

          {showAddSection && (
            <SectionAddForm
              courseId={courseId}
              order={sections.length}
              onSuccess={() => { setShowAddSection(false); fetchSections(); refetchCourses?.(); }}
              onCancel={() => setShowAddSection(false)}
            />
          )}

          {sections.length === 0 && !showAddSection ? (
            <EmptyBlock
              title="No sections yet"
              subtitle="Add a section to start building your curriculum."
              action={
                <button
                  type="button"
                  onClick={() => setShowAddSection(true)}
                  className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700"
                >
                  Add first section
                </button>
              }
            />
          ) : (
            <ul className="space-y-4">
              {sections.map((section) => (
                <SectionItem
                  key={section._id}
                  section={section}
                  lessons={lessonsBySection[section._id]}
                  loadingLessons={loadingLessons[section._id]}
                  refetchSections={fetchSections}
                  onAddLesson={() => refreshLessonList(section._id)}
                  onEditLesson={() => refreshLessonList(section._id)}
                  onDeleteLesson={() => refreshLessonList(section._id)}
                />
              ))}
            </ul>
          )}

          <QuizManageBlock courseId={courseId} />
        </>
      )}
    </div>
  );
}

// -------- Main dashboard --------
export default function InstructorDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [view, setView] = useState('list'); // 'list' | 'create' | 'edit' | 'manage'
  const [courses, setCourses] = useState([]);
  const [sectionCounts, setSectionCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);
  const [togglingPublishId, setTogglingPublishId] = useState(null);
  const [revenueSummary, setRevenueSummary] = useState(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueError, setRevenueError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  const userId = user?.id ?? user?._id;
  const path = location.pathname;
  const routeSection = path.endsWith('/create')
    ? 'create'
    : path.endsWith('/courses')
      ? 'courses'
      : path.endsWith('/revenue')
        ? 'revenue'
        : 'overview';

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/courses/instructor');
      const list = res.data?.courses ?? [];
      setCourses(list);
      const counts = {};
      await Promise.all(
        list.map(async (c) => {
          try {
            const r = await api.get(`/api/sections/course/${c._id}`);
            const secs = r.data?.sections ?? [];
            counts[c._id] = secs.length;
          } catch {
            counts[c._id] = 0;
          }
        })
      );
      setSectionCounts(counts);
    } catch (err) {
      setError(normalizeLoadError(err, 'Failed to load courses'));
      setCourses([]);
      setSectionCounts({});
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRevenueSummary = useCallback(async () => {
    setRevenueError(null);
    setRevenueLoading(true);
    try {
      const res = await api.get('/api/users/revenue-summary');
      setRevenueSummary(res.data || null);
    } catch (err) {
      setRevenueError(normalizeLoadError(err, 'Failed to load revenue summary'));
      setRevenueSummary(null);
    } finally {
      setRevenueLoading(false);
    }
  }, []);

  useEffect(() => {
    if (routeSection === 'overview' || routeSection === 'courses' || routeSection === 'create' || view === 'manage' || view === 'edit') {
      fetchCourses();
    }
  }, [routeSection, view, fetchCourses]);

  useEffect(() => {
    if (routeSection === 'create') {
      setView('create');
      setSelectedCourse(null);
      return;
    }
    if (routeSection === 'courses') {
      if (view === 'create') setView('list');
      return;
    }
    if (routeSection === 'overview' || routeSection === 'revenue') {
      if (view !== 'list') setView('list');
      if (selectedCourse) setSelectedCourse(null);
    }
  }, [routeSection, view, selectedCourse]);

  useEffect(() => {
    fetchRevenueSummary();
  }, [fetchRevenueSummary]);

  const instructorCourses = useMemo(
    () => courses.filter((c) => getInstructorId(c.instructor) === userId),
    [courses, userId]
  );

  const filteredCourses = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const list = instructorCourses.filter((course) => {
      const statusOk = statusFilter === 'all'
        || (statusFilter === 'published' && course.isPublished !== false)
        || (statusFilter === 'draft' && course.isPublished === false);
      if (!statusOk) return false;

      if (!normalizedSearch) return true;
      const title = (course.title || '').toLowerCase();
      const category = (course.categoryId?.name || course.category || '').toLowerCase();
      const subcategory = (course.subcategoryId?.name || '').toLowerCase();
      return title.includes(normalizedSearch)
        || category.includes(normalizedSearch)
        || subcategory.includes(normalizedSearch);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '');
      }
      if (sortBy === 'price-high') {
        return (Number(b.price) || 0) - (Number(a.price) || 0);
      }
      if (sortBy === 'price-low') {
        return (Number(a.price) || 0) - (Number(b.price) || 0);
      }

      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    });
  }, [instructorCourses, searchTerm, statusFilter, sortBy]);

  const handleCreateCourse = async (data) => {
    setCreateError(null);
    setCreateLoading(true);
    try {
      await api.post('/api/courses', data);
      setView('list');
      navigate('/dashboard/instructor/courses');
      fetchCourses();
    } catch (err) {
      setCreateError(err.response?.data?.error || err.message || 'Failed to create course');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleUpdateCourse = async (data) => {
    if (!selectedCourse?._id) return;
    setEditError(null);
    setEditLoading(true);
    try {
      await api.put(`/api/courses/${selectedCourse._id}`, data);
      setView('list');
      setSelectedCourse(null);
      navigate('/dashboard/instructor/courses');
      fetchCourses();
    } catch (err) {
      setEditError(getPermissionOrApiMessage(err, 'Failed to update course'));
    } finally {
      setEditLoading(false);
    }
  };

  const handleTogglePublish = async (course, nextPublished) => {
    if (!course?._id) return;
    setTogglingPublishId(course._id);
    try {
      await api.put(`/api/courses/${course._id}`, { isPublished: nextPublished });
      toast.success(nextPublished ? 'Course published.' : 'Course unpublished.');
      fetchCourses();
    } catch (err) {
      toast.error(getPermissionOrApiMessage(err, 'Failed to update.'));
    } finally {
      setTogglingPublishId(null);
    }
  };

  const isOverview = routeSection === 'overview';
  const isRevenue = routeSection === 'revenue';
  const showCourseWorkspace = routeSection === 'courses' || routeSection === 'create' || view === 'manage' || view === 'edit';

  return (
    <div className="page-section space-y-6">
      <PageHero
        variant="compact"
        overlayVariant="indigo"
        align="left"
        className="rounded-3xl shadow-none"
        title={isRevenue ? 'Instructor revenue' : isOverview ? 'Instructor workspace' : 'Instructor course workspace'}
        subtitle={
          isRevenue
            ? 'Track revenue split from paid enrollments.'
            : isOverview
              ? 'Use focused pages for each instructor feature.'
              : 'Manage your courses, sections, lessons, and quizzes.'
        }
      />

      {isOverview && (
        <section className="space-y-5">
          <InstructorFocusCards />
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-sm font-medium text-slate-700">Instructor-only workspace</p>
            <p className="mt-1 text-sm text-slate-600">
              This page only shows features available to instructor accounts. Use the cards above to open each feature.
            </p>
          </div>
        </section>
      )}

      {isRevenue && (
        <section className="section-block space-y-4">
          <div>
            <h3 className="section-heading mb-1">Revenue analytics</h3>
            <p className="text-sm text-slate-500">A clear view of split and top earning courses for your demo.</p>
          </div>
          <RevenueCards summary={revenueSummary?.summary} loading={revenueLoading} />
          <RevenueCharts
            summary={revenueSummary?.summary}
            courses={revenueSummary?.courses}
            loading={revenueLoading}
          />
          {revenueError && <DashboardLoadError error={revenueError} onRetry={fetchRevenueSummary} />}
          <div className="flex gap-2">
            <Link to="/dashboard/instructor/courses" className="btn-secondary">
              Go to course management
            </Link>
            <Link to="/dashboard/instructor/create" className="btn-primary">
              Create a new course
            </Link>
          </div>
        </section>
      )}

      {showCourseWorkspace && view === 'manage' && selectedCourse && (
        <ManageCourseView
          course={selectedCourse}
          onBack={() => {
            setView('list');
            setSelectedCourse(null);
            navigate('/dashboard/instructor/courses');
          }}
          refetchCourses={fetchCourses}
        />
      )}

      {showCourseWorkspace && view === 'create' && (
        <section className="surface-panel sm:p-6">
          <h3 className="section-heading mb-4">Create course</h3>
          <CourseForm
            onSubmit={handleCreateCourse}
            onCancel={() => {
              setView('list');
              navigate('/dashboard/instructor/courses');
            }}
            loading={createLoading}
            error={createError}
          />
        </section>
      )}

      {showCourseWorkspace && view === 'edit' && selectedCourse && (
        <section className="surface-panel sm:p-6">
          <h3 className="section-heading mb-4">Edit course</h3>
          <CourseForm
            course={selectedCourse}
            onSubmit={handleUpdateCourse}
            onCancel={() => {
              setView('list');
              setSelectedCourse(null);
              navigate('/dashboard/instructor/courses');
            }}
            loading={editLoading}
            error={editError}
          />
        </section>
      )}

      {showCourseWorkspace && view === 'list' && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h3 className="section-heading">My courses</h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setView('create');
                  navigate('/dashboard/instructor/create');
                }}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 inline-flex items-center gap-2"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                Create course
              </button>
            </div>
          </div>

          {!loading && !error && instructorCourses.length > 0 && (
            <>
              <InstructorQuickStats courses={instructorCourses} />
              <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="grid gap-3 md:grid-cols-3">
                  <label className="text-sm">
                    <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Search</span>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search title or category"
                      className="input-field"
                    />
                  </label>
                  <label className="text-sm">
                    <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Status</span>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="select-field"
                    >
                      <option value="all">All</option>
                      <option value="published">Published</option>
                      <option value="draft">Drafts</option>
                    </select>
                  </label>
                  <label className="text-sm">
                    <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Sort by</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="select-field"
                    >
                      <option value="recent">Recently updated</option>
                      <option value="title">Title (A-Z)</option>
                      <option value="price-high">Price (high to low)</option>
                      <option value="price-low">Price (low to high)</option>
                    </select>
                  </label>
                </div>
              </div>
            </>
          )}

          {loading ? (
            <LoadingBlock message="Loading your courses…" />
          ) : error ? (
            <DashboardLoadError error={error} onRetry={fetchCourses} />
          ) : instructorCourses.length === 0 ? (
            <EmptyBlock
              title="No courses yet"
              subtitle="Create your first course to get started."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setView('create');
                    navigate('/dashboard/instructor/create');
                  }}
                  className="mt-4 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700"
                >
                  Create course
                </button>
              }
            />
          ) : filteredCourses.length === 0 ? (
            <EmptyBlock
              title="No matching courses"
              subtitle="Try changing your search or filters."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course._id}
                  course={course}
                  sectionCount={sectionCounts[course._id]}
                  onManage={() => {
                    setSelectedCourse(course);
                    setView('manage');
                    navigate('/dashboard/instructor/courses');
                  }}
                  onEdit={() => {
                    setSelectedCourse(course);
                    setView('edit');
                    navigate('/dashboard/instructor/courses');
                  }}
                  onTogglePublish={handleTogglePublish}
                  togglingPublishId={togglingPublishId}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
