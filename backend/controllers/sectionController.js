const Section = require('../models/Section');
const Course = require('../models/Course');

exports.createSection = async (req, res) => {
  try {
    const { courseId, title, description, order } = req.body;

    // Validate input
    if (!courseId || !title) {
      return res.status(400).json({ error: 'Please provide courseId and title' });
    }

    // Verify course exists and user is instructor
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can create sections' });
    }

    // Create section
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

    const sections = await Section.find({ course: courseId }).sort({ order: 1 });

    if (!sections) {
      return res.status(404).json({ error: 'Sections not found' });
    }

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

    // Verify authorization
    if (section.course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can update sections' });
    }

    // Update section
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

    // Verify authorization
    if (section.course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can delete sections' });
    }

    await Section.findByIdAndDelete(sectionId);

    res.status(200).json({ message: 'Section deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
