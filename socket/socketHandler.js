const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Chat = require('../models/Chat');

// Store active socket connections
const activeUsers = new Map(); // userId -> socketId

const initializeSocket = (io) => {
  // Middleware to authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      
      // Get user details
      const user = await User.findById(decoded.userId);
      if (!user) {
        return next(new Error('User not found'));
      }
      
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.user.username} (${socket.userId})`);

    // Store user's socket connection
    activeUsers.set(socket.userId, socket.id);

    // Update user online status
    await User.findByIdAndUpdate(socket.userId, {
      isOnline: true,
      socketId: socket.id,
      lastSeen: new Date()
    });

    // Notify user's contacts about online status
    await notifyContactsAboutStatus(socket.userId, true, io);

    // Join user to their chat rooms
    const userChats = await Chat.find({ participants: socket.userId });
    userChats.forEach(chat => {
      socket.join(chat._id.toString());
    });

    // Handle sending messages
    socket.on('send_message', async (data) => {
      try {
        const { chatId, content } = data;

        // Verify user is participant
        const chat = await Chat.findOne({
          _id: chatId,
          participants: socket.userId
        });

        if (!chat) {
          return socket.emit('error', { message: 'Access denied' });
        }

        // Create message
        const message = new Message({
          chatId,
          sender: socket.userId,
          content,
          status: 'sent'
        });

        await message.save();
        await message.populate('sender', 'username avatar');

        // Update chat's last message
        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: message._id,
          lastMessageTime: message.createdAt
        });

        // Emit message to all participants in the chat room
        io.to(chatId).emit('new_message', {
          message,
          chatId
        });

        // Check online participants and mark as delivered
        const onlineParticipants = chat.participants.filter(
          participantId => 
            participantId.toString() !== socket.userId && 
            activeUsers.has(participantId.toString())
        );

        if (onlineParticipants.length > 0) {
          const deliveredTo = onlineParticipants.map(participantId => ({
            userId: participantId,
            deliveredAt: new Date()
          }));

          await Message.findByIdAndUpdate(message._id, {
            $push: { deliveredTo: { $each: deliveredTo } },
            status: 'delivered'
          });

          // Notify sender about delivery
          io.to(socket.id).emit('message_delivered', {
            messageId: message._id,
            chatId
          });
        }

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle message delivery acknowledgment
    socket.on('message_delivered', async (data) => {
      try {
        const { messageId, chatId } = data;

        const message = await Message.findById(messageId);
        if (!message) return;

        // Check if already delivered to this user
        const alreadyDelivered = message.deliveredTo.some(
          d => d.userId.toString() === socket.userId
        );

        if (!alreadyDelivered) {
          await Message.findByIdAndUpdate(messageId, {
            $push: {
              deliveredTo: {
                userId: socket.userId,
                deliveredAt: new Date()
              }
            },
            status: 'delivered'
          });

          // Notify sender
          const senderSocketId = activeUsers.get(message.sender.toString());
          if (senderSocketId) {
            io.to(senderSocketId).emit('message_delivered', {
              messageId,
              chatId,
              userId: socket.userId
            });
          }
        }
      } catch (error) {
        console.error('Message delivered error:', error);
      }
    });

    // Handle message read acknowledgment
    socket.on('message_read', async (data) => {
      try {
        const { messageId, chatId } = data;

        const message = await Message.findById(messageId);
        if (!message) return;

        // Check if already read by this user
        const alreadyRead = message.readBy.some(
          r => r.userId.toString() === socket.userId
        );

        if (!alreadyRead) {
          await Message.findByIdAndUpdate(messageId, {
            $push: {
              readBy: {
                userId: socket.userId,
                readAt: new Date()
              }
            },
            status: 'read'
          });

          // Notify sender
          const senderSocketId = activeUsers.get(message.sender.toString());
          if (senderSocketId) {
            io.to(senderSocketId).emit('message_read', {
              messageId,
              chatId,
              userId: socket.userId
            });
          }
        }
      } catch (error) {
        console.error('Message read error:', error);
      }
    });

    // Handle typing indicator
    socket.on('typing_start', (data) => {
      const { chatId } = data;
      socket.to(chatId).emit('user_typing', {
        chatId,
        userId: socket.userId,
        username: socket.user.username
      });
    });

    socket.on('typing_stop', (data) => {
      const { chatId } = data;
      socket.to(chatId).emit('user_stopped_typing', {
        chatId,
        userId: socket.userId
      });
    });

    // Handle user disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.user.username} (${socket.userId})`);

      // Remove from active users
      activeUsers.delete(socket.userId);

      // Update user offline status
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        socketId: null,
        lastSeen: new Date()
      });

      // Notify user's contacts about offline status
      await notifyContactsAboutStatus(socket.userId, false, io);
    });
  });
};

// Helper function to notify contacts about user's online/offline status
const notifyContactsAboutStatus = async (userId, isOnline, io) => {
  try {
    // Find all chats where user is a participant
    const chats = await Chat.find({ participants: userId });
    
    // Get all unique participants from these chats
    const contactIds = new Set();
    chats.forEach(chat => {
      chat.participants.forEach(participantId => {
        if (participantId.toString() !== userId) {
          contactIds.add(participantId.toString());
        }
      });
    });

    // Notify each online contact
    contactIds.forEach(contactId => {
      const contactSocketId = activeUsers.get(contactId);
      if (contactSocketId) {
        io.to(contactSocketId).emit('user_status_changed', {
          userId,
          isOnline,
          lastSeen: new Date()
        });
      }
    });
  } catch (error) {
    console.error('Notify contacts error:', error);
  }
};

module.exports = initializeSocket;
