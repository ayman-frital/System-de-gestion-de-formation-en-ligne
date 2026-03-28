const mongoose = require('mongoose');
const ContactMessage = require('../models/ContactMessage');
const User = require('../models/User');

const MAX_SUBJECT = 160;
const MAX_BODY = 4000;

exports.submitContactMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';

    if (!subject) {
      return res.status(400).json({ error: 'Subject is required' });
    }
    if (!body) {
      return res.status(400).json({ error: 'Message is required' });
    }
    if (subject.length > MAX_SUBJECT) {
      return res.status(400).json({ error: `Subject must be at most ${MAX_SUBJECT} characters` });
    }
    if (body.length > MAX_BODY) {
      return res.status(400).json({ error: `Message must be at most ${MAX_BODY} characters` });
    }

    const assignedAdmin = await User.findOne({ role: 'admin', isActive: true }).select('_id');
    if (!assignedAdmin) {
      return res.status(503).json({ error: 'No admin is currently available' });
    }

    const created = await ContactMessage.create({
      sender: senderId,
      assignedAdmin: assignedAdmin._id,
      subject,
      body,
    });

    return res.status(201).json({
      message: {
        _id: created._id,
        subject: created.subject,
        body: created.body,
        createdAt: created.createdAt,
        status: created.status,
      },
    });
  } catch (error) {
    console.error('submitContactMessage:', error);
    return res.status(500).json({ error: 'Failed to send contact message' });
  }
};

exports.listAdminContactMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .populate('sender', 'name email role')
      .lean();

    return res.json({
      messages: messages.map((m) => ({
        _id: m._id,
        subject: m.subject,
        body: m.body,
        status: m.status,
        createdAt: m.createdAt,
        sender: m.sender
          ? {
              _id: m.sender._id,
              name: m.sender.name,
              email: m.sender.email,
              role: m.sender.role,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error('listAdminContactMessages:', error);
    return res.status(500).json({ error: 'Failed to load contact messages' });
  }
};

exports.markAdminContactMessageRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({ error: 'Invalid message id' });
    }

    const updated = await ContactMessage.findByIdAndUpdate(
      messageId,
      { $set: { status: 'read', readAt: new Date() } },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Message not found' });
    }

    return res.json({
      message: {
        _id: updated._id,
        status: updated.status,
        readAt: updated.readAt,
      },
    });
  } catch (error) {
    console.error('markAdminContactMessageRead:', error);
    return res.status(500).json({ error: 'Failed to update message status' });
  }
};
