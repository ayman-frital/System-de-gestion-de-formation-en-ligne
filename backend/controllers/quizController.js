const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Course = require('../models/Course');
const { canManageCourse } = require('../utils/courseAccess');

// --- Instructor: create quiz for a course ---
exports.createQuiz = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, passingScore, timeLimit, isPublished } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Please provide a quiz title' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (!canManageCourse(course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can create a quiz' });
    }

    const existingQuiz = await Quiz.findOne({ course: courseId });
    if (existingQuiz) {
      return res.status(400).json({ error: 'This course already has a quiz. Update or delete it first.' });
    }

    const quiz = new Quiz({
      course: courseId,
      title,
      description: description || null,
      passingScore: passingScore ?? 70,
      timeLimit: timeLimit ?? null,
      isPublished: isPublished ?? false,
      createdBy: req.user.id,
      totalQuestions: 0,
    });
    await quiz.save();

    res.status(201).json({ message: 'Quiz created successfully', quiz });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- Instructor: get quiz for course (full, with questions and correct answers) ---
exports.getQuizByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (!canManageCourse(course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can view this quiz' });
    }

    const quiz = await Quiz.findOne({ course: courseId }).populate('createdBy', 'name email');
    if (!quiz) {
      return res.status(404).json({ error: 'No quiz found for this course' });
    }

    const questions = await Question.find({ quiz: quiz._id }).sort({ order: 1 });
    res.status(200).json({ quiz, questions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- Instructor: update quiz ---
exports.updateQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { title, description, passingScore, timeLimit, isPublished } = req.body;

    const quiz = await Quiz.findById(quizId).populate('course');
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    if (!canManageCourse(quiz.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can update this quiz' });
    }

    if (title !== undefined) quiz.title = title;
    if (description !== undefined) quiz.description = description;
    if (passingScore !== undefined) quiz.passingScore = passingScore;
    if (timeLimit !== undefined) quiz.timeLimit = timeLimit;
    if (isPublished !== undefined) quiz.isPublished = isPublished;
    await quiz.save();

    res.status(200).json({ message: 'Quiz updated successfully', quiz });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- Instructor: delete quiz ---
exports.deleteQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId).populate('course');
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    if (!canManageCourse(quiz.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can delete this quiz' });
    }

    await Question.deleteMany({ quiz: quizId });
    await Quiz.findByIdAndDelete(quizId);
    res.status(200).json({ message: 'Quiz deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- Instructor: get questions for a quiz ---
exports.getQuestions = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId).populate('course');
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    if (!canManageCourse(quiz.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can view questions' });
    }

    const questions = await Question.find({ quiz: quizId }).sort({ order: 1 });
    res.status(200).json({ questions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- Instructor: add question ---
exports.addQuestion = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { text, options, correctAnswer, order } = req.body;

    if (!text || !options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ error: 'Please provide text and at least two options' });
    }
    const correctIndex = typeof correctAnswer === 'number' ? correctAnswer : parseInt(correctAnswer, 10);
    if (isNaN(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      return res.status(400).json({ error: 'correctAnswer must be a valid option index' });
    }

    const quiz = await Quiz.findById(quizId).populate('course');
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    if (!canManageCourse(quiz.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can add questions' });
    }

    const question = new Question({
      quiz: quizId,
      text,
      options,
      correctAnswer: correctIndex,
      order: order ?? (await Question.countDocuments({ quiz: quizId })),
    });
    await question.save();

    quiz.totalQuestions = await Question.countDocuments({ quiz: quizId });
    await quiz.save();

    res.status(201).json({ message: 'Question added successfully', question });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- Instructor: update question ---
exports.updateQuestion = async (req, res) => {
  try {
    const { quizId, questionId } = req.params;
    const { text, options, correctAnswer, order } = req.body;

    const quiz = await Quiz.findById(quizId).populate('course');
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    if (!canManageCourse(quiz.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can update questions' });
    }

    const question = await Question.findOne({ _id: questionId, quiz: quizId });
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    if (text !== undefined) question.text = text;
    if (options !== undefined) {
      if (!Array.isArray(options) || options.length < 2) {
        return res.status(400).json({ error: 'At least two options are required' });
      }
      question.options = options;
    }
    if (correctAnswer !== undefined) {
      const correctIndex = typeof correctAnswer === 'number' ? correctAnswer : parseInt(correctAnswer, 10);
      const opts = question.options;
      if (isNaN(correctIndex) || correctIndex < 0 || correctIndex >= opts.length) {
        return res.status(400).json({ error: 'correctAnswer must be a valid option index' });
      }
      question.correctAnswer = correctIndex;
    }
    if (order !== undefined) question.order = order;
    await question.save();

    res.status(200).json({ message: 'Question updated successfully', question });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// --- Instructor: delete question ---
exports.deleteQuestion = async (req, res) => {
  try {
    const { quizId, questionId } = req.params;

    const quiz = await Quiz.findById(quizId).populate('course');
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    if (!canManageCourse(quiz.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can delete questions' });
    }

    const question = await Question.findOne({ _id: questionId, quiz: quizId });
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    await Question.findByIdAndDelete(questionId);
    quiz.totalQuestions = await Question.countDocuments({ quiz: quizId });
    await quiz.save();

    res.status(200).json({ message: 'Question deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
