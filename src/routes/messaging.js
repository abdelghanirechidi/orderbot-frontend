const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get or create conversation for current restaurant
router.get('/conversation', authenticateToken, async (req, res) => {
  try {
    const restaurantId = req.user.restaurantId;

    let conversation = await prisma.conversation.findUnique({
      where: { restaurantId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 100, // Limiter aux 100 derniers messages
        },
      },
    });

    // Créer la conversation si elle n'existe pas
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          restaurantId,
          status: 'OPEN',
        },
        include: {
          messages: true,
        },
      });
    }

    // Marquer les messages admin comme lus
    await prisma.message.updateMany({
      where: {
        conversationId: conversation.id,
        isFromAdmin: true,
        isRead: false,
      },
      data: { isRead: true },
    });

    res.json(conversation);
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Send message from restaurant
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const { content } = req.body;
    const restaurantId = req.user.restaurantId;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message requis' });
    }

    // Get or create conversation
    let conversation = await prisma.conversation.findUnique({
      where: { restaurantId },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          restaurantId,
          status: 'OPEN',
        },
      });
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: content.trim(),
        isFromAdmin: false,
        senderId: req.user.id,
      },
    });

    // Update conversation lastMessageAt
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
        status: 'OPEN', // Réouvrir si fermée
      },
    });

    // Emit socket event for real-time
    const io = req.app.get('io');
    if (io) {
      io.emit('admin_new_message', {
        conversationId: conversation.id,
        restaurantId,
        message,
      });
    }

    res.json(message);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get unread count for restaurant
router.get('/unread', authenticateToken, async (req, res) => {
  try {
    const restaurantId = req.user.restaurantId;

    const conversation = await prisma.conversation.findUnique({
      where: { restaurantId },
    });

    if (!conversation) {
      return res.json({ count: 0 });
    }

    const count = await prisma.message.count({
      where: {
        conversationId: conversation.id,
        isFromAdmin: true,
        isRead: false,
      },
    });

    res.json({ count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
