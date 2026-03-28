const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Certificate = require('../models/Certificate');
const { canManageCourse } = require('../utils/courseAccess');
const {
  SUPPORTED_PAYMENT_METHODS,
  isPaidCourse,
  normalizePaymentMethod,
  isSupportedPaymentMethod,
  hasPaidAccess,
  getAccessDeniedMessage,
} = require('../utils/enrollmentAccess');

function buildMockCheckoutUrl({ paymentMethod, courseId, enrollmentId }) {
  const provider = paymentMethod.toLowerCase();
  const base = provider === 'paypal' ? 'https://www.paypal.com/checkoutnow' : 'https://cmi.co.ma/payment';
  return `${base}?course=${courseId}&enrollment=${enrollmentId}`;
}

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

    const existingEnrollment = await Enrollment.findOne({
      user: req.user.id,
      course: courseId,
    });

    if (existingEnrollment && hasPaidAccess(existingEnrollment, course)) {
      return res.status(400).json({ error: 'You are already enrolled in this course' });
    }

    if (isPaidCourse(course)) {
      return res.status(402).json({
        error: 'This course requires payment before enrollment is activated.',
        paymentRequired: true,
        supportedPaymentMethods: SUPPORTED_PAYMENT_METHODS,
      });
    }

    const enrollment = new Enrollment({
      user: req.user.id,
      course: courseId,
      paymentStatus: 'free',
      paymentMethod: 'FREE',
      paidAt: new Date(),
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

exports.getPaymentMethods = async (_req, res) => {
  res.status(200).json({ methods: SUPPORTED_PAYMENT_METHODS });
};

exports.startCheckout = async (req, res) => {
  try {
    const { courseId, paymentMethod } = req.body || {};
    if (!courseId) {
      return res.status(400).json({ error: 'Please provide courseId' });
    }

    const normalizedMethod = normalizePaymentMethod(paymentMethod);
    if (!isSupportedPaymentMethod(normalizedMethod)) {
      return res.status(400).json({
        error: `Please provide a valid paymentMethod: ${SUPPORTED_PAYMENT_METHODS.join(', ')}`,
      });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (!course.isPublished) {
      return res.status(400).json({ error: 'This course is not open for enrollment yet' });
    }
    if (!isPaidCourse(course)) {
      return res.status(400).json({ error: 'This course is free. Use regular enrollment.' });
    }

    let enrollment = await Enrollment.findOne({ user: req.user.id, course: courseId });
    if (enrollment && hasPaidAccess(enrollment, course)) {
      return res.status(400).json({ error: 'You are already enrolled in this course' });
    }

    if (!enrollment) {
      enrollment = new Enrollment({
        user: req.user.id,
        course: courseId,
        paymentStatus: 'pending',
        paymentMethod: normalizedMethod,
      });
    } else {
      enrollment.paymentStatus = 'pending';
      enrollment.paymentMethod = normalizedMethod;
      enrollment.paymentReference = null;
      enrollment.paidAt = null;
    }

    await enrollment.save();

    res.status(200).json({
      message: 'Checkout started. Complete your payment then confirm it.',
      payment: {
        courseId,
        enrollmentId: enrollment._id,
        paymentMethod: normalizedMethod,
        amount: Number(course.price) || 0,
        currency: 'MAD',
        checkoutUrl: buildMockCheckoutUrl({
          paymentMethod: normalizedMethod,
          courseId,
          enrollmentId: enrollment._id,
        }),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.confirmCheckout = async (req, res) => {
  try {
    const { courseId, paymentMethod, transactionId } = req.body || {};

    if (!courseId) {
      return res.status(400).json({ error: 'Please provide courseId' });
    }
    const normalizedMethod = normalizePaymentMethod(paymentMethod);
    if (!isSupportedPaymentMethod(normalizedMethod)) {
      return res.status(400).json({
        error: `Please provide a valid paymentMethod: ${SUPPORTED_PAYMENT_METHODS.join(', ')}`,
      });
    }
    if (!transactionId || String(transactionId).trim().length < 3) {
      return res.status(400).json({ error: 'Please provide a valid transactionId' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (!isPaidCourse(course)) {
      return res.status(400).json({ error: 'This course is free. No payment confirmation required.' });
    }

    const enrollment = await Enrollment.findOne({ user: req.user.id, course: courseId });
    if (!enrollment) {
      return res.status(404).json({ error: 'Checkout not found. Start checkout first.' });
    }

    enrollment.paymentStatus = 'paid';
    enrollment.paymentMethod = normalizedMethod;
    enrollment.paymentReference = String(transactionId).trim();
    enrollment.paidAt = new Date();
    await enrollment.save();

    if (!course.students.includes(req.user.id)) {
      course.students.push(req.user.id);
      await course.save();
    }

    res.status(200).json({
      message: 'Payment confirmed. Enrollment is now active.',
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

    const accessibleEnrollments = enrollments.filter(
      (enrollment) => enrollment.course && hasPaidAccess(enrollment, enrollment.course)
    );

    res.status(200).json({ enrollments: accessibleEnrollments });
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
    const course = await Course.findById(courseId).select('_id price');
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const enrollment = await Enrollment.findOne({
      user: req.user.id,
      course: courseId,
    });

    if (!hasPaidAccess(enrollment, course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(course) });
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
    if (!hasPaidAccess(enrollment, enrollment.course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(enrollment.course) });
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

    const visibleEnrollments = enrollments.filter((enrollment) => hasPaidAccess(enrollment, course));

    res.status(200).json({
      courseTitle: course.title,
      totalEnrollees: visibleEnrollments.length,
      enrollments: visibleEnrollments,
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
