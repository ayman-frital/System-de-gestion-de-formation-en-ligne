const express = require('express');
const router = express.Router();
const learningController = require('../controllers/learningController');
const discussionController = require('../controllers/discussionController');
const { authenticateToken } = require('../middleware/auth');

// All learning routes require authentication
router.use(authenticateToken);

// Get all lessons in a course with student's progress
router.get('/courses/:courseId/lessons', learningController.getLessonsByCourse);

// Get single lesson details with video player info
router.get('/lessons/:lessonId', learningController.getLessonDetails);

// Mark lesson as completed
router.post('/lessons/:lessonId/complete', learningController.markLessonCompleted);

// Update watched duration (for keep-alive during video playback)
router.put('/lessons/:lessonId/watched', learningController.updateWatchedDuration);

// Get progress for a specific lesson
router.get('/lessons/:lessonId/progress', learningController.getLessonProgress);

// Get all completed lessons for a course
router.get('/courses/:courseId/completed', learningController.getCompletedLessons);

// --- Quiz (enrolled students) ---
// Get quiz for a course (questions without correct answers)
router.get('/courses/:courseId/quiz', learningController.getQuizForCourse);
// Submit quiz answers
router.post('/courses/:courseId/quiz/submit', learningController.submitQuiz);
// Get latest quiz result
router.get('/courses/:courseId/quiz/result', learningController.getQuizResult);

// --- Course discussion (enrolled learners only) ---
router.get('/courses/:courseId/discussion/threads', discussionController.listThreads);
router.post('/courses/:courseId/discussion/threads', discussionController.createThread);
router.get('/courses/:courseId/discussion/threads/:threadId', discussionController.getThread);
router.post('/courses/:courseId/discussion/threads/:threadId/replies', discussionController.createReply);

module.exports = router;
