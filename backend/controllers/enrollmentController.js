const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Certificate = require('../models/Certificate');
const { canManageCourse } = require('../utils/courseAccess');

exports.enrollCourse = async (req, res) => {
  try {
    const { courseId } = req.body;

    // Validate input
    if (!courseId) {
      return res.status(400).json({ error: 'Please provide courseId' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (!course.isPublished) {
      return res.status(400).json({ error: 'This course is not open for enrollment yet' });
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      user: req.user.id,
      course: courseId,
    });

    if (existingEnrollment) {
      return res.status(400).json({ error: 'You are already enrolled in this course' });
    }

    // Create enrollment
    const enrollment = new Enrollment({
      user: req.user.id,
      course: courseId,
    });

    await enrollment.save();

    // Add student to course if not already there
    if (!course.students.includes(req.user.id)) {
      course.students.push(req.user.id);
      await course.save();
    }

    res.status(201).json({
      message: 'Successfully enrolled in course',
      enrollment: await enrollment.populate([
        { path: 'course', select: 'title description category price' },
        { path: 'user', select: 'name email' },
      ]),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMyEnrolledCourses = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ user: req.user.id })
      .populate({
        path: 'course',
        select: 'title description category level price thumbnail instructor isPublished',
        populate: {
          path: 'instructor',
          select: 'name email',
        },
      })
      .sort({ lastAccessedAt: -1, createdAt: -1 });

    res.status(200).json({ enrollments });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { progress, completed } = req.body;

    // Validate input
    if (progress === undefined || progress < 0 || progress > 100) {
      return res.status(400).json({ error: 'Please provide valid progress (0-100)' });
    }

    // Find enrollment
    const enrollment = await Enrollment.findOne({
      user: req.user.id,
      course: courseId,
    });

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }

    // Update progress
    enrollment.progress = progress;
    enrollment.lastAccessedAt = new Date();

    const wasCompleted = enrollment.completed;
    // Mark as completed if progress is 100
    if (progress === 100 || completed === true) {
      enrollment.completed = true;
      enrollment.completedAt = new Date();
    } else {
      enrollment.completed = false;
      enrollment.completedAt = null;
    }

    await enrollment.save();

    // Issue certificate when course is first marked completed
    if (enrollment.completed && !wasCompleted) {
      await Certificate.findOneAndUpdate(
        { user: req.user.id, course: courseId },
        { issuedAt: new Date() },
        { upsert: true, new: true }
      );
    }

    res.status(200).json({
      message: 'Progress updated successfully',
      enrollment: await enrollment.populate([
        { path: 'course', select: 'title' },
        { path: 'user', select: 'name' },
      ]),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getEnrollmentDetails = async (req, res) => {
  try {
    const { courseId } = req.params;

    const enrollment = await Enrollment.findOne({
      user: req.user.id,
      course: courseId,
    }).populate([
      { path: 'course', select: 'title description category' },
      { path: 'user', select: 'name email' },
    ]);

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }

    res.status(200).json({ enrollment });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getEnrollees = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Verify course exists and user is instructor
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (!canManageCourse(course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can view enrollees' });
    }

    // Get all enrollments for the course
    const enrollments = await Enrollment.find({ course: courseId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      courseTitle: course.title,
      totalEnrollees: enrollments.length,
      enrollments,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.unenrollCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Find and delete enrollment
    const enrollment = await Enrollment.findOneAndDelete({
      user: req.user.id,
      course: courseId,
    });

    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment not found' });
    }

    // Remove student from course
    const course = await Course.findById(courseId);
    if (course) {
      course.students = course.students.filter(
        (studentId) => studentId.toString() !== req.user.id
      );
      await course.save();
    }

    res.status(200).json({ message: 'Successfully unenrolled from course' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
