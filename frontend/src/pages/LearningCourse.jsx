import React, { useState, useEffect, useCallback, useRef, useMemo, useId } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api.js';
import PageHero from '../components/PageHero.jsx';
import { FailedLoadBlock, PermissionDeniedBlock } from '../components/RequestErrorAlert.jsx';
import { getPermissionOrApiMessage, normalizeLoadError } from '../utils/apiErrors.js';
import { resolveLessonVideoPlayback } from '../utils/lessonVideo.js';

const WATCHED_THROTTLE_MS = 15000; // send watched at most every 15s
const WATCHED_POLL_MS = 5000;      // check video time every 5s

function CheckIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function ProgressRing({ pct, size = 64, stroke = 8 }) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const id = useId();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (safePct / 100) * c;
  const gap = c - dash;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        className="absolute inset-0"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden
      >
        <defs>
          <linearGradient id={`progressGradient-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="55%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>

        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(148, 163, 184, 0.35)"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#progressGradient-${id})`}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${gap}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>

      <div className="relative flex flex-col items-center leading-none">
        <span className="text-xs font-semibold text-slate-900">{safePct}%</span>
      </div>
    </div>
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

/** Send watched position to API (seconds, same as HTML5 video.currentTime). Swallows errors. */
async function sendWatchedDuration(lessonId, watchedSeconds) {
  if (!lessonId || watchedSeconds == null || watchedSeconds < 0) return;
  try {
    await api.put(`/api/learning/lessons/${lessonId}/watched`, {
      watchedDuration: Math.max(0, watchedSeconds),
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
  const lastWatchedSentRef = useRef({ lessonId: null, seconds: 0, time: 0 });
  const pendingFlushRef = useRef({ lessonId: null, seconds: 0 });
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
      const all = getAllLessons(res.data.sections);
      setSelectedLesson((prev) => {
        if (!all.length) return null;
        const stillExists = prev && all.some((l) => l._id === prev._id);
        if (stillExists) return all.find((l) => l._id === prev._id) ?? all[0];
        const firstIncomplete = all.find((l) => !l.completed);
        return firstIncomplete ?? all[0];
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
    const seconds = video
      ? video.currentTime
      : pendingFlushRef.current?.lessonId === lesson._id
        ? pendingFlushRef.current.seconds
        : 0;
    if (seconds <= 0) return;
    pendingFlushRef.current = { lessonId: lesson._id, seconds };
    sendWatchedDuration(lesson._id, seconds);
  }, []);

  useEffect(() => {
    const onBeforeUnload = () => {
      const { lessonId, seconds } = pendingFlushRef.current;
      if (lessonId && seconds > 0) {
        sendWatchedDuration(lessonId, seconds);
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
      const seconds = video.currentTime;
      if (seconds < 0) return;
      const now = Date.now();
      const { lessonId, seconds: lastSec, time: lastTime } = lastWatchedSentRef.current;
      const throttleOk = lessonId !== selectedLesson._id || (now - lastTime >= WATCHED_THROTTLE_MS);
      const changed = lastSec === undefined || Math.abs(seconds - lastSec) >= 3;
      pendingFlushRef.current = { lessonId: selectedLesson._id, seconds };
      if (throttleOk && changed) {
        sendWatchedDuration(selectedLesson._id, seconds);
        lastWatchedSentRef.current = { lessonId: selectedLesson._id, seconds, time: now };
      }
    }, WATCHED_POLL_MS);
    return () => clearInterval(intervalId);
  }, [selectedLesson?._id, selectedLesson?.videoUrl]);

  const goToPrevious = useCallback(async () => {
    if (!previousLesson) return;
    const lesson = selectedLessonRef.current;
    const video = videoRef.current;
    if (lesson?._id && lesson.videoUrl && video) {
      const seconds = video.currentTime;
      if (seconds > 0) await sendWatchedDuration(lesson._id, seconds);
      lastWatchedSentRef.current = { lessonId: null, seconds: 0, time: 0 };
    }
    setSelectedLesson(previousLesson);
  }, [previousLesson]);

  const goToNext = useCallback(async () => {
    if (!nextLesson) return;
    const lesson = selectedLessonRef.current;
    const video = videoRef.current;
    if (lesson?._id && lesson.videoUrl && video) {
      const seconds = video.currentTime;
      if (seconds > 0) await sendWatchedDuration(lesson._id, seconds);
      lastWatchedSentRef.current = { lessonId: null, seconds: 0, time: 0 };
    }
    setSelectedLesson(nextLesson);
  }, [nextLesson]);

  const selectLesson = useCallback(async (lesson) => {
    if (lesson?._id === selectedLessonRef.current?._id) return;
    const current = selectedLessonRef.current;
    const video = videoRef.current;
    if (current?._id && current.videoUrl && video) {
      const seconds = video.currentTime;
      if (seconds > 0) await sendWatchedDuration(current._id, seconds);
      lastWatchedSentRef.current = { lessonId: null, seconds: 0, time: 0 };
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
      setCompleteError(getPermissionOrApiMessage(err, 'Failed to mark as complete.'));
    } finally {
      setCompletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 relative">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 left-1/2 -z-10 h-64 w-[44rem] -translate-x-1/2 rounded-[3rem] bg-gradient-to-b from-indigo-500/10 via-transparent to-transparent blur-2xl"
        />

        <div className="animate-pulse space-y-6">
          {/* Hero placeholder */}
          <div className="h-[120px] rounded-2xl bg-slate-200/70" />

          {/* Overview placeholders */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-2xl bg-white border border-slate-200/70 p-6">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="mt-4 h-10 w-28 bg-slate-200 rounded" />
                <div className="mt-3 h-3 w-full bg-slate-200 rounded" />
                <div className="mt-6 h-2 w-full bg-slate-200 rounded-full" />
              </div>
            ))}
          </div>

          {/* Two-column placeholders */}
          <div className="grid gap-6 lg:grid-cols-[1fr,26rem]">
            <div className="space-y-6">
              <div className="rounded-2xl bg-white border border-slate-200/70 p-0 overflow-hidden">
                <div className="h-[150px] bg-slate-50 border-b border-slate-200/70" />
                <div className="aspect-video bg-slate-200/70" />
              </div>
              <div className="h-[56px] rounded-2xl bg-white border border-slate-200/70" />
              <div className="h-[86px] rounded-2xl bg-white border border-slate-200/70" />
            </div>
            <div className="rounded-2xl bg-white border border-slate-200/70 p-0 overflow-hidden">
              <div className="h-[200px] bg-slate-50 border-b border-slate-200/70" />
              <div className="h-[260px] bg-slate-100/60" />
            </div>
          </div>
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
        {error.permission ? (
          <PermissionDeniedBlock
            message={error.message}
            onRetry={fetchLessons}
          />
        ) : (
          <FailedLoadBlock
            title="Could not load course"
            message={error.message}
            onRetry={fetchLessons}
          />
        )}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => navigate(`/courses/${courseId}`)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Back to course overview
          </button>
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
  const isCourseComplete = pct >= 100;
  const lessonCount = orderedLessons.length;
  const currentLessonNumber = currentIndex >= 0 ? currentIndex + 1 : null;
  /** Lesson duration from API is in seconds; display whole minutes for UI. */
  const formatDuration = (seconds) => {
    if (seconds == null) return null;
    const n = Number(seconds);
    if (Number.isNaN(n) || n <= 0) return null;
    return Math.max(1, Math.ceil(n / 60));
  };
  const durationMinutes = selectedLesson?.duration != null ? formatDuration(selectedLesson.duration) : null;
  const lessonVideoUrl = (selectedLesson?.videoUrl != null ? String(selectedLesson.videoUrl) : '').trim();
  const videoPlayback = lessonVideoUrl ? resolveLessonVideoPlayback(lessonVideoUrl) : { type: 'none' };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 left-1/2 -z-10 h-64 w-[44rem] -translate-x-1/2 rounded-[3rem] bg-gradient-to-b from-indigo-500/10 via-transparent to-transparent blur-2xl"
      />
      <PageHero
        variant="large"
        overlayVariant="indigo"
        className="mb-6 rounded-none shadow-none"
        title="Learning"
        subtitle="Watch lessons, mark complete, and track your progress."
        breadcrumb={[
          { label: 'Courses', to: '/courses' },
          { label: data.course?.title ?? 'Course', to: `/courses/${courseId}` },
          { label: 'Learning' },
        ]}
      />

      {/* Course completed banner */}
      {isCourseComplete && (
        <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 sm:p-8 mb-8 shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white text-2xl" aria-hidden>
              🎉
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold text-slate-900">Course completed!</h2>
              <p className="mt-1 text-sm text-slate-600">You've completed all lessons—your certificate is available. Take the optional quiz to reinforce what you learned.</p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate(`/learning/${courseId}/quiz`)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Take quiz
              </button>
              <button
                type="button"
                onClick={() => navigate(`/learning/${courseId}/certificate`)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                Get certificate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dashboard overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        {/* Progress */}
        <div className="stat-tile">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Progress</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{pct}%</p>
              <p className="mt-1 text-sm text-slate-600">
                {completed} of {total} lessons
              </p>
            </div>
            <ProgressRing pct={pct} size={66} stroke={8} />
          </div>

          <div className="mt-5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-emerald-500 transition-all duration-300 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                isCourseComplete ? 'bg-emerald-50 text-emerald-800' : 'bg-indigo-50 text-indigo-800'
              }`}
            >
              {isCourseComplete ? 'Milestone reached' : 'Keep going'}
            </span>
          </div>
        </div>

        {/* Next up */}
        <div className="stat-tile">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Next up</p>
              <p className="mt-2 font-semibold text-slate-900 line-clamp-2">
                {nextLesson?.title ?? (isCourseComplete ? 'All lessons completed' : 'No next lesson')}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {nextLesson?.duration != null && formatDuration(nextLesson.duration) != null
                  ? `${formatDuration(nextLesson.duration)} min ·`
                  : ''}
                {nextLesson ? 'Continue your learning path' : 'Pick another lesson from the list'}
              </p>
            </div>
            <div className="shrink-0 rounded-2xl bg-indigo-50 p-3 text-indigo-700 ring-1 ring-indigo-100">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3M5 11h14M7 11v10m10-10v10M6 21h12a2 2 0 002-2V7a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={goToNext}
              disabled={!nextLesson}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              Continue
              <ChevronRightIcon />
            </button>
          </div>
        </div>

        {/* Assessments */}
        <div className="stat-tile">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assess & certify</p>
          <p className="mt-2 text-sm text-slate-700">
            {isCourseComplete
              ? 'Take the quiz and download your certificate.'
              : 'Quiz and certificate are available once you finish all lessons.'}
          </p>

          <div className="mt-4 grid gap-2">
            <button
              type="button"
              onClick={() => navigate(`/learning/${courseId}/quiz`)}
              disabled={!isCourseComplete}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l2-2 2 2 4-4" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 3h10a2 2 0 012 2v14l-7-4-7 4V5a2 2 0 012-2z" />
              </svg>
              Take quiz
            </button>

            <button
              type="button"
              onClick={() => navigate(`/learning/${courseId}/certificate`)}
              disabled={!isCourseComplete}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 17l-5 3 1-6-4-4 6-1 2-5 2 5 6 1-4 4 1 6-5-3z" />
              </svg>
              Get certificate
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr,26rem] lg:gap-8 items-start">
        {/* Left: Video player + lesson info + navigation + mark complete */}
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            {/* Current lesson title & metadata */}
            <div className="p-6 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h1 className="text-xl font-semibold text-slate-900 tracking-tight line-clamp-2">
                    {selectedLesson?.title ?? 'Select a lesson'}
                  </h1>

                  {selectedLesson && (
                    <div className="mt-2 flex flex-wrap items-center gap-2.5">
                      {currentLessonNumber != null && lessonCount > 0 && (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          Lesson {currentLessonNumber}/{lessonCount}
                        </span>
                      )}
                      {durationMinutes != null && (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {durationMinutes} min
                        </span>
                      )}
                      {selectedLesson.completed ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                          <CheckIcon className="h-4 w-4 text-emerald-700" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Now playing
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {data.course?.title && (
                  <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-slate-200 bg-white/70 px-3 py-2">
                    <span className="text-xs font-semibold text-slate-500">Course</span>
                    <span className="text-sm font-semibold text-slate-900">{data.course.title}</span>
                  </div>
                )}
              </div>
            </div>
            {/* Video container */}
            <div className="rounded-b-2xl bg-slate-950 aspect-video relative overflow-hidden">
              {selectedLesson?.thumbnail && (
                <img
                  src={selectedLesson.thumbnail}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-25"
                />
              )}
              <div
                aria-hidden
                className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.35),transparent_55%)]"
              />

              {lessonVideoUrl && videoPlayback.type !== 'none' ? (
                videoPlayback.type === 'iframe' ? (
                  <iframe
                    key={selectedLesson._id}
                    title={selectedLesson.title ? `Video: ${selectedLesson.title}` : 'Lesson video'}
                    src={videoPlayback.embedSrc}
                    className="relative z-[1] h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <video
                    ref={videoRef}
                    key={selectedLesson._id}
                    src={videoPlayback.src}
                    controls
                    className="relative z-[1] h-full w-full object-contain"
                    poster={selectedLesson.thumbnail}
                  />
                )
              ) : (
                <div className="relative flex h-full w-full items-center justify-center px-6 text-center">
                  <div className="max-w-md">
                    <p className="text-base font-semibold text-slate-200">
                      {selectedLesson ? 'This lesson has no video' : 'Select a lesson to play'}
                    </p>
                    {selectedLesson && (
                      <p className="mt-2 text-sm text-slate-400">
                        You can still mark it complete after reviewing the lesson content.
                      </p>
                    )}
                  </div>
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
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 transition-colors"
            >
              <ChevronLeftIcon />
              Previous lesson
            </button>
            <button
              type="button"
              onClick={goToNext}
              disabled={!nextLesson}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 transition-colors"
            >
              Next lesson
              <ChevronRightIcon />
            </button>
          </div>

          {/* Mark complete */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-emerald-700 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-70 transition-colors"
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
        <aside className="w-full shrink-0 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900 tracking-tight">Learning path</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {completed} / {total} lessons completed
                  </p>
                </div>
                <div className="shrink-0 rounded-2xl bg-indigo-50 p-3 text-indigo-700 ring-1 ring-indigo-100">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-6 4h6M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z" />
                  </svg>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <ProgressRing pct={pct} size={58} stroke={7} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">{pct}%</span> complete
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-emerald-500 transition-all duration-300 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-2">
                <Link
                  to={`/learning/${courseId}/discussion`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
                >
                  <svg className="h-5 w-5 text-indigo-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Course discussion
                </Link>
                <button
                  type="button"
                  onClick={() => navigate(`/learning/${courseId}/quiz`)}
                  disabled={!isCourseComplete}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-800 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
                >
                  Take quiz
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/learning/${courseId}/certificate`)}
                  disabled={!isCourseComplete}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none transition-colors"
                >
                  Get certificate
                </button>
              </div>
            </div>

            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">Lessons</h3>
                <span className="text-xs font-medium text-slate-500">{lessonCount} total</span>
              </div>

              <div className="space-y-4 max-h-[58vh] overflow-y-auto pr-1">
                {data.sections.map((section) => {
                  const sectionLessons = section.lessons || [];
                  const sectionTotal = sectionLessons.length;
                  const sectionCompleted = sectionLessons.filter((l) => !!l.completed).length;

                  return (
                    <div
                      key={section._id}
                      className="rounded-xl border border-slate-200/60 bg-slate-50/30 p-3"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {section.title}
                        </h4>
                        <span className="text-xs font-semibold text-slate-600">
                          {sectionCompleted}/{sectionTotal}
                        </span>
                      </div>

                      <ul className="space-y-1.5">
                        {sectionLessons.map((lesson, idx) => {
                          const isSelected = selectedLesson?._id === lesson._id;
                          const isCompleted = !!lesson.completed;
                          const orderLabel = lesson.order != null ? lesson.order + 1 : idx + 1;

                          return (
                            <li key={lesson._id}>
                              <button
                                type="button"
                                onClick={() => selectLesson(lesson)}
                                className={`relative w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                                  isSelected
                                    ? 'bg-indigo-50 text-indigo-900 font-semibold border border-indigo-200 shadow-sm'
                                    : isCompleted
                                      ? 'bg-white/60 hover:bg-slate-50 text-slate-500 border border-transparent'
                                      : 'bg-white/60 hover:bg-slate-50 text-slate-800 border border-transparent'
                                }`}
                              >
                                {isSelected && (
                                  <span
                                    aria-hidden
                                    className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl bg-indigo-500"
                                  />
                                )}

                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ring-1 ${
                                    isSelected
                                      ? 'bg-indigo-600 text-white ring-indigo-200/30'
                                      : isCompleted
                                        ? 'bg-emerald-100 text-emerald-800 ring-emerald-200'
                                        : 'bg-slate-100 text-slate-700 ring-slate-200'
                                  }`}
                                >
                                  {isCompleted ? (
                                    <CheckIcon className={`h-4 w-4 ${isSelected ? 'text-white' : 'text-emerald-700'}`} />
                                  ) : (
                                    orderLabel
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
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
