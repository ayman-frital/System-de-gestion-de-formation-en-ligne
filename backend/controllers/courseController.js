const Course = require('../models/Course');
const Review = require('../models/Review');
const Category = require('../models/Category');
const Subcategory = require('../models/Subcategory');
const { canManageCourse } = require('../utils/courseAccess');

const CATEGORY_SUB_POPULATE = [
  { path: 'categoryId', select: 'name slug description icon' },
  { path: 'subcategoryId', select: 'name slug description categoryId' },
];

/** Query builder: chain on Course.find… */
function populateCategorySubcategory(query) {
  return query.populate(CATEGORY_SUB_POPULATE);
}

/** Mongoose document after save: populate returns a Promise in Mongoose 7+ */
async function populateCourseDocument(doc) {
  await doc.populate(CATEGORY_SUB_POPULATE);
  return doc;
}

exports.createCourse = async (req, res) => {
  try {
    const {
      title,
      description,
      categoryId,
      subcategoryId,
      category,
      subcategorySlug,
      level,
      price,
      thumbnail,
    } = req.body;

    const thumbnailTrimmed =
      thumbnail != null && String(thumbnail).trim() ? String(thumbnail).trim() : undefined;

    const course = new Course({
      title,
      description,
      categoryId: categoryId || undefined,
      subcategoryId: subcategoryId || undefined,
      category: category != null ? String(category).trim() || undefined : undefined,
      subcategorySlug: subcategorySlug != null ? String(subcategorySlug).trim() || undefined : undefined,
      level,
      price,
      thumbnail: thumbnailTrimmed,
      instructor: req.user.id,
    });

    await course.save();
    await populateCourseDocument(course);

    res.status(201).json({
      message: 'Course created successfully',
      course,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getInstructorCourses = async (req, res) => {
  try {
    let query = Course.find({ instructor: req.user.id })
      .populate('instructor', 'name email')
      .select('-students')
      .sort({ updatedAt: -1 });
    query = populateCategorySubcategory(query);
    const courses = await query;
    res.status(200).json({ courses });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAdminCourses = async (req, res) => {
  try {
    let query = Course.find()
      .populate('instructor', 'name email')
      .select('-students')
      .sort({ updatedAt: -1 });
    query = populateCategorySubcategory(query);
    const courses = await query;
    res.status(200).json({ courses });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllCourses = async (req, res) => {
  try {
    const { search, category, subcategory, level, price } = req.query;
    const filter = { isPublished: true };

    if (category && String(category).trim()) {
      const catSlug = String(category).trim().toLowerCase();
      const catDoc = await Category.findOne({ slug: catSlug }).select('_id').lean();
      if (catDoc) {
        filter.categoryId = catDoc._id;
      } else if (require('mongoose').Types.ObjectId.isValid(category)) {
        filter.categoryId = category;
      } else {
        filter.category = new RegExp(category, 'i');
      }
    }
    if (subcategory && String(subcategory).trim()) {
      const subSlug = String(subcategory).trim().toLowerCase();
      const subDoc = await Subcategory.findOne({ slug: subSlug }).select('_id').lean();
      if (subDoc) filter.subcategoryId = subDoc._id;
    }
    if (level && ['beginner', 'intermediate', 'advanced'].includes(level)) filter.level = level;
    if (price === 'free') filter.price = { $in: [0, null, undefined] };
    if (search && String(search).trim()) {
      const term = String(search).trim();
      filter.$or = [
        { title: new RegExp(term, 'i') },
        { description: new RegExp(term, 'i') },
        { category: new RegExp(term, 'i') },
      ];
    }

    let query = Course.find(filter)
      .populate('instructor', 'name email')
      .select('-students')
      .sort({ updatedAt: -1 });
    query = populateCategorySubcategory(query);
    const courses = await query;

    const courseIds = courses.map((c) => c._id);
    const reviewStats = await Review.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', averageRating: { $avg: '$rating' }, totalReviews: { $sum: 1 } } },
    ]);
    const statsMap = Object.fromEntries(reviewStats.map((s) => [s._id.toString(), { averageRating: s.averageRating, totalReviews: s.totalReviews }]));

    const coursesWithStats = courses.map((c) => {
      const stats = statsMap[c._id.toString()];
      return {
        ...c.toObject(),
        averageRating: stats?.averageRating ?? null,
        totalReviews: stats?.totalReviews ?? 0,
      };
    });

    res.status(200).json({ courses: coursesWithStats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    let query = Course.findById(req.params.id)
      .populate('instructor', 'name email')
      .populate('students', 'name email');
    query = populateCategorySubcategory(query);
    const course = await query;

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (!course.isPublished && !canManageCourse(course, req.user)) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.status(200).json({ course });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Verify authorization - instructor can update own course, admin can update any (e.g. publish)
    const isAdmin = req.user.role === 'admin';
    if (!isAdmin && course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can update this course' });
    }

    // Update allowed fields
    const allowedUpdates = [
      'title',
      'description',
      'categoryId',
      'subcategoryId',
      'category',
      'subcategorySlug',
      'level',
      'price',
      'thumbnail',
      'isPublished',
    ];
    const updateData = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    if (updateData.thumbnail !== undefined) {
      const t = updateData.thumbnail;
      updateData.thumbnail = t != null && String(t).trim() ? String(t).trim() : null;
    }

    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    const populatedCourse = await populateCategorySubcategory(Course.findById(updatedCourse._id)).exec();

    res.status(200).json({
      message: 'Course updated successfully',
      course: populatedCourse || updatedCourse,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (!canManageCourse(course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can delete this course' });
    }

    await Course.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
