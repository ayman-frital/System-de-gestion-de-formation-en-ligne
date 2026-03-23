const Lesson = require('../models/Lesson');
const Section = require('../models/Section');
const Course = require('../models/Course');
const { canManageCourse } = require('../utils/courseAccess');

function stripVideoUrl(lessonDoc) {
  const obj = lessonDoc.toObject ? lessonDoc.toObject() : { ...lessonDoc };
  delete obj.videoUrl;
  return obj;
}

exports.createLesson = async (req, res) => {
  try {
    const { sectionId, title, description, videoUrl, duration, order, isPublished, thumbnail } = req.body;

    if (!sectionId || !title || !videoUrl) {
      return res.status(400).json({ error: 'Please provide sectionId, title, and videoUrl' });
    }

    const section = await Section.findById(sectionId).populate('course');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    if (!canManageCourse(section.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can create lessons' });
    }

    // When omitted, default to published so new lessons appear on the public curriculum.
    // Instructors may set isPublished: false for drafts.
    const isPublishedResolved = typeof isPublished === 'boolean' ? isPublished : true;

    const lesson = new Lesson({
      section: sectionId,
      title,
      description,
      videoUrl,
      duration: duration || 0,
      order: order || 0,
      isPublished: isPublishedResolved,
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

    const section = await Section.findById(sectionId).populate('course');
    if (!section) {
      return res.status(404).json({ error: 'Section not found' });
    }

    const course = section.course;
    const user = req.user;

    if (!canManageCourse(course, user)) {
      if (!course.isPublished) {
        return res.status(404).json({ error: 'Section not found' });
      }
      const lessons = await Lesson.find({ section: sectionId, isPublished: true }).sort({ order: 1 });
      const safe = lessons.map((l) => stripVideoUrl(l));
      return res.status(200).json({ lessons: safe });
    }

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

    const course = lesson.section.course;
    const user = req.user;

    if (!canManageCourse(course, user)) {
      if (!course.isPublished || !lesson.isPublished) {
        return res.status(404).json({ error: 'Lesson not found' });
      }
      return res.status(200).json({ lesson: stripVideoUrl(lesson) });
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

    if (!canManageCourse(lesson.section.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can update lessons' });
    }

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

    if (!canManageCourse(lesson.section.course, req.user)) {
      return res.status(403).json({ error: 'Only the course instructor or an admin can delete lessons' });
    }

    await Lesson.findByIdAndDelete(lessonId);

    res.status(200).json({ message: 'Lesson deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
