const SUPPORTED_PAYMENT_METHODS = ['CMI', 'PAYPAL'];

function getCoursePrice(course) {
  const n = Number(course?.price);
  return Number.isFinite(n) ? n : 0;
}

function isPaidCourse(course) {
  return getCoursePrice(course) > 0;
}

function normalizePaymentMethod(method) {
  const raw = String(method || '').trim().toUpperCase();
  if (!raw) return '';
  if (raw === 'PAYPALL') return 'PAYPAL';
  return raw;
}

function isSupportedPaymentMethod(method) {
  return SUPPORTED_PAYMENT_METHODS.includes(normalizePaymentMethod(method));
}

function hasPaidAccess(enrollment, course) {
  if (!enrollment) return false;
  const status = String(enrollment.paymentStatus || '').toLowerCase();

  if (isPaidCourse(course)) {
    // Legacy enrollments without paymentStatus are treated as paid.
    return !status || status === 'paid';
  }

  // For free courses, any non-failed enrollment grants access.
  return status !== 'failed' && status !== 'cancelled';
}

function getAccessDeniedMessage(course) {
  if (isPaidCourse(course)) {
    return 'This is a paid course. Complete payment to access it.';
  }
  return 'You are not enrolled in this course';
}

module.exports = {
  SUPPORTED_PAYMENT_METHODS,
  isPaidCourse,
  normalizePaymentMethod,
  isSupportedPaymentMethod,
  hasPaidAccess,
  getAccessDeniedMessage,
};
