const Lesson = require('../models/Lesson');
const Section = require('../models/Section');
const Course = require('../models/Course');

exports.createLesson = async (req, res) => {
  try {
    const { sectionId, title, description, videoUrl, duration, order, isPublished, thumbnail } = req.body;

    // Validate input
    if (!sectionId || !title || !videoUrl) {
      return res.status(400).json({ error: 'Please provide sectionId, title, and videoUrl' });
    }

    // Verify section exists and user is instructor
    const section = await Section.findById(sectionId).populate('course');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    if (section.course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can create lessons' });
    }

    // Create lesson
    const lesson = new Lesson({
      section: sectionId,
      title,
      description,
      videoUrl,
      duration: duration || 0,
      order: order || 0,
      isPublished: isPublished || false,
      thumbnail,
    });

    await lesson.save();

    res.status(201).json({
      message: 'Lesson created successfully',
      lesson,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLessonsBySection = async (req, res) => {
  try {
    const { sectionId } = req.params;

    const lessons = await Lesson.find({ section: sectionId }).sort({ order: 1 });

    res.status(200).json({ lessons });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLessonById = async (req, res) => {
  try {
    const { lessonId } = req.params;

    const lesson = await Lesson.findById(lessonId).populate({
      path: 'section',
      populate: { path: 'course' },
    });

    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    res.status(200).json({ lesson });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateLesson = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { title, description, videoUrl, duration, order, isPublished, thumbnail } = req.body;

    const lesson = await Lesson.findById(lessonId).populate({
      path: 'section',
      populate: { path: 'course' },
    });

    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    // Verify authorization
    if (lesson.section.course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can update lessons' });
    }

    // Update lesson
    if (title) lesson.title = title;
    if (description !== undefined) lesson.description = description;
    if (videoUrl) lesson.videoUrl = videoUrl;
    if (duration !== undefined) lesson.duration = duration;
    if (order !== undefined) lesson.order = order;
    if (isPublished !== undefined) lesson.isPublished = isPublished;
    if (thumbnail !== undefined) lesson.thumbnail = thumbnail;

    await lesson.save();

    res.status(200).json({
      message: 'Lesson updated successfully',
      lesson,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteLesson = async (req, res) => {
  try {
    const { lessonId } = req.params;

    const lesson = await Lesson.findById(lessonId).populate({
      path: 'section',
      populate: { path: 'course' },
    });

    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }

    // Verify authorization
    if (lesson.section.course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only the course instructor can delete lessons' });
    }

    await Lesson.findByIdAndDelete(lessonId);

    res.status(200).json({ message: 'Lesson deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
