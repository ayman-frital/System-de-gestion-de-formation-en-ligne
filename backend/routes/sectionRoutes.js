const express = require('express');
const router = express.Router();
const { authenticateToken, optionalAuthenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  createSection,
  getSectionsByCourse,
  updateSection,
  deleteSection,
} = require('../controllers/sectionController');

// Get all sections for a course (optional auth for draft courses)
router.get('/course/:courseId', optionalAuthenticateToken, getSectionsByCourse);

// Create section (instructor/admin only)
router.post('/', authenticateToken, authorizeRole('instructor', 'admin'), createSection);

// Update section (instructor/admin only)
router.put('/:sectionId', authenticateToken, authorizeRole('instructor', 'admin'), updateSection);

// Delete section (instructor/admin only)
router.delete('/:sectionId', authenticateToken, authorizeRole('instructor', 'admin'), deleteSection);

module.exports = router;
