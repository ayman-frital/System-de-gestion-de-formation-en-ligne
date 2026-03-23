const Section = require('../models/Section');
const Course = require('../models/Course');
const { canManageCourse } = require('../utils/courseAccess');

exports.createSection = async (req, res) => {
  try {
    const { courseId, title, description, order } = req.body;

    if (!courseId || !title) {
      return res.status(400).json({ error: 'Please provide courseId and title' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (!canManageCourse(course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can create sections' });
    }

    const section = new Section({
      course: courseId,
      title,
      description,
      order: order || 0,
    });

    await section.save();

    res.status(201).json({
      message: 'Section created successfully',
      section,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSectionsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (!canManageCourse(course, req.user) && !course.isPublished) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const sections = await Section.find({ course: courseId }).sort({ order: 1 });

    res.status(200).json({ sections });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateSection = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { title, description, order } = req.body;

    const section = await Section.findById(sectionId).populate('course');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    if (!canManageCourse(section.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can update sections' });
    }

    if (title) section.title = title;
    if (description !== undefined) section.description = description;
    if (order !== undefined) section.order = order;

    await section.save();

    res.status(200).json({
      message: 'Section updated successfully',
      section,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteSection = async (req, res) => {
  try {
    const { sectionId } = req.params;

    const section = await Section.findById(sectionId).populate('course');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    if (!canManageCourse(section.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can delete sections' });
    }

    await Section.findByIdAndDelete(sectionId);

    res.status(200).json({ message: 'Section deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
