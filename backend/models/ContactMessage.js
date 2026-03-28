const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [160, 'Subject is too long'],
    },
    body: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [4000, 'Message is too long'],
    },
    status: {
      type: String,
      enum: ['new', 'read'],
      default: 'new',
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

contactMessageSchema.index({ assignedAdmin: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
