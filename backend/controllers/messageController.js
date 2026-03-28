const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');

const MAX_BODY = 4000;

function peerIdFromMessage(me, doc) {
  const s = doc.sender.toString();
  const r = doc.recipient.toString();
  return s === me ? r : s;
}

exports.listConversations = async (req, res) => {
  try {
    const me = new mongoose.Types.ObjectId(req.user.id);

    const grouped = await Message.aggregate([
      {
        $match: {
          $or: [{ sender: me }, { recipient: me }],
          deletedForEveryoneAt: null,
          deletedFor: { $ne: me },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ['$sender', me] }, '$recipient', '$sender'],
          },
          lastMessage: { $first: '$$ROOT' },
        },
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
    ]);

    const peerIds = grouped.map((g) => g._id);
    if (peerIds.length === 0) {
      return res.json({ conversations: [] });
    }

    const users = await User.find({ _id: { $in: peerIds } })
      .select('name email avatar role isActive')
      .lean();

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    const unreadAgg = await Message.aggregate([
      {
        $match: {
          recipient: me,
          sender: { $in: peerIds },
          readAt: null,
          deletedForEveryoneAt: null,
          deletedFor: { $ne: me },
        },
      },
      { $group: { _id: '$sender', count: { $sum: 1 } } },
    ]);
    const unreadMap = new Map(unreadAgg.map((u) => [u._id.toString(), u.count]));

    const conversations = grouped
      .map((g) => {
        const peer = userMap.get(g._id.toString());
        if (!peer) return null;
        const lm = g.lastMessage;
        return {
          peer: {
            _id: peer._id,
            name: peer.name,
            email: peer.email,
            avatar: peer.avatar,
            role: peer.role,
            isActive: peer.isActive,
          },
          lastMessage: {
            _id: lm._id,
            body: lm.body,
            createdAt: lm.createdAt,
            sentByMe: lm.sender.toString() === me.toString(),
          },
          unreadCount: unreadMap.get(peer._id.toString()) || 0,
        };
      })
      .filter(Boolean);

    res.json({ conversations });
  } catch (error) {
    console.error('listConversations:', error);
    res.status(500).json({ error: 'Failed to load conversations' });
  }
};

exports.getThread = async (req, res) => {
  try {
    const me = req.user.id;
    const { userId: peerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(peerId)) {
      return res.status(400).json({ error: 'Invalid user' });
    }
    if (peerId === me) {
      return res.status(400).json({ error: 'Invalid conversation' });
    }

    const peer = await User.findById(peerId).select('name email avatar role isActive').lean();
    if (!peer || !peer.isActive) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (peer.role !== 'student') {
      return res.status(403).json({ error: 'You can only message other students' });
    }

    const messages = await Message.find({
      $or: [{ sender: me, recipient: peerId }, { sender: peerId, recipient: me }],
      deletedForEveryoneAt: null,
      deletedFor: { $ne: me },
    })
      .sort({ createdAt: 1 })
      .limit(300)
      .lean();

    const payload = messages.map((m) => ({
      _id: m._id,
      body: m.body,
      createdAt: m.createdAt,
      readAt: m.readAt,
      sentByMe: m.sender.toString() === me,
    }));

    res.json({ peer, messages: payload });
  } catch (error) {
    console.error('getThread:', error);
    res.status(500).json({ error: 'Failed to load messages' });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    let { recipientId, body } = req.body;

    if (!recipientId || typeof recipientId !== 'string') {
      return res.status(400).json({ error: 'recipientId is required' });
    }
    if (!mongoose.Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({ error: 'Invalid recipient' });
    }
    if (recipientId === senderId) {
      return res.status(400).json({ error: 'You cannot message yourself' });
    }

    const trimmed = typeof body === 'string' ? body.trim() : '';
    if (!trimmed) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }
    if (trimmed.length > MAX_BODY) {
      return res.status(400).json({ error: `Message must be at most ${MAX_BODY} characters` });
    }

    const recipient = await User.findById(recipientId).select('role isActive');
    if (!recipient || !recipient.isActive) {
      return res.status(404).json({ error: 'Recipient not found' });
    }
    if (recipient.role !== 'student') {
      return res.status(403).json({ error: 'You can only message other students' });
    }

    const doc = await Message.create({
      sender: senderId,
      recipient: recipientId,
      body: trimmed,
    });

    res.status(201).json({
      message: {
        _id: doc._id,
        body: doc.body,
        createdAt: doc.createdAt,
        readAt: doc.readAt,
        sentByMe: true,
      },
    });
  } catch (error) {
    console.error('sendMessage:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
};

exports.markRead = async (req, res) => {
  try {
    const me = req.user.id;
    const { userId: peerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(peerId)) {
      return res.status(400).json({ error: 'Invalid user' });
    }

    const result = await Message.updateMany(
      {
        sender: peerId,
        recipient: me,
        readAt: null,
        deletedForEveryoneAt: null,
        deletedFor: { $ne: me },
      },
      { $set: { readAt: new Date() } }
    );

    res.json({ marked: result.modifiedCount ?? 0 });
  } catch (error) {
    console.error('markRead:', error);
    res.status(500).json({ error: 'Failed to update read state' });
  }
};

exports.searchStudents = async (req, res) => {
  try {
    const me = req.user.id;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) {
      return res.json({ users: [] });
    }

    const users = await User.find({
      role: 'student',
      _id: { $ne: me },
      isActive: true,
      $or: [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }],
    })
      .select('name email avatar')
      .limit(25)
      .lean();

    res.json({
      users: users.map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        avatar: u.avatar,
      })),
    });
  } catch (error) {
    console.error('searchStudents:', error);
    res.status(500).json({ error: 'Search failed' });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const me = req.user.id;
    const { messageId } = req.params;
    const scope = req.body?.scope === 'everyone' ? 'everyone' : 'me';

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({ error: 'Invalid message' });
    }

    const message = await Message.findOne({
      _id: messageId,
      $or: [{ sender: me }, { recipient: me }],
    }).select('_id sender recipient deletedFor deletedForEveryoneAt');

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (scope === 'everyone') {
      if (message.sender.toString() !== me) {
        return res.status(403).json({ error: 'Only the sender can delete for everyone' });
      }

      if (!message.deletedForEveryoneAt) {
        await Message.updateOne(
          { _id: message._id },
          { $set: { deletedForEveryoneAt: new Date() } }
        );
      }

      return res.json({ deleted: true, scope: 'everyone' });
    }

    await Message.updateOne(
      { _id: message._id },
      { $addToSet: { deletedFor: new mongoose.Types.ObjectId(me) } }
    );

    return res.json({ deleted: true, scope: 'me' });
  } catch (error) {
    console.error('deleteMessage:', error);
    return res.status(500).json({ error: 'Failed to delete message' });
  }
};
