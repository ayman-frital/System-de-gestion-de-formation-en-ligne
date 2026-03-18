const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  createOrUpdateReview,
  getReviewsByCourse,
  getMyReview,
} = require('../controllers/reviewController');

// Get reviews for a course (no auth required for listing)
router.get('/course/:courseId', getReviewsByCourse);

// Create or update review (students only)
router.put('/course/:courseId', authenticateToken, authorizeRole('student'), createOrUpdateReview);

// Get my review for a course (auth required)
router.get('/course/:courseId/mine', authenticateToken, getMyReview);

module.exports = router;
