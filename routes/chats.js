const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');

// @route   POST /api/chats/private
// @desc    Create or get private chat
// @access  Private
router.post('/private', authMiddleware, async (req, res) => {
  try {
    const { participantId } = req.body;

    if (!participantId) {
      return res.status(400).json({ error: 'Participant ID is required' });
    }

    // Check if participant exists
    const participant = await User.findById(participantId);
    if (!participant) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if private chat already exists
    let chat = await Chat.findOne({
      chatType: 'private',
      participants: { $all: [req.userId, participantId] }
    }).populate('participants', '-password')
      .populate('lastMessage');

    if (!chat) {
      // Create new private chat
      chat = new Chat({
        chatType: 'private',
        participants: [req.userId, participantId]
      });
      await chat.save();
      await chat.populate('participants', '-password');
    }

    res.json({ chat });
  } catch (error) {
    console.error('Create private chat error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/chats/group
// @desc    Create group chat
// @access  Private
router.post('/group', authMiddleware, async (req, res) => {
  try {
    const { groupName, participantIds } = req.body;

    if (!groupName || !participantIds || participantIds.length < 2) {
      return res.status(400).json({ 
        error: 'Group name and at least 2 participants are required' 
      });
    }

    // Add creator to participants if not included
    const allParticipants = [...new Set([req.userId, ...participantIds])];

    const chat = new Chat({
      chatType: 'group',
      groupName,
      participants: allParticipants,
      groupAdmin: req.userId
    });

    await chat.save();
    await chat.populate('participants', '-password');

    res.status(201).json({ chat });
  } catch (error) {
    console.error('Create group chat error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/chats
// @desc    Get all chats for current user
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: req.userId
    })
    .populate('participants', '-password')
    .populate('lastMessage')
    .populate('groupAdmin', 'username email')
    .sort({ lastMessageTime: -1 });

    res.json({ chats });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/chats/:chatId/messages
// @desc    Get messages for a chat
// @access  Private
router.get('/:chatId/messages', authMiddleware, async (req, res) => {
  try {
    const { chatId } = req.params;
    const { limit = 50, before } = req.query;

    // Verify user is participant
    const chat = await Chat.findOne({
      _id: chatId,
      participants: req.userId
    });

    if (!chat) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const query = { 
      chatId,
      deletedFor: { $ne: req.userId }
    };

    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const messages = await Message.find(query)
      .populate('sender', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({ messages: messages.reverse() });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/chats/:chatId/read
// @desc    Mark messages as read
// @access  Private
router.put('/:chatId/read', authMiddleware, async (req, res) => {
  try {
    const { chatId } = req.params;

    // Verify user is participant
    const chat = await Chat.findOne({
      _id: chatId,
      participants: req.userId
    });

    if (!chat) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Mark all unread messages as read
    await Message.updateMany(
      {
        chatId,
        sender: { $ne: req.userId },
        'readBy.userId': { $ne: req.userId }
      },
      {
        $push: {
          readBy: {
            userId: req.userId,
            readAt: new Date()
          }
        },
        $set: { status: 'read' }
      }
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
