const Course = require('../models/Course');

exports.createCourse = async (req, res) => {
  try {
    const { title, description, category, subcategorySlug, level, price, thumbnail } = req.body;

    const course = new Course({
      title,
      description,
      category,
      subcategorySlug: subcategorySlug || undefined,
      level,
      price,
      thumbnail: thumbnail || undefined,
      instructor: req.user.id,
    });

    await course.save();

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
    const courses = await Course.find({ instructor: req.user.id })
      .populate('instructor', 'name email')
      .select('-students')
      .sort({ updatedAt: -1 });

    res.status(200).json({ courses });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find({ isPublished: true })
      .populate('instructor', 'name email')
      .select('-students');

    res.status(200).json({ courses });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email')
      .populate('students', 'name email');

    if (!course) {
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

    // Verify authorization - only instructor can update their course
    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can update this course' });
    }

    // Update allowed fields
    const allowedUpdates = [
      'title',
      'description',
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

    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Course updated successfully',
      course: updatedCourse,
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

    // Verify authorization - only instructor can delete their course
    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can delete this course' });
    }

    await Course.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
