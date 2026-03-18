import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';

export default function QuizPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState(null);
  const [submitBlocked, setSubmitBlocked] = useState(false);
  const timerRef = useRef(null);
  const autoSubmitDoneRef = useRef(false);

  const fetchQuiz = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      autoSubmitDoneRef.current = false;
      const res = await api.get(`/api/learning/courses/${courseId}/quiz`);
      setQuiz(res.data.quiz);
      setQuestions(res.data.questions || []);
      setAnswers({});
      const limit = res.data.quiz?.timeLimit;
      if (limit != null && limit > 0) {
        setTimeRemainingSeconds(Math.floor(limit * 60));
      } else {
        setTimeRemainingSeconds(null);
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Failed to load quiz';
      setError(msg);
      setQuiz(null);
      setQuestions([]);
      setTimeRemainingSeconds(null);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchQuiz();
  }, [fetchQuiz]);

  // Countdown timer: when time reaches 0, auto-submit
  useEffect(() => {
    if (timeRemainingSeconds == null || timeRemainingSeconds <= 0 || result || !quiz) return;
    timerRef.current = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev == null || prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timeRemainingSeconds, result, quiz]);

  const allAnswered = questions.length > 0 && questions.every((q) => answers[q._id] !== undefined && answers[q._id] !== null);
  const canSubmit = allAnswered && !submitting && !result;

  const submitQuiz = async () => {
    if (!quiz || submitting) return;
    const answerList = questions.map((q) => ({
      questionId: q._id,
      selectedIndex: answers[q._id] ?? -1,
    }));
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post(`/api/learning/courses/${courseId}/quiz/submit`, {
        answers: answerList,
      });
      setResult(res.data.result);
      setTimeRemainingSeconds(null);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  // Auto-submit when time reaches 0 (only once)
  useEffect(() => {
    if (timeRemainingSeconds === 0 && quiz && questions.length > 0 && !result && !submitting && !autoSubmitDoneRef.current) {
      autoSubmitDoneRef.current = true;
      setTimeRemainingSeconds(null);
      submitQuiz();
    }
  }, [timeRemainingSeconds]);

  const setAnswer = (questionId, selectedIndex) => {
    setAnswers((prev) => ({ ...prev, [questionId]: selectedIndex }));
    setSubmitBlocked(false);
  };

  const onFormSubmit = (e) => {
    e.preventDefault();
    if (canSubmit) {
      setSubmitBlocked(false);
      submitQuiz();
    } else {
      setSubmitBlocked(true);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-slate-600">Loading quiz…</p>
      </div>
    );
  }

  if (error && !quiz) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
        <p className="font-medium">Could not load quiz</p>
        <p className="text-sm">{error}</p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => navigate(`/courses/${courseId}`)}
            className="rounded-lg bg-slate-200 px-3 py-1.5 text-sm transition-colors duration-200 hover:bg-slate-300"
          >
            Back to course
          </button>
          <button
            type="button"
            onClick={fetchQuiz}
            className="rounded-lg bg-red-100 px-3 py-1.5 text-sm text-red-800 transition-colors duration-200 hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Show result after submit
  if (result) {
    const passed = result.passed;
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <div className={`rounded-xl border p-6 ${passed ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
          <h2 className="text-lg font-semibold text-slate-900">
            {passed ? 'Quiz passed' : 'Quiz not passed'}
          </h2>
          <p className="mt-2 text-sm text-slate-700">
            Your score: <strong>{result.score}%</strong> ({result.correctCount} / {result.totalQuestions} correct).
            Passing score: {result.passingScore}%.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Submitted at {result.submittedAt ? new Date(result.submittedAt).toLocaleString() : '—'}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => { setResult(null); setAnswers({}); }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700"
          >
            Take quiz again
          </button>
          <button
            type="button"
            onClick={() => navigate(`/courses/${courseId}`)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50"
          >
            Back to course
          </button>
        </div>
      </div>
    );
  }

  if (!quiz || !questions.length) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
        <p className="font-medium">No quiz available</p>
        <p className="text-sm">This course has no published quiz or no questions yet.</p>
        <button
          type="button"
          onClick={() => navigate(`/courses/${courseId}`)}
          className="mt-3 rounded-lg bg-slate-200 px-3 py-1.5 text-sm transition-colors duration-200 hover:bg-slate-300"
        >
          Back to course
        </button>
      </div>
    );
  }

  const formatTime = (sec) => {
    if (sec == null || sec < 0) return null;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold text-slate-900">{quiz.title}</h1>
          {timeRemainingSeconds != null && (
            <span className={`text-sm font-medium ${timeRemainingSeconds <= 60 ? 'text-red-600' : 'text-slate-600'}`}>
              Time left: {formatTime(timeRemainingSeconds)}
            </span>
          )}
        </div>
        {quiz.description && (
          <p className="mt-1 text-sm text-slate-600">{quiz.description}</p>
        )}
        <p className="mt-1 text-xs text-slate-500">
          {quiz.totalQuestions} question(s) · Passing score: {quiz.passingScore}%
          {quiz.timeLimit != null && quiz.timeLimit > 0 && ` · Time limit: ${quiz.timeLimit} min`}
        </p>
      </div>

      <form onSubmit={onFormSubmit} className="space-y-6">
        <ul className="space-y-6">
          {questions.map((q, idx) => (
            <li key={q._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
              <p className="font-medium text-slate-900">
                {idx + 1}. {q.text}
              </p>
              <ul className="mt-3 space-y-2">
                {(q.options || []).map((opt, optIdx) => (
                  <li key={optIdx}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 transition-colors duration-200 hover:bg-slate-50 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50">
                      <input
                        type="radio"
                        name={`q-${q._id}`}
                        checked={answers[q._id] === optIdx}
                        onChange={() => setAnswer(q._id, optIdx)}
                        className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-sm text-slate-800">{opt}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        {submitBlocked && !allAnswered && (
          <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Please answer all questions.</p>
        )}

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Submit quiz'}
          </button>
          <button
            type="button"
            onClick={() => navigate(`/courses/${courseId}`)}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50"
          >
            Back to course
          </button>
        </div>
      </form>
    </div>
  );
}
