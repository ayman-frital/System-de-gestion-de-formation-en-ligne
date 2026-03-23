const mongoose = require('mongoose');

const lessonProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true
    },
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: {
      type: Date,
      default: null
    },
    watchedDuration: {
      type: Number, // seconds watched (aligned with lesson.duration and video.currentTime)
      default: 0
    },
    lastWatchedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// Unique constraint: user can only have one progress record per lesson
lessonProgressSchema.index({ user: 1, lesson: 1 }, { unique: true });

module.exports = mongoose.model('LessonProgress', lessonProgressSchema);
