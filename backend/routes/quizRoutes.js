const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { authorizeRole } = require('../middleware/roleMiddleware');
const {
  createQuiz,
  getQuizByCourse,
  updateQuiz,
  deleteQuiz,
  getQuestions,
  addQuestion,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/quizController');

const instructorAuth = [authenticateToken, authorizeRole('instructor', 'admin')];

// Create quiz for a course (instructor)
router.post('/course/:courseId', instructorAuth, createQuiz);

// Get quiz for a course with questions (instructor)
router.get('/course/:courseId', instructorAuth, getQuizByCourse);

// Update quiz (instructor)
router.put('/:quizId', instructorAuth, updateQuiz);

// Delete quiz (instructor)
router.delete('/:quizId', instructorAuth, deleteQuiz);

// Get questions for a quiz (instructor)
router.get('/:quizId/questions', instructorAuth, getQuestions);

// Add question (instructor)
router.post('/:quizId/questions', instructorAuth, addQuestion);

// Update question (instructor)
router.put('/:quizId/questions/:questionId', instructorAuth, updateQuestion);

// Delete question (instructor)
router.delete('/:quizId/questions/:questionId', instructorAuth, deleteQuestion);

module.exports = router;
