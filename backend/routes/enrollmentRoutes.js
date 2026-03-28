const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  enrollCourse,
  getPaymentMethods,
  startCheckout,
  confirmCheckout,
  getMyEnrolledCourses,
  updateProgress,
  getEnrollmentDetails,
  getEnrollees,
  unenrollCourse,
} = require('../controllers/enrollmentController');

// Enroll in a course (students only)
router.post('/enroll', authenticateToken, authorizeRole('student'), enrollCourse);
router.get('/payment-methods', authenticateToken, authorizeRole('student'), getPaymentMethods);
router.post('/checkout/start', authenticateToken, authorizeRole('student'), startCheckout);
router.post('/checkout/confirm', authenticateToken, authorizeRole('student'), confirmCheckout);

// Get my enrolled courses (auth required)
router.get('/my-courses', authenticateToken, getMyEnrolledCourses);

// Get enrollment details for a course (auth required)
router.get('/:courseId', authenticateToken, getEnrollmentDetails);

// Update progress in a course (auth required)
router.put('/:courseId/progress', authenticateToken, updateProgress);

// Get all enrollees for a course (instructor only)
router.get('/course/:courseId/enrollees', authenticateToken, getEnrollees);

// Unenroll from a course (auth required)
router.delete('/:courseId', authenticateToken, unenrollCourse);

module.exports = router;
