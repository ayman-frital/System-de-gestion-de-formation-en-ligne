import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api.js';

const WATCHED_THROTTLE_MS = 15000; // send watched at most every 15s
const WATCHED_POLL_MS = 5000;      // check video time every 5s

function CheckIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function ChevronLeftIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function ChevronRightIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );
}

function getFirstLesson(sections) {
  if (!sections?.length) return null;
  for (const section of sections) {
    if (section.lessons?.length) return section.lessons[0];
  }
  return null;
}

function getAllLessons(sections) {
  if (!sections?.length) return [];
  return sections.flatMap((s) => s.lessons || []);
}

/** Send watched duration to API (watchedDuration in minutes). Swallows errors. */
async function sendWatchedDuration(lessonId, watchedDurationMinutes) {
  if (!lessonId || watchedDurationMinutes == null || watchedDurationMinutes < 0) return;
  try {
    await api.put(`/api/learning/lessons/${lessonId}/watched`, {
      watchedDuration: Math.max(0, watchedDurationMinutes),
    });
  } catch (err) {
    console.error('Watched progress update failed:', err?.response?.data || err?.message);
  }
}

export default function LearningCourse() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [completingId, setCompletingId] = useState(null);
  const [completeError, setCompleteError] = useState(null);

  const videoRef = useRef(null);
  const lastWatchedSentRef = useRef({ lessonId: null, minutes: 0, time: 0 });
  const pendingFlushRef = useRef({ lessonId: null, minutes: 0 });
  const selectedLessonRef = useRef(selectedLesson);
  selectedLessonRef.current = selectedLesson;

  const orderedLessons = useMemo(
    () => getAllLessons(data?.sections ?? []),
    [data?.sections]
  );
  const currentIndex = useMemo(
    () => orderedLessons.findIndex((l) => l._id === selectedLesson?._id),
    [orderedLessons, selectedLesson?._id]
  );
  const previousLesson = currentIndex > 0 ? orderedLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && currentIndex < orderedLessons.length - 1
    ? orderedLessons[currentIndex + 1]
    : null;

  const fetchLessons = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/learning/courses/${courseId}/lessons`);
      setData(res.data);
      setSelectedLesson((prev) => {
        const first = getFirstLesson(res.data.sections);
        if (!first) return null;
        const all = getAllLessons(res.data.sections);
        const stillExists = prev && all.some((l) => l._id === prev._id);
        return stillExists ? all.find((l) => l._id === prev._id) ?? first : first;
      });
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to load lessons');
      setData(null);
      setSelectedLesson(null);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchLessons();
  }, [fetchLessons]);

  // Flush watched time when changing lesson or leaving page
  const flushCurrentWatched = useCallback(() => {
    const lesson = selectedLessonRef.current;
    const video = videoRef.current;
    if (!lesson?._id || !lesson.videoUrl) return;
    const minutes = video ? video.currentTime / 60 : pendingFlushRef.current?.lessonId === lesson._id ? pendingFlushRef.current.minutes : 0;
    if (minutes <= 0) return;
    pendingFlushRef.current = { lessonId: lesson._id, minutes };
    sendWatchedDuration(lesson._id, minutes);
  }, []);

  useEffect(() => {
    const onBeforeUnload = () => {
      const { lessonId, minutes } = pendingFlushRef.current;
      if (lessonId && minutes > 0) {
        sendWatchedDuration(lessonId, minutes);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      flushCurrentWatched();
    };
  }, [flushCurrentWatched]);

  // Periodic watched duration updates (throttled)
  useEffect(() => {
    if (!selectedLesson?._id || !selectedLesson.videoUrl) return;
    const intervalId = setInterval(() => {
      const video = videoRef.current;
      if (!video) return;
      const minutes = video.currentTime / 60;
      if (minutes < 0) return;
      const now = Date.now();
      const { lessonId, minutes: lastMinutes, time: lastTime } = lastWatchedSentRef.current;
      const throttleOk = lessonId !== selectedLesson._id || (now - lastTime >= WATCHED_THROTTLE_MS);
      const changed = lastMinutes === undefined || Math.abs(minutes - lastMinutes) >= 0.1;
      pendingFlushRef.current = { lessonId: selectedLesson._id, minutes };
      if (throttleOk && changed) {
        sendWatchedDuration(selectedLesson._id, minutes);
        lastWatchedSentRef.current = { lessonId: selectedLesson._id, minutes, time: now };
      }
    }, WATCHED_POLL_MS);
    return () => clearInterval(intervalId);
  }, [selectedLesson?._id, selectedLesson?.videoUrl]);

  const goToPrevious = useCallback(async () => {
    if (!previousLesson) return;
    const lesson = selectedLessonRef.current;
    const video = videoRef.current;
    if (lesson?._id && lesson.videoUrl && video) {
      const minutes = video.currentTime / 60;
      if (minutes > 0) await sendWatchedDuration(lesson._id, minutes);
      lastWatchedSentRef.current = { lessonId: null, minutes: 0, time: 0 };
    }
    setSelectedLesson(previousLesson);
  }, [previousLesson]);

  const goToNext = useCallback(async () => {
    if (!nextLesson) return;
    const lesson = selectedLessonRef.current;
    const video = videoRef.current;
    if (lesson?._id && lesson.videoUrl && video) {
      const minutes = video.currentTime / 60;
      if (minutes > 0) await sendWatchedDuration(lesson._id, minutes);
      lastWatchedSentRef.current = { lessonId: null, minutes: 0, time: 0 };
    }
    setSelectedLesson(nextLesson);
  }, [nextLesson]);

  const selectLesson = useCallback(async (lesson) => {
    if (lesson?._id === selectedLessonRef.current?._id) return;
    const current = selectedLessonRef.current;
    const video = videoRef.current;
    if (current?._id && current.videoUrl && video) {
      const minutes = video.currentTime / 60;
      if (minutes > 0) await sendWatchedDuration(current._id, minutes);
      lastWatchedSentRef.current = { lessonId: null, minutes: 0, time: 0 };
    }
    setSelectedLesson(lesson);
  }, []);

  const handleMarkComplete = async () => {
    if (!selectedLesson?._id || selectedLesson.completed) return;
    setCompleteError(null);
    setCompletingId(selectedLesson._id);
    try {
      await api.post(`/api/learning/lessons/${selectedLesson._id}/complete`);
      flushCurrentWatched();
      await fetchLessons();
      if (nextLesson) setSelectedLesson(nextLesson);
    } catch (err) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Failed to mark as complete.';
      setCompleteError(msg);
    } finally {
      setCompletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-4 w-48 bg-slate-200 rounded" />
          <div className="h-3 w-full max-w-md bg-slate-100 rounded-full" />
          <div className="rounded-2xl bg-slate-200 aspect-video w-full" />
          <div className="h-8 w-2/3 bg-slate-100 rounded-lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link to={`/courses/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors mb-6">
          <ChevronLeftIcon className="h-4 w-4" />
          Back to course
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-red-800">
          <p className="font-semibold text-lg">Could not load course</p>
          <p className="mt-2 text-sm">{error}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={fetchLessons}
              className="rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100 transition-colors"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => navigate(`/courses/${courseId}`)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Back to course
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data?.sections?.length) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link to={`/courses/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors mb-6">
          <ChevronLeftIcon className="h-4 w-4" />
          Back to course
        </Link>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-amber-800">
          <p className="font-semibold text-lg">No lessons yet</p>
          <p className="mt-2 text-sm">This course has no published lessons.</p>
          <button
            type="button"
            onClick={() => navigate(`/courses/${courseId}`)}
            className="mt-4 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Back to course
          </button>
        </div>
      </div>
    );
  }

  const progress = data.progress || {};
  const total = progress.totalLessons ?? 0;
  const completed = progress.completedLessons ?? 0;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const formatDuration = (d) => {
    if (d == null) return null;
    const n = Number(d);
    if (Number.isNaN(n)) return null;
    return n >= 60 ? Math.floor(n / 60) : n;
  };
  const durationMinutes = selectedLesson?.duration != null ? formatDuration(selectedLesson.duration) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to={`/courses/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors mb-8">
        <ChevronLeftIcon className="h-4 w-4" />
        Back to course
      </Link>

      {/* Top progress bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Course progress</h2>
          <span className="text-sm font-medium text-slate-600">{completed} of {total} lessons · {pct}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:gap-8">
        {/* Left: Video player + lesson info + navigation + mark complete */}
        <div className="flex-1 min-w-0 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            {/* Current lesson title & metadata */}
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                {selectedLesson?.title ?? 'Select a lesson'}
              </h1>
              {selectedLesson && (
                <div className="mt-1.5 flex items-center gap-3 text-sm text-slate-600">
                  {durationMinutes != null && (
                    <span className="flex items-center gap-1.5">
                      <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {durationMinutes} min
                    </span>
                  )}
                  {data.course?.title && (
                    <span className="text-slate-500">· {data.course.title}</span>
                  )}
                </div>
              )}
            </div>
            {/* Video container */}
            <div className="rounded-b-xl bg-slate-900 aspect-video">
              {selectedLesson?.videoUrl ? (
                <video
                  ref={videoRef}
                  key={selectedLesson._id}
                  src={selectedLesson.videoUrl}
                  controls
                  className="w-full h-full object-contain"
                  poster={selectedLesson.thumbnail}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400 text-base">
                  {selectedLesson ? 'This lesson has no video' : 'Select a lesson to play'}
                </div>
              )}
            </div>
          </section>

          {/* Next / Previous lesson buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={goToPrevious}
              disabled={!previousLesson}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 transition-colors"
            >
              <ChevronLeftIcon />
              Previous lesson
            </button>
            <button
              type="button"
              onClick={goToNext}
              disabled={!nextLesson}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 transition-colors"
            >
              Next lesson
              <ChevronRightIcon />
            </button>
          </div>

          {/* Mark complete */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="min-w-0">
              <p className="text-base font-medium text-slate-700">
                {data.course?.title ?? 'Course'}
              </p>
              {completeError && (
                <p className="mt-2 text-sm text-red-600 flex items-center gap-2 flex-wrap">
                  {completeError}
                  <button
                    type="button"
                    onClick={() => { setCompleteError(null); handleMarkComplete(); }}
                    className="font-medium text-red-700 underline hover:no-underline"
                  >
                    Retry
                  </button>
                </p>
              )}
            </div>
            {selectedLesson && !selectedLesson.completed && (
              <button
                type="button"
                onClick={handleMarkComplete}
                disabled={completingId === selectedLesson._id}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-70 transition-colors"
              >
                {completingId === selectedLesson._id ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Marking…
                  </>
                ) : (
                  <>
                    <CheckIcon className="h-4 w-4" />
                    Mark as complete
                  </>
                )}
              </button>
            )}
            {selectedLesson?.completed && (
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-800">
                <CheckIcon className="h-4 w-4" />
                Completed
              </span>
            )}
          </div>
        </div>

        {/* Right: Lessons sidebar */}
        <aside className="w-full lg:w-96 shrink-0">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden sticky top-4">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <div className="flex justify-between items-center text-sm text-slate-600 mb-2">
                <span className="font-medium">Progress</span>
                <span className="font-semibold text-slate-800">{completed} / {total}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => navigate(`/learning/${courseId}/quiz`)}
                className="mt-4 w-full rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
              >
                Take quiz
              </button>
            </div>
            <div className="p-4">
              <h2 className="text-base font-semibold text-slate-900 tracking-tight mb-4">Lessons</h2>
              <div className="space-y-5 max-h-[50vh] overflow-y-auto pr-1">
                {data.sections.map((section) => (
                  <div key={section._id}>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5 px-1">
                      {section.title}
                    </h3>
                    <ul className="space-y-1">
                      {(section.lessons || []).map((lesson) => {
                        const isSelected = selectedLesson?._id === lesson._id;
                        const isCompleted = !!lesson.completed;
                        return (
                          <li key={lesson._id}>
                            <button
                              type="button"
                              onClick={() => selectLesson(lesson)}
                              className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-inset ${
                                isSelected
                                  ? 'bg-indigo-50 text-indigo-900 font-semibold border border-indigo-200 shadow-sm'
                                  : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                              }`}
                            >
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                                {isCompleted ? (
                                  <CheckIcon className="h-4 w-4 text-emerald-600" />
                                ) : (
                                  (lesson.order != null ? lesson.order + 1 : '—')
                                )}
                              </span>
                              <span className="min-w-0 flex-1 truncate font-medium">{lesson.title}</span>
                              {lesson.duration != null && formatDuration(lesson.duration) != null && (
                                <span className="shrink-0 text-xs text-slate-400 font-medium">
                                  {formatDuration(lesson.duration)} min
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
