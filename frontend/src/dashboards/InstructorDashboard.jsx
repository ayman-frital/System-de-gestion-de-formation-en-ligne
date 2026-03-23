import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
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

  const handleTogglePublish = () => {
    if (isToggling) return;
    onTogglePublish(course, !isPublished);
  };

  return (
    <div className="surface-interactive overflow-hidden">
      <div className="aspect-video bg-slate-200 relative">
        <CourseThumbnail course={course} imgClassName="h-full w-full object-cover" />
        <div className="absolute top-2 right-2 flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${isPublished ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'}`}>
            {isPublished ? 'Published' : 'Draft'}
          </span>
          <button
            type="button"
            onClick={handleTogglePublish}
            disabled={isToggling}
            className="rounded-lg border border-white/80 bg-black/20 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm hover:bg-black/30 disabled:opacity-50"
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
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => onManage(course)} className="btn-primary btn-sm">
            Manage
          </button>
          <button type="button" onClick={() => onEdit(course)} className="btn-secondary btn-sm">
            Edit
          </button>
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
        <label htmlFor="course-title" className="block text-xs font-medium text-slate-700 mb-1">
          Title
        </label>
        <input
          id="course-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          placeholder="Course title"
        />
      </div>
      <div>
        <label htmlFor="course-description" className="block text-xs font-medium text-slate-700 mb-1">
          Description
        </label>
        <textarea
          id="course-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={4}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          placeholder="Course description"
        />
      </div>
      <div>
        <label htmlFor="course-category" className="block text-xs font-medium text-slate-700 mb-1">
          Category
        </label>
        <select
          id="course-category"
          value={categoryId?._id ?? categoryId}
          onChange={(e) => { setCategoryId(e.target.value); setSubcategoryId(''); }}
          required
          disabled={categoriesLoading}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-70"
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="course-subcategory" className="block text-xs font-medium text-slate-700 mb-1">
          Subcategory
        </label>
        <select
          id="course-subcategory"
          value={subcategoryId?._id ?? subcategoryId}
          onChange={(e) => setSubcategoryId(e.target.value)}
          required
          disabled={!selectedCategory}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-70"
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
          <label htmlFor="course-level" className="block text-xs font-medium text-slate-700 mb-1">
            Level
          </label>
          <select
            id="course-level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {LEVEL_OPTIONS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="course-price" className="block text-xs font-medium text-slate-700 mb-1">
            Price
          </label>
          <input
            id="course-price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Saving…' : isEdit ? 'Update course' : 'Create course'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
            <div>
              <h3 className="font-medium text-slate-900">{section.title || 'Untitled section'}</h3>
              {section.description && <p className="mt-1 text-sm text-slate-600">{section.description}</p>}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingSection(true)}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setConfirmState({ open: true, title: 'Delete section', message: 'Delete this section and all its lessons? This cannot be undone.', onConfirm: async () => { await api.delete(`/api/sections/${section._id}`); refetchSections(); } })}
                className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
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
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 ring-1 ring-emerald-200/80">
                            Published
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 ring-1 ring-amber-300/80">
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
                        className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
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
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmState({ open: true, title: 'Delete lesson', message: 'Delete this lesson? This cannot be undone.', onConfirm: async () => { await api.delete(`/api/lessons/${lesson._id}`); onDeleteLesson?.(); } })}
                        className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700 hover:bg-red-100"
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
  const [sections, setSections] = useState([]);
  const [lessonsBySection, setLessonsBySection] = useState({});
  const [loadingSections, setLoadingSections] = useState(true);
  const [errorSections, setErrorSections] = useState(null);
  const [showAddSection, setShowAddSection] = useState(false);
  const [loadingLessons, setLoadingLessons] = useState({});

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

  const userId = user?.id ?? user?._id;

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

  useEffect(() => {
    if (view === 'list') fetchCourses();
  }, [view, fetchCourses]);

  const instructorCourses = courses.filter((c) => getInstructorId(c.instructor) === userId);

  const handleCreateCourse = async (data) => {
    setCreateError(null);
    setCreateLoading(true);
    try {
      await api.post('/api/courses', data);
      setView('list');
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

  return (
    <div className="space-y-8">
      <PageHero
        variant="large"
        overlayVariant="indigo"
        className="rounded-none shadow-none"
        title="Instructor dashboard"
        subtitle="Manage your courses, sections, and lessons."
      />

      {view === 'manage' && selectedCourse && (
        <ManageCourseView
          course={selectedCourse}
          onBack={() => { setView('list'); setSelectedCourse(null); }}
          refetchCourses={fetchCourses}
        />
      )}

      {view === 'create' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md">
          <h3 className="text-base font-semibold text-slate-800 mb-4">Create course</h3>
          <CourseForm
            onSubmit={handleCreateCourse}
            onCancel={() => setView('list')}
            loading={createLoading}
            error={createError}
          />
        </section>
      )}

      {view === 'edit' && selectedCourse && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md">
          <h3 className="text-base font-semibold text-slate-800 mb-4">Edit course</h3>
          <CourseForm
            course={selectedCourse}
            onSubmit={handleUpdateCourse}
            onCancel={() => { setView('list'); setSelectedCourse(null); }}
            loading={editLoading}
            error={editError}
          />
        </section>
      )}

      {view === 'list' && (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h3 className="text-base font-semibold text-slate-800">My courses</h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setView('create')}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 inline-flex items-center gap-2"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                Create course
              </button>
            </div>
          </div>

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
                  onClick={() => setView('create')}
                  className="mt-4 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700"
                >
                  Create course
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {instructorCourses.map((course) => (
                <CourseCard
                  key={course._id}
                  course={course}
                  sectionCount={sectionCounts[course._id]}
                  onManage={() => { setSelectedCourse(course); setView('manage'); }}
                  onEdit={() => { setSelectedCourse(course); setView('edit'); }}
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
