const express = require('express');
const router = express.Router();
const { authenticateToken, optionalAuthenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  createCourse,
  getAllCourses,
  getCourseById,
  getInstructorCourses,
  getAdminCourses,
  updateCourse,
  deleteCourse,
} = require('../controllers/courseController');

// Create course (instructor and admin only)
router.post('/', authenticateToken, authorizeRole('instructor', 'admin'), createCourse);

// Get instructor's own courses (instructor and admin only)
router.get('/instructor', authenticateToken, authorizeRole('instructor', 'admin'), getInstructorCourses);

// Get all courses for admin (including unpublished)
router.get('/admin', authenticateToken, authorizeRole('admin'), getAdminCourses);

// Get all published courses
router.get('/', getAllCourses);

// Get course by ID (optional auth: instructors/admins can view unpublished drafts)
router.get('/:id', optionalAuthenticateToken, getCourseById);

// Update course
router.put('/:id', authenticateToken, updateCourse);

// Delete course
router.delete('/:id', authenticateToken, deleteCourse);

module.exports = router;
