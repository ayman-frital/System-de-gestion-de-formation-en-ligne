const mongoose = require('mongoose');

const courseDiscussionThreadSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [200, 'Title must be at most 200 characters'],
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: [10000, 'Message must be at most 10000 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    replyCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastReplyAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

courseDiscussionThreadSchema.index({ course: 1, lastReplyAt: -1 });

module.exports = mongoose.model('CourseDiscussionThread', courseDiscussionThreadSchema);
