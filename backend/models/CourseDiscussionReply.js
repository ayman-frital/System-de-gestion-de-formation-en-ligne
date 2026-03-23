const mongoose = require('mongoose');

const courseDiscussionReplySchema = new mongoose.Schema(
  {
    thread: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseDiscussionThread',
      required: true,
      index: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: [8000, 'Reply must be at most 8000 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

courseDiscussionReplySchema.index({ thread: 1, createdAt: 1 });

module.exports = mongoose.model('CourseDiscussionReply', courseDiscussionReplySchema);
