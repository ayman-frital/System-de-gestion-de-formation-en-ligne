const Review = require('../models/Review');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { hasPaidAccess, getAccessDeniedMessage } = require('../utils/enrollmentAccess');

// Create or update review (students who are/were enrolled can review)
exports.createOrUpdateReview = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { rating, comment } = req.body;
    const userId = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Please provide a rating between 1 and 5' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Allow review if user is or was enrolled (optional: could require completion)
    const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
    if (!hasPaidAccess(enrollment, course)) {
      return res.status(403).json({ error: getAccessDeniedMessage(course) });
    }

    const review = await Review.findOneAndUpdate(
      { user: userId, course: courseId },
      { rating: Number(rating), comment: comment || '' },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'name');

    res.status(200).json({
      message: review.createdAt === review.updatedAt ? 'Review submitted' : 'Review updated',
      review: {
        _id: review._id,
        user: review.user,
        course: review.course,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error creating/updating review:', error);
    res.status(500).json({ error: 'Failed to save review' });
  }
};

// Get reviews for a course (public for published courses)
exports.getReviewsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const reviews = await Review.find({ course: courseId })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    const stats = reviews.length
      ? {
          averageRating: reviews.reduce((s, r) => s + r.rating, 0) / reviews.length,
          totalReviews: reviews.length,
          distribution: [1, 2, 3, 4, 5].map((star) => ({
            star,
            count: reviews.filter((r) => r.rating === star).length,
          })),
        }
      : { averageRating: 0, totalReviews: 0, distribution: [1, 2, 3, 4, 5].map((star) => ({ star, count: 0 })) };

    res.json({
      courseId,
      stats,
      reviews: reviews.map((r) => ({
        _id: r._id,
        user: r.user,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
};

// Get current user's review for a course
exports.getMyReview = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const review = await Review.findOne({ user: userId, course: courseId });
    if (!review) {
      return res.status(404).json({ error: 'You have not reviewed this course' });
    }

    res.json({
      _id: review._id,
      course: review.course,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    });
  } catch (error) {
    console.error('Error fetching review:', error);
    res.status(500).json({ error: 'Failed to fetch review' });
  }
};
