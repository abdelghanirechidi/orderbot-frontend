const express = require('express');
const router = express.Router();
const multer = require('multer');
const prisma = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { compressChatImage } = require('../utils/imageCompressor');

// Configure multer for memory storage (we'll compress before saving)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit (will be compressed)
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype) {
      return cb(null, true);
    }
    cb(new Error('Seules les images sont autorisées'));
  }
});

// Get or create conversation for current restaurant
router.get('/conversation', authenticateToken, async (req, res) => {
  try {
    const restaurantId = req.user.restaurantId;

    // Find OPEN conversation first
    let conversation = await prisma.conversation.findFirst({
      where: {
        restaurantId,
        status: 'OPEN',
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 100,
        },
      },
    });

    // If no OPEN conversation, create a new one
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

// Send message from restaurant (with optional image)
router.post('/send', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const { content } = req.body;
    const restaurantId = req.user.restaurantId;

    // Compress and convert image to base64 if present
    let imageData = null;
    if (req.file) {
      imageData = await compressChatImage(req.file.buffer, req.file.mimetype);
    }

    if (!content?.trim() && !imageData) {
      return res.status(400).json({ error: 'Message ou image requis' });
    }

    // Find OPEN conversation first
    let conversation = await prisma.conversation.findFirst({
      where: {
        restaurantId,
        status: 'OPEN',
      },
      include: { restaurant: true },
    });

    // If no OPEN conversation, create a new one
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          restaurantId,
          status: 'OPEN',
        },
        include: { restaurant: true },
      });
    }

    // Create message with base64 image
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: content?.trim() || '',
        imageData,
        isFromAdmin: false,
        senderId: req.user.id,
      },
    });

    // Update conversation lastMessageAt
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
      },
    });

    // Emit socket event for real-time notification to admin
    const io = req.app.get('io');
    if (io) {
      io.to('admin_room').emit('new_support_message', {
        conversationId: conversation.id,
        restaurantId,
        restaurantName: conversation.restaurant?.name,
        message,
      });
    }

    res.json(message);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get unread count for restaurant (only from OPEN conversations)
router.get('/unread', authenticateToken, async (req, res) => {
  try {
    const restaurantId = req.user.restaurantId;

    const conversation = await prisma.conversation.findFirst({
      where: {
        restaurantId,
        status: 'OPEN',
      },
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

// Upload image only (returns compressed base64)
router.post('/upload-image', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Image requise' });
    }

    const imageData = await compressChatImage(req.file.buffer, req.file.mimetype);
    res.json({ imageData });
  } catch (error) {
    console.error('Upload image error:', error);
    res.status(500).json({ error: 'Erreur upload' });
  }
});

module.exports = router;
