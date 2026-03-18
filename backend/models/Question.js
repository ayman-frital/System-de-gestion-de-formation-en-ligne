const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Please provide question text'],
      trim: true,
    },
    options: {
      type: [String],
      required: [true, 'Please provide at least two options'],
      validate: {
        validator: (v) => Array.isArray(v) && v.length >= 2,
        message: 'At least two options are required',
      },
    },
    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
      description: 'Index of the correct option in the options array',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

questionSchema.index({ quiz: 1, order: 1 });

module.exports = mongoose.model('Question', questionSchema);
