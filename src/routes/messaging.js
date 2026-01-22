const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const prisma = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/messages');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Seules les images sont autorisées'));
  }
});

// Get or create conversation for current restaurant
router.get('/conversation', authenticateToken, async (req, res) => {
  try {
    const restaurantId = req.user.restaurantId;

    let conversation = await prisma.conversation.findUnique({
      where: { restaurantId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 100,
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

// Send message from restaurant (with optional image)
router.post('/send', authenticateToken, async (req, res) => {
  try {
    console.log('Request body:', req.body); // Debug log
    const { content, imageData } = req.body || {};
    const restaurantId = req.user.restaurantId;
    const imageUrl = imageData || null;

    if (!content?.trim() && !imageUrl) {
      return res.status(400).json({ error: 'Message ou image requis' });
    }

    // Get or create conversation
    let conversation = await prisma.conversation.findUnique({
      where: { restaurantId },
      include: { restaurant: true },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          restaurantId,
          status: 'OPEN',
        },
        include: { restaurant: true },
      });
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: content?.trim() || '',
        imageUrl,
        isFromAdmin: false,
        senderId: req.user.id,
      },
    });

    // Update conversation lastMessageAt and reopen if closed
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
        status: 'OPEN',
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

// Upload image only
router.post('/upload-image', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Image requise' });
    }

    const imageUrl = `/uploads/messages/${req.file.filename}`;
    res.json({ imageUrl });
  } catch (error) {
    console.error('Upload image error:', error);
    res.status(500).json({ error: 'Erreur upload' });
  }
});

module.exports = router;
