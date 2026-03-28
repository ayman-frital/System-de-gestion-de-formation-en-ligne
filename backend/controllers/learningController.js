const Lesson = require('../models/Lesson');
const Section = require('../models/Section');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const LessonProgress = require('../models/LessonProgress');
const Certificate = require('../models/Certificate');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const QuizAttempt = require('../models/QuizAttempt');
const { hasPaidAccess, getAccessDeniedMessage } = require('../utils/enrollmentAccess');

function isEnrollmentAccessible(enrollment, course) {
  return hasPaidAccess(enrollment, course);
}

// Get all lessons in a course with section structure (for enrolled students)
exports.getLessonsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Check if student is enrolled
    const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
    if (!isEnrollmentAccessible(enrollment, course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(course) });
    }

    // Get all sections and lessons
    const sections = await Section.find({ course: courseId }).sort({ order: 1 });

    if (sections.length === 0) {
      return res.json({
        course: {
          _id: course._id,
          title: course.title,
          description: course.description
        },
        sections: []
      });
    }

    // Get lesson progress for all lessons in course
    const sectionLessons = await Promise.all(
      sections.map(async (section) => {
        const lessons = await Lesson.find({ section: section._id, isPublished: true }).sort({ order: 1 });

        // Get progress for each lesson
        const lessonsWithProgress = await Promise.all(
          lessons.map(async (lesson) => {
            const progress = await LessonProgress.findOne({
              user: userId,
              lesson: lesson._id
            });

            return {
              _id: lesson._id,
              section: lesson.section,
              title: lesson.title,
              videoUrl: lesson.videoUrl,
              duration: lesson.duration,
              order: lesson.order,
              description: lesson.description,
              thumbnail: lesson.thumbnail,
              isPublished: lesson.isPublished,
              completed: progress ? progress.completed : false,
              watchedDuration: progress ? progress.watchedDuration : 0,
              completedAt: progress ? progress.completedAt : null,
              lastWatchedAt: progress ? progress.lastWatchedAt : null
            };
          })
        );

        return {
          _id: section._id,
          title: section.title,
          description: section.description,
          order: section.order,
          lessons: lessonsWithProgress
        };
      })
    );

    // Calculate total progress
    const allLessons = sectionLessons.flatMap(s => s.lessons);
    const completedLessons = allLessons.filter(l => l.completed).length;
    const totalLessons = allLessons.length;
    const courseProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    res.json({
      course: {
        _id: course._id,
        title: course.title,
        description: course.description,
        instructor: course.instructor,
        category: course.category
      },
      enrollment: {
        enrolledAt: enrollment.createdAt,
        currentEnrollmentProgress: enrollment.progress
      },
      progress: {
        completedLessons,
        totalLessons,
        percentageComplete: courseProgress
      },
      sections: sectionLessons
    });
  } catch (error) {
    console.error('Error fetching lessons:', error);
    res.status(500).json({ error: 'Failed to fetch lessons' });
  }
};

// Get single lesson details with video player info
exports.getLessonDetails = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const userId = req.user.id;

    // Get lesson with section and course info
    const lesson = await Lesson.findById(lessonId).populate({
      path: 'section',
      populate: {
        path: 'course'
      }
    });

    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    if (!lesson.isPublished) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    const enrollment = await Enrollment.findOne({
      user: userId,
      course: lesson.section.course._id
    });

    if (!isEnrollmentAccessible(enrollment, lesson.section.course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(lesson.section.course) });
    }

    let progress = await LessonProgress.findOne({ user: userId, lesson: lessonId });

    // Create progress record if it doesn't exist
    if (!progress) {
      progress = new LessonProgress({
        user: userId,
        lesson: lessonId,
        completed: false,
        watchedDuration: 0
      });
      await progress.save();
    }

    // Get next lesson
    const nextLesson = await Lesson.findOne({
      section: lesson.section._id,
      order: { $gt: lesson.order }
    }).sort({ order: 1 });

    // Get previous lesson
    const previousLesson = await Lesson.findOne({
      section: lesson.section._id,
      order: { $lt: lesson.order }
    }).sort({ order: -1 });

    res.json({
      lesson: {
        _id: lesson._id,
        title: lesson.title,
        description: lesson.description,
        videoUrl: lesson.videoUrl,
        duration: lesson.duration,
        thumbnail: lesson.thumbnail,
        order: lesson.order,
        isPublished: lesson.isPublished
      },
      course: {
        _id: lesson.section.course._id,
        title: lesson.section.course.title
      },
      section: {
        _id: lesson.section._id,
        title: lesson.section.title
      },
      progress: {
        completed: progress.completed,
        completedAt: progress.completedAt,
        watchedDuration: progress.watchedDuration,
        lastWatchedAt: progress.lastWatchedAt
      },
      navigation: {
        nextLesson: nextLesson ? {
          _id: nextLesson._id,
          title: nextLesson.title,
          order: nextLesson.order
        } : null,
        previousLesson: previousLesson ? {
          _id: previousLesson._id,
          title: previousLesson.title,
          order: previousLesson.order
        } : null
      }
    });
  } catch (error) {
    console.error('Error fetching lesson details:', error);
    res.status(500).json({ error: 'Failed to fetch lesson details' });
  }
};

// Mark lesson as completed
exports.markLessonCompleted = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { watchedDuration } = req.body;
    const userId = req.user.id;

    // Get lesson with course info
    const lesson = await Lesson.findById(lessonId).populate({
      path: 'section',
      populate: { path: 'course' }
    });

    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    if (!lesson.isPublished) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    const enrollment = await Enrollment.findOne({
      user: userId,
      course: lesson.section.course._id
    });

    if (!isEnrollmentAccessible(enrollment, lesson.section.course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(lesson.section.course) });
    }

    let progress = await LessonProgress.findOne({ user: userId, lesson: lessonId });

    if (!progress) {
      progress = new LessonProgress({
        user: userId,
        lesson: lessonId
      });
    }

    progress.completed = true;
    progress.completedAt = new Date();
    progress.lastWatchedAt = new Date();
    
    if (watchedDuration !== undefined) {
      const cap = lesson.duration != null && lesson.duration > 0 ? lesson.duration : Number.MAX_SAFE_INTEGER;
      progress.watchedDuration = Math.min(watchedDuration, cap);
    } else {
      progress.watchedDuration = lesson.duration || 0;
    }

    await progress.save();

    // Calculate course progress based on completed lessons
    const allLessonsInCourse = await Lesson.find({
      section: {
        $in: await Section.find({ course: lesson.section.course._id }).select('_id')
      },
      isPublished: true
    });

    const completedCount = await LessonProgress.countDocuments({
      user: userId,
      lesson: { $in: allLessonsInCourse.map(l => l._id) },
      completed: true
    });

    const courseProgress = allLessonsInCourse.length > 0
      ? Math.round((completedCount / allLessonsInCourse.length) * 100)
      : 0;

    // Update enrollment progress
    await Enrollment.findByIdAndUpdate(
      enrollment._id,
      {
        progress: courseProgress,
        lastAccessedAt: new Date()
      },
      { new: true }
    );

    // Check if course is fully completed
    if (courseProgress === 100 && !enrollment.completed) {
      await Enrollment.findByIdAndUpdate(
        enrollment._id,
        {
          completed: true,
          completedAt: new Date()
        },
        { new: true }
      );
      // Issue certificate (one per user per course)
      await Certificate.findOneAndUpdate(
        { user: userId, course: lesson.section.course._id },
        { issuedAt: new Date() },
        { upsert: true, new: true }
      );
    }

    res.json({
      message: 'Lesson marked as completed',
      progress: {
        _id: progress._id,
        lesson: progress.lesson,
        completed: progress.completed,
        completedAt: progress.completedAt,
        watchedDuration: progress.watchedDuration,
        lastWatchedAt: progress.lastWatchedAt
      },
      courseProgress: {
        currentProgress: courseProgress,
        completedLessons: completedCount,
        totalLessons: allLessonsInCourse.length
      }
    });
  } catch (error) {
    console.error('Error marking lesson completed:', error);
    res.status(500).json({ error: 'Failed to mark lesson completed' });
  }
};

// Update watched duration (keep-alive for video playback). watchedDuration is in seconds (HTML5 video currentTime).
exports.updateWatchedDuration = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { watchedDuration } = req.body;
    const userId = req.user.id;

    if (watchedDuration === undefined || watchedDuration < 0) {
      return res.status(400).json({ error: 'Please provide valid watchedDuration (seconds, >= 0)' });
    }

    // Get lesson
    const lesson = await Lesson.findById(lessonId).populate({
      path: 'section',
      populate: { path: 'course' }
    });

    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    if (!lesson.isPublished) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    const enrollment = await Enrollment.findOne({
      user: userId,
      course: lesson.section.course._id
    });

    if (!isEnrollmentAccessible(enrollment, lesson.section.course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(lesson.section.course) });
    }

    let progress = await LessonProgress.findOne({ user: userId, lesson: lessonId });

    const cap = lesson.duration != null && lesson.duration > 0 ? lesson.duration : Number.MAX_SAFE_INTEGER;
    if (!progress) {
      progress = new LessonProgress({
        user: userId,
        lesson: lessonId,
        watchedDuration: Math.min(watchedDuration, cap),
        lastWatchedAt: new Date()
      });
    } else {
      progress.watchedDuration = Math.min(watchedDuration, cap);
      progress.lastWatchedAt = new Date();
    }

    await progress.save();

    res.json({
      message: 'Watch duration updated',
      progress: {
        watchedDuration: progress.watchedDuration,
        lastWatchedAt: progress.lastWatchedAt,
        lessonDuration: lesson.duration
      }
    });
  } catch (error) {
    console.error('Error updating watched duration:', error);
    res.status(500).json({ error: 'Failed to update watched duration' });
  }
};

// Get lesson progress
exports.getLessonProgress = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const userId = req.user.id;

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    const progress = await LessonProgress.findOne({ user: userId, lesson: lessonId });

    if (!progress) {
      return res.json({
        lessonId,
        completed: false,
        watchedDuration: 0,
        completedAt: null
      });
    }

    res.json({
      lessonId: progress.lesson,
      completed: progress.completed,
      watchedDuration: progress.watchedDuration,
      completedAt: progress.completedAt,
      lastWatchedAt: progress.lastWatchedAt
    });
  } catch (error) {
    console.error('Error fetching lesson progress:', error);
    res.status(500).json({ error: 'Failed to fetch lesson progress' });
  }
};

// Get all completed lessons for a course
exports.getCompletedLessons = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    // Check enrollment
    const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
    const course = await Course.findById(courseId).select('_id price');
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (!isEnrollmentAccessible(enrollment, course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(course) });
    }

    // Get all lessons in course
    const sections = await Section.find({ course: courseId }).select('_id');
    const lessons = await Lesson.find({ section: { $in: sections.map(s => s._id) }, isPublished: true });

    // Get completed lessons
    const completedLessons = await LessonProgress.find({
      user: userId,
      lesson: { $in: lessons.map(l => l._id) },
      completed: true
    }).populate('lesson');

    res.json({
      courseId,
      totalLessons: lessons.length,
      completedCount: completedLessons.length,
      completedLessons: completedLessons.map(lp => ({
        _id: lp.lesson._id,
        title: lp.lesson.title,
        watchedDuration: lp.watchedDuration,
        completedAt: lp.completedAt
      }))
    });
  } catch (error) {
    console.error('Error fetching completed lessons:', error);
    res.status(500).json({ error: 'Failed to fetch completed lessons' });
  }
};

// --- Student: get quiz for a course (enrolled; questions without correctAnswer) ---
exports.getQuizForCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
    if (!isEnrollmentAccessible(enrollment, course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(course) });
    }

    const quiz = await Quiz.findOne({ course: courseId, isPublished: true });
    if (!quiz) {
      return res.status(404).json({ error: 'No published quiz for this course' });
    }

    const questions = await Question.find({ quiz: quiz._id }).sort({ order: 1 });
    const questionsForStudent = questions.map((q) => ({
      _id: q._id,
      text: q.text,
      options: q.options,
      order: q.order,
    }));

    res.json({
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        passingScore: quiz.passingScore,
        totalQuestions: quiz.totalQuestions,
        timeLimit: quiz.timeLimit,
      },
      questions: questionsForStudent,
    });
  } catch (error) {
    console.error('Error fetching quiz:', error);
    res.status(500).json({ error: 'Failed to fetch quiz' });
  }
};

// --- Student: submit quiz answers and get score/result ---
exports.submitQuiz = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { answers } = req.body;
    const userId = req.user.id;

    if (!Array.isArray(answers)) {
      return res.status(400).json({ error: 'Please provide an array of answers' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
    if (!isEnrollmentAccessible(enrollment, course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(course) });
    }

    const quiz = await Quiz.findOne({ course: courseId, isPublished: true });
    if (!quiz) {
      return res.status(404).json({ error: 'No published quiz for this course' });
    }

    const questions = await Question.find({ quiz: quiz._id });
    const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

    let correctCount = 0;
    const normalizedAnswers = answers.map((a) => {
      const q = questionMap.get(a.questionId?.toString?.() || a.question?.toString?.());
      const selectedIndex = typeof a.selectedIndex === 'number' ? a.selectedIndex : parseInt(a.selectedIndex, 10);
      if (q && !isNaN(selectedIndex) && selectedIndex >= 0 && selectedIndex < q.options.length) {
        if (selectedIndex === q.correctAnswer) correctCount++;
        return { question: q._id, selectedIndex };
      }
      return null;
    }).filter(Boolean);

    const totalQuestions = questions.length;
    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const passed = score >= quiz.passingScore;

    const attempt = new QuizAttempt({
      user: userId,
      quiz: quiz._id,
      answers: normalizedAnswers,
      score,
      totalQuestions,
      correctCount,
      passed,
    });
    await attempt.save();

    const questionResults = questions.map((q) => {
      const a = normalizedAnswers.find((x) => x.question && x.question.toString() === q._id.toString());
      const selectedIndex = a ? a.selectedIndex : -1;
      const correct = selectedIndex === q.correctAnswer;
      return {
        questionId: q._id,
        text: q.text,
        options: q.options,
        selectedIndex,
        correctIndex: q.correctAnswer,
        correct,
      };
    });

    res.status(201).json({
      message: 'Quiz submitted successfully',
      result: {
        attemptId: attempt._id,
        score,
        totalQuestions,
        correctCount,
        passed,
        passingScore: quiz.passingScore,
        submittedAt: attempt.submittedAt,
        questionResults,
      },
    });
  } catch (error) {
    console.error('Error submitting quiz:', error);
    res.status(500).json({ error: 'Failed to submit quiz' });
  }
};

// --- Student: get latest quiz attempt/result for a course ---
exports.getQuizResult = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
    if (!isEnrollmentAccessible(enrollment, course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(course) });
    }

    const quiz = await Quiz.findOne({ course: courseId });
    if (!quiz) {
      return res.status(404).json({ error: 'No quiz for this course' });
    }

    const attempt = await QuizAttempt.findOne({ user: userId, quiz: quiz._id })
      .sort({ submittedAt: -1 })
      .limit(1)
      .lean();

    if (!attempt) {
      return res.status(404).json({ error: 'No quiz attempt found. Take the quiz first.' });
    }

    res.json({
      result: {
        attemptId: attempt._id,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        correctCount: attempt.correctCount,
        passed: attempt.passed,
        passingScore: quiz.passingScore,
        submittedAt: attempt.submittedAt,
      },
    });
  } catch (error) {
    console.error('Error fetching quiz result:', error);
    res.status(500).json({ error: 'Failed to fetch quiz result' });
  }
};
