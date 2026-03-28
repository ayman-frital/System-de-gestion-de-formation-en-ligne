const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const CourseDiscussionThread = require('../models/CourseDiscussionThread');
const CourseDiscussionReply = require('../models/CourseDiscussionReply');
const { hasPaidAccess, getAccessDeniedMessage } = require('../utils/enrollmentAccess');

const AUTHOR_FIELDS = 'name email avatar role';

async function requireEnrolledInCourse(userId, courseId) {
  const course = await Course.findById(courseId).select('_id title price');
  if (!course) {
    return { ok: false, status: 404, message: 'Course not found' };
  }
  const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
  if (!hasPaidAccess(enrollment, course)) {
    return { ok: false, status: 403, message: getAccessDeniedMessage(course) };
  }
  return { ok: true, course, enrollment };
}

function parsePageLimit(query) {
  const page = Math.max(1, parseInt(String(query.page || '1'), 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || '20'), 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

function mapAuthor(u) {
  if (!u) return null;
  const id = u._id ?? u.id;
  return {
    _id: id,
    name: u.name,
    email: u.email,
    avatar: u.avatar,
    role: u.role,
  };
}

/** GET /courses/:courseId/discussion/threads */
exports.listThreads = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;
    const gate = await requireEnrolledInCourse(userId, courseId);
    if (!gate.ok) {
      return res.status(gate.status).json({ error: gate.message });
    }

    const { page, limit, skip } = parsePageLimit(req.query);
    const [total, threads] = await Promise.all([
      CourseDiscussionThread.countDocuments({ course: courseId }),
      CourseDiscussionThread.find({ course: courseId })
        .sort({ lastReplyAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('author', AUTHOR_FIELDS)
        .lean(),
    ]);

    res.json({
      course: { _id: gate.course._id, title: gate.course.title },
      page,
      limit,
      total,
      threads: threads.map((t) => ({
        _id: t._id,
        title: t.title,
        body: t.body,
        replyCount: t.replyCount,
        lastReplyAt: t.lastReplyAt,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        author: mapAuthor(t.author),
      })),
    });
  } catch (error) {
    console.error('listThreads:', error);
    res.status(500).json({ error: 'Failed to load discussion' });
  }
};

/** POST /courses/:courseId/discussion/threads */
exports.createThread = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;
    const { title, body } = req.body || {};

    const gate = await requireEnrolledInCourse(userId, courseId);
    if (!gate.ok) {
      return res.status(gate.status).json({ error: gate.message });
    }

    const t = String(title || '').trim();
    const b = String(body || '').trim();
    if (!t || !b) {
      return res.status(400).json({ error: 'Title and message are required' });
    }

    const thread = await CourseDiscussionThread.create({
      course: courseId,
      title: t,
      body: b,
      author: userId,
      replyCount: 0,
      lastReplyAt: new Date(),
    });
    await thread.populate('author', AUTHOR_FIELDS);

    res.status(201).json({
      thread: {
        _id: thread._id,
        title: thread.title,
        body: thread.body,
        replyCount: thread.replyCount,
        lastReplyAt: thread.lastReplyAt,
        createdAt: thread.createdAt,
        updatedAt: thread.updatedAt,
        author: mapAuthor(thread.author),
      },
    });
  } catch (error) {
    console.error('createThread:', error);
    res.status(500).json({ error: 'Failed to create topic' });
  }
};

/** GET /courses/:courseId/discussion/threads/:threadId */
exports.getThread = async (req, res) => {
  try {
    const { courseId, threadId } = req.params;
    const userId = req.user.id;

    const gate = await requireEnrolledInCourse(userId, courseId);
    if (!gate.ok) {
      return res.status(gate.status).json({ error: gate.message });
    }

    const thread = await CourseDiscussionThread.findOne({ _id: threadId, course: courseId }).populate(
      'author',
      AUTHOR_FIELDS
    );
    if (!thread) {
      return res.status(404).json({ error: 'Topic not found' });
    }

    const replyLimit = Math.min(100, Math.max(1, parseInt(String(req.query.replyLimit || '50'), 10) || 50));
    const replySkip = (Math.max(1, parseInt(String(req.query.replyPage || '1'), 10) || 1) - 1) * replyLimit;

    const [replyTotal, replies] = await Promise.all([
      CourseDiscussionReply.countDocuments({ thread: threadId }),
      CourseDiscussionReply.find({ thread: threadId })
        .sort({ createdAt: 1 })
        .skip(replySkip)
        .limit(replyLimit)
        .populate('author', AUTHOR_FIELDS)
        .lean(),
    ]);

    res.json({
      course: { _id: gate.course._id, title: gate.course.title },
      thread: {
        _id: thread._id,
        title: thread.title,
        body: thread.body,
        replyCount: thread.replyCount,
        lastReplyAt: thread.lastReplyAt,
        createdAt: thread.createdAt,
        updatedAt: thread.updatedAt,
        author: mapAuthor(thread.author),
      },
      replies: {
        total: replyTotal,
        items: replies.map((r) => ({
          _id: r._id,
          body: r.body,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
          author: mapAuthor(r.author),
        })),
      },
    });
  } catch (error) {
    console.error('getThread:', error);
    res.status(500).json({ error: 'Failed to load topic' });
  }
};

/** POST /courses/:courseId/discussion/threads/:threadId/replies */
exports.createReply = async (req, res) => {
  try {
    const { courseId, threadId } = req.params;
    const userId = req.user.id;
    const { body } = req.body || {};

    const gate = await requireEnrolledInCourse(userId, courseId);
    if (!gate.ok) {
      return res.status(gate.status).json({ error: gate.message });
    }

    const thread = await CourseDiscussionThread.findOne({ _id: threadId, course: courseId });
    if (!thread) {
      return res.status(404).json({ error: 'Topic not found' });
    }

    const b = String(body || '').trim();
    if (!b) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const reply = await CourseDiscussionReply.create({
      thread: threadId,
      body: b,
      author: userId,
    });

    thread.replyCount = (thread.replyCount || 0) + 1;
    thread.lastReplyAt = new Date();
    await thread.save();

    await reply.populate('author', AUTHOR_FIELDS);

    res.status(201).json({
      reply: {
        _id: reply._id,
        body: reply.body,
        createdAt: reply.createdAt,
        updatedAt: reply.updatedAt,
        author: mapAuthor(reply.author),
      },
      thread: {
        _id: thread._id,
        replyCount: thread.replyCount,
        lastReplyAt: thread.lastReplyAt,
      },
    });
  } catch (error) {
    console.error('createReply:', error);
    res.status(500).json({ error: 'Failed to post reply' });
  }
};
