import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CourseThumbnail from '../components/CourseThumbnail.jsx';

function InstructorInfo({ instructor, className = 'text-slate-600' }) {
  if (!instructor) return <span className={className}>Instructor</span>;
  const name = typeof instructor === 'object'
    ? (instructor.name || instructor.email || 'Instructor')
    : 'Instructor';
  return <span className={className}>{name}</span>;
}

function StarRating({ averageRating, totalReviews, size = 'md', variant = 'light' }) {
  const rating = averageRating != null ? Number(averageRating) : 0;
  const total = totalReviews != null ? totalReviews : 0;
  const sizeClasses = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  const fullStars = Math.floor(rating);
  const hasHalf = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
  const reviewTextClass = variant === 'dark' ? 'text-white/90' : 'text-slate-600';
  const emptyStarClass = variant === 'dark' ? 'text-white/25' : 'text-slate-200';

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <div className="flex items-center gap-0.5" aria-label={`Rating: ${rating} out of 5`}>
        {Array.from({ length: fullStars }, (_, i) => (
          <svg key={`full-${i}`} className={`${sizeClasses} text-amber-400`} fill="currentColor" viewBox="0 0 20 20" aria-hidden>
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
        {hasHalf && (
          <span className="relative inline-block">
            <svg className={`${sizeClasses} ${emptyStarClass}`} fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="absolute inset-0 overflow-hidden" style={{ width: '50%' }}>
              <svg className={`${sizeClasses} text-amber-400`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </span>
          </span>
        )}
        {Array.from({ length: emptyStars }, (_, i) => (
          <svg key={`empty-${i}`} className={`${sizeClasses} ${emptyStarClass}`} fill="currentColor" viewBox="0 0 20 20" aria-hidden>
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
      {total > 0 && (
        <span className={`${reviewTextClass} text-sm font-medium`}>
          {Number(rating).toFixed(1)} ({total} review{total !== 1 ? 's' : ''})
        </span>
      )}
    </div>
  );
}

function Curriculum({ sectionsWithLessons }) {
  const [openSectionId, setOpenSectionId] = useState(null);

  if (!sectionsWithLessons?.length) {
    return (
      <p className="text-slate-500 text-base">No sections or lessons listed yet.</p>
    );
  }

  return (
    <ul className="space-y-2">
      {sectionsWithLessons.map((section) => {
        const isOpen = openSectionId === section._id;
        const lessonCount = Array.isArray(section.lessons) ? section.lessons.length : 0;
        return (
          <li key={section._id} className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm transition-shadow duration-200 hover:shadow-md">
            <button
              type="button"
              onClick={() => setOpenSectionId(isOpen ? null : section._id)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-200 hover:bg-slate-50/80 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-inset"
              aria-expanded={isOpen}
            >
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-slate-900 text-base">
                  {section.title || 'Untitled section'}
                </h3>
                {section.description && (
                  <p className="mt-0.5 text-sm text-slate-600 line-clamp-1">{section.description}</p>
                )}
              </div>
              <span className="text-sm text-slate-500 font-medium shrink-0">
                {lessonCount} lesson{lessonCount !== 1 ? 's' : ''}
              </span>
              <svg
                className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div
              className={`grid transition-[grid-template-rows] duration-200 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
              aria-hidden={!isOpen}
            >
              <div className="min-h-0 overflow-hidden">
                <ul className="border-t border-slate-100 bg-slate-50/50 divide-y divide-slate-100">
                  {Array.isArray(section.lessons) && section.lessons.length > 0 ? (
                    section.lessons.map((lesson) => (
                      <li key={lesson._id} className="flex items-center gap-3 px-5 py-3 text-sm">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 text-xs font-semibold">
                          {lesson.order != null ? lesson.order + 1 : '—'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-slate-800 truncate">{lesson.title || 'Untitled lesson'}</p>
                          {(lesson.duration != null && lesson.duration > 0) && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {Math.floor(lesson.duration / 60)} min
                            </p>
                          )}
                        </div>
                      </li>
                    ))
                  ) : (
                    <li className="px-5 py-3 text-sm text-slate-500">No lessons in this section.</li>
                  )}
                </ul>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ReviewForm({ myReview, onSubmit, submitting, success, error: formError }) {
  const [rating, setRating] = useState(myReview?.rating ?? 0);
  const [comment, setComment] = useState(myReview?.comment ?? '');
  const [hoverRating, setHoverRating] = useState(0);

  React.useEffect(() => {
    setRating(myReview?.rating ?? 0);
    setComment(myReview?.comment ?? '');
    setHoverRating(0);
  }, [myReview?.rating, myReview?.comment]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) return;
    onSubmit(rating, comment);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <h2 className="text-lg font-semibold text-slate-900 mb-4">
        {myReview ? 'Edit your review' : 'Leave a review'}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Rating (1–5)</label>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Select a rating from 1 to 5 stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHoverRating(n)}
                onMouseLeave={() => setHoverRating(0)}
                onFocus={() => setHoverRating(n)}
                onBlur={() => setHoverRating(0)}
                className="rounded-md p-1 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {(hoverRating || rating) >= n ? (
                  <svg className="h-8 w-8 text-amber-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ) : (
                  <svg className="h-8 w-8 text-slate-300" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 20 20" aria-hidden>
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                )}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {rating > 0 ? `Selected: ${rating} star${rating > 1 ? 's' : ''}` : 'Select a star rating'}
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Comment (optional)</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="Share your experience with this course..."
          />
        </div>
        {formError && (
          <p className="text-sm text-red-600">{formError}</p>
        )}
        {success && (
          <p className="text-sm text-emerald-600">{success}</p>
        )}
        <button
          type="submit"
          disabled={submitting || rating < 1 || rating > 5}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-70 disabled:pointer-events-none"
        >
          {submitting ? 'Saving…' : (myReview ? 'Update review' : 'Submit review')}
        </button>
      </form>
    </div>
  );
}

function ReviewsSection({ courseId, stats, reviews, loading, error }) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Reviews</h2>
        <div className="animate-pulse space-y-3">
          <div className="h-8 w-32 bg-slate-200 rounded" />
          <div className="h-4 w-full bg-slate-100 rounded" />
          <div className="h-4 w-3/4 bg-slate-100 rounded" />
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <p className="font-medium">Could not load reviews</p>
        <p className="mt-1">{error}</p>
      </div>
    );
  }
  const list = Array.isArray(reviews) ? reviews : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <h2 className="text-xl font-semibold text-slate-900 mb-5 tracking-tight">Reviews</h2>
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <StarRating averageRating={stats?.averageRating} totalReviews={stats?.totalReviews} />
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-slate-500">No reviews yet. Be the first to leave one after enrolling.</p>
      ) : (
        <ul className="space-y-4" aria-label="Course reviews">
          {list.map((r) => (
            <li key={r._id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-amber-600 font-medium">★ {r.rating}</span>
                <span className="text-sm text-slate-600">
                  {r.user?.name || 'Anonymous'}
                </span>
                {r.createdAt && (
                  <span className="text-xs text-slate-400">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              {r.comment && <p className="text-sm text-slate-700">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const PENDING_ENROLL_KEY = 'sgf_pending_enroll';
const PAYMENT_METHOD_OPTIONS = [
  { id: 'CMI', label: 'CMI' },
  { id: 'PAYPAL', label: 'PayPal' },
];

function PaymentModal({
  open,
  course,
  paymentMethod,
  onPaymentMethodChange,
  transactionId,
  onTransactionIdChange,
  checkoutStarting,
  checkoutStarted,
  confirmingPayment,
  paymentError,
  onClose,
  onStartCheckout,
  onConfirmPayment,
}) {
  if (!open || !course) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-xl font-semibold text-slate-900">Complete payment</h2>
        <p className="mt-2 text-sm text-slate-600">
          This course is paid. Choose a payment method and confirm your transaction to unlock access.
        </p>
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <p className="font-medium text-slate-800">{course.title}</p>
          <p className="text-slate-600">
            Amount: <span className="font-semibold">{Number(course.price || 0).toFixed(2)} MAD</span>
          </p>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium text-slate-700">Payment method</p>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHOD_OPTIONS.map((method) => (
              <button
                key={method.id}
                type="button"
                onClick={() => onPaymentMethodChange(method.id)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  paymentMethod === method.id
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {method.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <label htmlFor="payment-transaction-id" className="block text-sm font-medium text-slate-700">
            Transaction reference
          </label>
          <input
            id="payment-transaction-id"
            type="text"
            value={transactionId}
            onChange={(e) => onTransactionIdChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="e.g. TXN-123456"
          />
          <p className="text-xs text-slate-500">
            After paying on the gateway page, paste the transaction/reference ID here.
          </p>
        </div>

        {paymentError && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {paymentError}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            disabled={checkoutStarting || confirmingPayment}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onStartCheckout}
            disabled={checkoutStarting || confirmingPayment}
            className="rounded-lg border border-indigo-300 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-70"
          >
            {checkoutStarting ? 'Starting…' : (checkoutStarted ? 'Restart checkout' : 'Start checkout')}
          </button>
          <button
            type="button"
            onClick={onConfirmPayment}
            disabled={checkoutStarting || confirmingPayment || !checkoutStarted}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-70"
          >
            {confirmingPayment ? 'Confirming…' : 'Confirm payment'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CourseDetails() {
  const { id: courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [course, setCourse] = useState(null);
  const [sectionsWithLessons, setSectionsWithLessons] = useState([]);
  const [reviewsData, setReviewsData] = useState({ stats: null, reviews: [] });
  const [myReview, setMyReview] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState(null);
  const [reviewsError, setReviewsError] = useState(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(null);
  const [reviewFormError, setReviewFormError] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CMI');
  const [transactionId, setTransactionId] = useState('');
  const [checkoutStarted, setCheckoutStarted] = useState(false);
  const [checkoutStarting, setCheckoutStarting] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const isStudent = user?.role === 'student';
  const canSeeEnrollmentActions = !user || isStudent;

  const fetchCourseAndCurriculum = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const courseRes = await api.get(`/api/courses/${courseId}`);
      const c = courseRes.data?.course;
      if (!c) {
        setError('Course not found');
        setCourse(null);
        setSectionsWithLessons([]);
        return;
      }
      setCourse(c);

      const sectionsRes = await api.get(`/api/sections/course/${courseId}`);
      const sections = sectionsRes.data?.sections ?? [];
      if (sections.length === 0) {
        setSectionsWithLessons([]);
        return;
      }
      const withLessons = await Promise.all(
        sections.map(async (sec) => {
          const lessonsRes = await api.get(`/api/lessons/section/${sec._id}`);
          return { ...sec, lessons: lessonsRes.data?.lessons ?? [] };
        })
      );
      setSectionsWithLessons(withLessons);
    } catch (err) {
      const msg = err.response?.status === 404
        ? 'Course not found'
        : (err.response?.data?.error || err.message || 'Failed to load course');
      setError(msg);
      setCourse(null);
      setSectionsWithLessons([]);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  const fetchReviews = useCallback(async () => {
    if (!courseId) return;
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const res = await api.get(`/api/reviews/course/${courseId}`);
      setReviewsData({
        stats: res.data?.stats ?? { averageRating: 0, totalReviews: 0 },
        reviews: res.data?.reviews ?? [],
      });
    } catch (err) {
      setReviewsError(err.response?.data?.error || err.message || 'Failed to load reviews');
      setReviewsData({ stats: null, reviews: [] });
    } finally {
      setReviewsLoading(false);
    }
  }, [courseId]);

  const fetchEnrollmentStatus = useCallback(async () => {
    if (!user || !courseId) return;
    try {
      const res = await api.get('/api/enrollments/my-courses');
      const enrollments = res.data?.enrollments ?? [];
      const enrolled = enrollments.some(
        (e) => (e.course?._id || e.course) === courseId
      );
      setIsEnrolled(enrolled);
    } catch {
      setIsEnrolled(false);
    }
  }, [user, courseId]);

  const fetchMyReview = useCallback(async () => {
    if (!user || !courseId) return;
    try {
      const res = await api.get(`/api/reviews/course/${courseId}/mine`);
      setMyReview(res.data);
    } catch {
      setMyReview(null);
    }
  }, [user, courseId]);

  useEffect(() => {
    fetchCourseAndCurriculum();
  }, [fetchCourseAndCurriculum]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    fetchEnrollmentStatus();
  }, [fetchEnrollmentStatus]);

  useEffect(() => {
    if (isEnrolled && user) fetchMyReview();
    else setMyReview(null);
  }, [isEnrolled, user, courseId, fetchMyReview]);

  const handleEnroll = async () => {
    if (!courseId) return;
    if (!user) {
      try {
        sessionStorage.setItem(PENDING_ENROLL_KEY, courseId);
      } catch (_) {}
      navigate('/login', { state: { from: `/courses/${courseId}` } });
      return;
    }
    if (!isStudent) {
      toast.error('Only students can enroll in courses.');
      return;
    }

    if (Number(course?.price || 0) > 0) {
      setCheckoutStarted(false);
      setTransactionId('');
      setPaymentModalOpen(true);
      setPaymentError(null);
      return;
    }

    setEnrolling(true);
    setError(null);
    try {
      await api.post('/api/enrollments/enroll', { courseId });
      setIsEnrolled(true);
      toast.success('You\'re enrolled! Redirecting to the course.');
      navigate(`/learning/${courseId}`, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Enrollment failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setEnrolling(false);
    }
  };

  const startCheckout = async () => {
    if (!courseId) return;
    if (!isStudent) {
      setPaymentError('Only students can start checkout.');
      toast.error('Only students can start checkout.');
      return;
    }
    setCheckoutStarting(true);
    setPaymentError(null);
    try {
      const res = await api.post('/api/enrollments/checkout/start', {
        courseId,
        paymentMethod,
      });
      const checkoutUrl = res.data?.payment?.checkoutUrl;
      if (checkoutUrl) {
        window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
      }
      setCheckoutStarted(true);
      toast.info('Checkout started. Complete payment, then confirm with your transaction reference.');
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Failed to start checkout';
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setCheckoutStarting(false);
    }
  };

  const confirmPayment = async () => {
    if (!courseId) return;
    if (!isStudent) {
      setPaymentError('Only students can confirm payment.');
      toast.error('Only students can confirm payment.');
      return;
    }
    setConfirmingPayment(true);
    setPaymentError(null);
    try {
      await api.post('/api/enrollments/checkout/confirm', {
        courseId,
        paymentMethod,
        transactionId,
      });
      setPaymentModalOpen(false);
      setCheckoutStarted(false);
      setTransactionId('');
      setIsEnrolled(true);
      toast.success('Payment confirmed. Redirecting to your course.');
      navigate(`/learning/${courseId}`, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Failed to confirm payment';
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setConfirmingPayment(false);
    }
  };

  const handleContinueLearning = () => {
    navigate(`/learning/${courseId}`);
  };

  const handleReviewSubmit = async (rating, comment) => {
    if (!courseId || reviewSubmitting) return;
    setReviewFormError(null);
    setReviewSuccess(null);
    setReviewSubmitting(true);
    try {
      await api.put(`/api/reviews/course/${courseId}`, { rating, comment: comment || '' });
      setReviewSuccess('Review saved successfully.');
      setMyReview((prev) => (prev ? { ...prev, rating, comment } : { rating, comment }));
      fetchReviews();
      setTimeout(() => setReviewSuccess(null), 4000);
    } catch (err) {
      setReviewFormError(err.response?.data?.error || err.message || 'Failed to save review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading && !course) {
    return (
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="animate-pulse rounded-2xl bg-slate-200 h-56 sm:h-64 w-full" />
        <div className="h-9 w-2/3 bg-slate-200 rounded-lg" />
        <div className="space-y-2">
          <div className="h-4 bg-slate-100 rounded w-full" />
          <div className="h-4 bg-slate-100 rounded w-5/6" />
          <div className="h-4 bg-slate-100 rounded w-4/6" />
        </div>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="mx-auto max-w-4xl space-y-8">
        <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to courses
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-red-800">
          <p className="font-semibold text-lg">Could not load this course</p>
          <p className="mt-2 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const ratingStats = reviewsData.stats;
  const showRating = ratingStats && (ratingStats.totalReviews > 0 || ratingStats.averageRating != null);

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors mb-8">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to courses
      </Link>

      <article className="space-y-12">
        {/* Hero section */}
        <header className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-xl">
          <div className="absolute inset-0">
            <CourseThumbnail
              course={course}
              variant="hero"
              loading="eager"
              imgClassName="h-full w-full object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/95 via-slate-900/60 to-slate-900/40" />
          </div>
          <div className="relative px-6 py-10 sm:px-10 sm:py-14">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-4 max-w-2xl">
                {course?.category && (
                  <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm">
                    {course.category}
                  </span>
                )}
                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.5rem] leading-tight">
                  {course?.title || 'Untitled course'}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-2 text-white/90">
                    <svg className="h-5 w-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <InstructorInfo instructor={course?.instructor} className="text-white/90" />
                  </span>
                  {showRating && (
                    <StarRating averageRating={ratingStats?.averageRating} totalReviews={ratingStats?.totalReviews} size="lg" variant="dark" />
                  )}
                </div>
              </div>
              <div className="shrink-0 pt-4 sm:pt-0">
                {isEnrolled ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                    <button
                      type="button"
                      onClick={handleContinueLearning}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-semibold text-slate-900 shadow-lg transition-colors duration-200 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-900"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Continue learning
                    </button>
                    <Link
                      to={`/learning/${courseId}/discussion`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-4 text-base font-semibold text-white backdrop-blur-sm transition-colors duration-200 hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/60 focus:ring-offset-2 focus:ring-offset-slate-900"
                    >
                      <svg className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      Discussion
                    </Link>
                  </div>
                ) : canSeeEnrollmentActions ? (
                  <button
                    type="button"
                    onClick={handleEnroll}
                    disabled={enrolling}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 transition-colors duration-200 hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-70 disabled:pointer-events-none"
                  >
                    {enrolling ? (
                      <>
                        <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Enrolling…
                      </>
                    ) : (
                      <>
                        {Number(course?.price || 0) > 0 ? `Buy now (${Number(course?.price || 0).toFixed(2)} MAD)` : 'Enroll now'}
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                      </>
                    )}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        {course?.description && (
          <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow duration-200 hover:shadow-md">
            <h2 className="text-xl font-semibold text-slate-900 mb-4 tracking-tight">About this course</h2>
            <p className="text-slate-700 text-base leading-relaxed whitespace-pre-wrap">{course.description}</p>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow duration-200 hover:shadow-md">
          <h2 className="text-xl font-semibold text-slate-900 mb-5 tracking-tight">Curriculum</h2>
          <Curriculum sectionsWithLessons={sectionsWithLessons} />
        </section>

        {isEnrolled && user && (
          <ReviewForm
            myReview={myReview}
            onSubmit={handleReviewSubmit}
            submitting={reviewSubmitting}
            success={reviewSuccess}
            error={reviewFormError}
          />
        )}

        <ReviewsSection
          courseId={courseId}
          stats={reviewsData.stats}
          reviews={reviewsData.reviews}
          loading={reviewsLoading}
          error={reviewsError}
        />
      </article>

      <PaymentModal
        open={canSeeEnrollmentActions && paymentModalOpen}
        course={course}
        paymentMethod={paymentMethod}
        onPaymentMethodChange={setPaymentMethod}
        transactionId={transactionId}
        onTransactionIdChange={setTransactionId}
        checkoutStarting={checkoutStarting}
        checkoutStarted={checkoutStarted}
        confirmingPayment={confirmingPayment}
        paymentError={paymentError}
        onClose={() => {
          if (checkoutStarting || confirmingPayment) return;
          setPaymentModalOpen(false);
          setPaymentError(null);
        }}
        onStartCheckout={startCheckout}
        onConfirmPayment={confirmPayment}
      />
    </div>
  );
}
