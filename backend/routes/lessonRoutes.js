const express = require('express');
const router = express.Router();
const { authenticateToken, optionalAuthenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  createLesson,
  getLessonsBySection,
  getLessonById,
  updateLesson,
  deleteLesson,
} = require('../controllers/lessonController');

router.get('/section/:sectionId', optionalAuthenticateToken, getLessonsBySection);

router.get('/:lessonId', optionalAuthenticateToken, getLessonById);

// Create lesson (instructor/admin only)
router.post('/', authenticateToken, authorizeRole('instructor', 'admin'), createLesson);

// Update lesson (instructor/admin only)
router.put('/:lessonId', authenticateToken, authorizeRole('instructor', 'admin'), updateLesson);

// Delete lesson (instructor/admin only)
router.delete('/:lessonId', authenticateToken, authorizeRole('instructor', 'admin'), deleteLesson);

module.exports = router;
