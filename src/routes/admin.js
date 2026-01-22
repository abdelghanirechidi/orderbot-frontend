const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const logService = require('../services/logService');

const prisma = new PrismaClient();

// Configure multer for admin message images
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
    cb(null, 'admin-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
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

// Middleware to verify super admin token
const verifySuperAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Token requis' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'superadmin') {
      return res.status(403).json({ error: 'Acces refuse' });
    }

    const admin = await prisma.superAdmin.findUnique({
      where: { id: decoded.id },
    });

    if (!admin || !admin.isActive) {
      return res.status(403).json({ error: 'Admin non trouve ou inactif' });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token invalide' });
  }
};

// Super admin login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const admin = await prisma.superAdmin.findUnique({
      where: { username },
    });

    if (!admin) {
      await logService.createLog({
        level: logService.LOG_LEVELS.WARNING,
        action: logService.LOG_ACTIONS.LOGIN_FAILED,
        message: `Tentative de connexion admin echouee: ${username}`,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
    }

    const isValidPassword = await bcrypt.compare(password, admin.password);
    if (!isValidPassword) {
      await logService.createLog({
        level: logService.LOG_LEVELS.WARNING,
        action: logService.LOG_ACTIONS.LOGIN_FAILED,
        message: `Mot de passe incorrect pour admin: ${username}`,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
    }

    // Update last login
    await prisma.superAdmin.update({
      where: { id: admin.id },
      data: { lastLogin: new Date() },
    });

    const token = jwt.sign(
      { id: admin.id, username: admin.username, role: 'superadmin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    await logService.createLog({
      level: logService.LOG_LEVELS.SUCCESS,
      action: logService.LOG_ACTIONS.ADMIN_LOGIN,
      message: `Admin connecte: ${username}`,
      userId: admin.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        name: admin.name,
        role: 'superadmin',
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get dashboard overview
router.get('/overview', verifySuperAdmin, async (req, res) => {
  try {
    const [
      totalRestaurants,
      activeRestaurants,
      totalUsers,
      totalOrders,
      totalRevenue,
      recentLogs,
      ordersToday,
    ] = await Promise.all([
      prisma.restaurant.count(),
      prisma.restaurant.count({ where: { isActive: true } }),
      prisma.user.count(),
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { total: true } }),
      prisma.systemLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.order.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
    ]);

    res.json({
      stats: {
        totalRestaurants,
        activeRestaurants,
        totalUsers,
        totalOrders,
        totalRevenue: totalRevenue._sum.total || 0,
        ordersToday,
      },
      recentLogs: recentLogs.map(log => ({
        ...log,
        details: log.details ? JSON.parse(log.details) : null,
      })),
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get all restaurants
router.get('/restaurants', verifySuperAdmin, async (req, res) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      include: {
        _count: {
          select: { orders: true, menuItems: true, users: true },
        },
        settings: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(restaurants);
  } catch (error) {
    console.error('Get restaurants error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get restaurant details
router.get('/restaurants/:id', verifySuperAdmin, async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id },
      include: {
        users: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        },
        settings: {
          select: {
            deliveryEnabled: true,
            pickupEnabled: true,
          },
        },
        subscription: {
          include: {
            plan: true,
          },
        },
        _count: {
          select: { orders: true, menuItems: true, categories: true, customers: true },
        },
      },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant non trouve' });
    }

    // Get recent orders
    const recentOrders = await prisma.order.findMany({
      where: { restaurantId: req.params.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Get revenue stats
    const revenue = await prisma.order.aggregate({
      where: { restaurantId: req.params.id },
      _sum: { total: true },
    });

    res.json({
      ...restaurant,
      recentOrders,
      totalRevenue: revenue._sum.total || 0,
      whatsapp: {
        phoneNumberId: restaurant.whatsappPhoneNumberId || '',
        businessAccountId: restaurant.whatsappBusinessAccountId || '',
      },
    });
  } catch (error) {
    console.error('Get restaurant details error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Toggle restaurant active status
router.patch('/restaurants/:id/toggle', verifySuperAdmin, async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant non trouve' });
    }

    const updated = await prisma.restaurant.update({
      where: { id: req.params.id },
      data: { isActive: !restaurant.isActive },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.INFO,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Restaurant ${updated.isActive ? 'active' : 'desactive'}: ${restaurant.name}`,
      userId: req.admin.id,
      restaurantId: restaurant.id,
    });

    res.json(updated);
  } catch (error) {
    console.error('Toggle restaurant error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete restaurant and all associated data
router.delete('/restaurants/:id', verifySuperAdmin, async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id },
      include: {
        users: true,
        subscription: true,
      },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant non trouvé' });
    }

    // Log before deletion
    await logService.createLog({
      level: logService.LOG_LEVELS.WARNING,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Suppression du restaurant: ${restaurant.name} (${restaurant.id})`,
      userId: req.admin.id,
    });

    // Delete in correct order due to foreign key constraints
    // 1. Delete order items first
    await prisma.orderItem.deleteMany({
      where: {
        order: {
          restaurantId: req.params.id,
        },
      },
    });

    // 2. Delete orders
    await prisma.order.deleteMany({
      where: { restaurantId: req.params.id },
    });

    // 3. Delete menu items
    await prisma.menuItem.deleteMany({
      where: { restaurantId: req.params.id },
    });

    // 4. Delete categories
    await prisma.category.deleteMany({
      where: { restaurantId: req.params.id },
    });

    // 5. Delete customers
    await prisma.customer.deleteMany({
      where: { restaurantId: req.params.id },
    });

    // 6. Delete messages and conversations
    await prisma.message.deleteMany({
      where: {
        conversation: {
          restaurantId: req.params.id,
        },
      },
    });
    await prisma.conversation.deleteMany({
      where: { restaurantId: req.params.id },
    });

    // 7. Delete settings
    await prisma.restaurantSettings.deleteMany({
      where: { restaurantId: req.params.id },
    });

    // 8. Delete subscription
    if (restaurant.subscription) {
      await prisma.subscription.delete({
        where: { id: restaurant.subscription.id },
      });
    }

    // 9. Delete users
    await prisma.user.deleteMany({
      where: { restaurantId: req.params.id },
    });

    // 10. Finally delete the restaurant
    await prisma.restaurant.delete({
      where: { id: req.params.id },
    });

    res.json({ message: `Restaurant "${restaurant.name}" supprimé avec succès` });
  } catch (error) {
    console.error('Delete restaurant error:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du restaurant' });
  }
});

// Get all system logs
router.get('/logs', verifySuperAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, action, level, restaurantId, startDate, endDate } = req.query;

    const result = await logService.getLogs({
      page: parseInt(page),
      limit: parseInt(limit),
      action,
      level,
      restaurantId,
      startDate,
      endDate,
    });

    res.json(result);
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get log statistics
router.get('/logs/stats', verifySuperAdmin, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const stats = await logService.getLogStats(parseInt(days));
    res.json(stats);
  } catch (error) {
    console.error('Get log stats error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get all users across restaurants
router.get('/users', verifySuperAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        restaurant: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete a restaurant and all its data
router.delete('/restaurants/:id', verifySuperAdmin, async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id },
      include: { users: true },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant non trouve' });
    }

    // Supprimer le restaurant (cascade supprime tout le reste)
    await prisma.restaurant.delete({
      where: { id: req.params.id },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.WARNING,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Restaurant supprime par admin: ${restaurant.name}`,
      userId: req.admin.id,
      details: JSON.stringify({ restaurantId: restaurant.id, restaurantName: restaurant.name }),
    });

    res.json({ message: 'Restaurant et toutes ses donnees supprimes avec succes' });
  } catch (error) {
    console.error('Delete restaurant error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete a user (but keep restaurant if other users exist)
router.delete('/users/:id', verifySuperAdmin, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { restaurant: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouve' });
    }

    // Verifier s'il y a d'autres utilisateurs dans le restaurant
    const otherUsers = await prisma.user.count({
      where: {
        restaurantId: user.restaurantId,
        id: { not: user.id },
      },
    });

    if (otherUsers === 0) {
      // Dernier utilisateur du restaurant, supprimer tout le restaurant
      await prisma.restaurant.delete({
        where: { id: user.restaurantId },
      });

      await logService.createLog({
        level: logService.LOG_LEVELS.WARNING,
        action: logService.LOG_ACTIONS.ADMIN_ACTION,
        message: `Utilisateur et restaurant supprimes par admin: ${user.email} (${user.restaurant.name})`,
        userId: req.admin.id,
      });

      return res.json({ message: 'Utilisateur et restaurant supprimes (dernier utilisateur)' });
    }

    // Supprimer seulement l'utilisateur
    await prisma.user.delete({
      where: { id: req.params.id },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.WARNING,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Utilisateur supprime par admin: ${user.email}`,
      userId: req.admin.id,
    });

    res.json({ message: 'Utilisateur supprime avec succes' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get online status (connected users via Socket.io)
router.get('/online', verifySuperAdmin, async (req, res) => {
  try {
    // This would be populated by Socket.io connections
    // For now, return a mock structure
    const io = req.app.get('io');
    const onlineRestaurants = [];

    if (io) {
      const sockets = await io.fetchSockets();
      for (const socket of sockets) {
        if (socket.data.restaurantId) {
          onlineRestaurants.push({
            socketId: socket.id,
            restaurantId: socket.data.restaurantId,
            userId: socket.data.userId,
            connectedAt: socket.data.connectedAt || new Date(),
          });
        }
      }
    }

    res.json({ onlineRestaurants, count: onlineRestaurants.length });
  } catch (error) {
    console.error('Get online status error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get all subscriptions with restaurant info
router.get('/subscriptions', verifySuperAdmin, async (req, res) => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            stripeCustomerId: true,
            createdAt: true,
            isActive: true,
          },
        },
        plan: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(subscriptions);
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get subscription stats
router.get('/subscriptions/stats', verifySuperAdmin, async (req, res) => {
  try {
    const [
      totalSubscriptions,
      activeSubscriptions,
      pendingSubscriptions,
      cancelledSubscriptions,
      trialSubscriptions,
      // Only count ACTIVE subscriptions for revenue calculations
      activeSubscriptionsByPlan,
      monthlyRevenue,
    ] = await Promise.all([
      prisma.subscription.count(),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.subscription.count({ where: { status: 'PENDING' } }),
      prisma.subscription.count({ where: { status: 'CANCELLED' } }),
      prisma.subscription.count({ where: { status: 'TRIAL' } }),
      // Group only ACTIVE subscriptions by plan for accurate revenue stats
      prisma.subscription.groupBy({
        by: ['planId'],
        where: { status: 'ACTIVE' },
        _count: true,
      }),
      // Calculate estimated monthly revenue from ACTIVE subscriptions only
      prisma.$queryRaw`
        SELECT SUM(p.price) as revenue
        FROM subscriptions s
        JOIN subscription_plans p ON s.plan_id = p.id
        WHERE s.status = 'ACTIVE'
      `,
    ]);

    // Get plan details for groupBy
    const plans = await prisma.subscriptionPlan.findMany();
    const planMap = plans.reduce((acc, plan) => {
      acc[plan.id] = plan;
      return acc;
    }, {});

    // byPlan now only contains ACTIVE subscriptions
    const byPlan = activeSubscriptionsByPlan.map(item => ({
      plan: planMap[item.planId],
      count: item._count,
    }));

    res.json({
      total: totalSubscriptions,
      active: activeSubscriptions,
      pending: pendingSubscriptions,
      cancelled: cancelledSubscriptions,
      trial: trialSubscriptions,
      byPlan, // Only ACTIVE subscriptions, used for revenue calculation
      estimatedMonthlyRevenue: monthlyRevenue[0]?.revenue || 0,
    });
  } catch (error) {
    console.error('Get subscription stats error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Update subscription status manually
router.patch('/subscriptions/:id/status', verifySuperAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['ACTIVE', 'PENDING', 'CANCELLED', 'EXPIRED', 'TRIAL', 'PAST_DUE'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const subscription = await prisma.subscription.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        restaurant: true,
        plan: true,
      },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.INFO,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Statut abonnement modifie: ${subscription.restaurant.name} -> ${status}`,
      userId: req.admin.id,
      restaurantId: subscription.restaurantId,
    });

    res.json(subscription);
  } catch (error) {
    console.error('Update subscription status error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Change subscription plan manually
router.patch('/subscriptions/:id/plan', verifySuperAdmin, async (req, res) => {
  try {
    const { planCode } = req.body;

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { code: planCode },
    });

    if (!plan) {
      return res.status(404).json({ error: 'Plan non trouve' });
    }

    const subscription = await prisma.subscription.update({
      where: { id: req.params.id },
      data: { planId: plan.id },
      include: {
        restaurant: true,
        plan: true,
      },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.INFO,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Plan abonnement modifie: ${subscription.restaurant.name} -> ${plan.name}`,
      userId: req.admin.id,
      restaurantId: subscription.restaurantId,
    });

    res.json(subscription);
  } catch (error) {
    console.error('Change subscription plan error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get all plans
router.get('/plans', verifySuperAdmin, async (req, res) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      orderBy: { price: 'asc' },
    });

    res.json(plans.map(plan => ({
      ...plan,
      features: JSON.parse(plan.features),
    })));
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ==================== MESSAGING ====================

// Get all conversations for admin
router.get('/conversations', verifySuperAdmin, async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      include: {
        restaurant: {
          select: { id: true, name: true, logoUrl: true },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1, // Dernier message seulement
        },
        _count: {
          select: {
            messages: {
              where: { isFromAdmin: false, isRead: false },
            },
          },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    // Formatter pour inclure le nombre de non-lus
    const formatted = conversations.map(conv => ({
      ...conv,
      unreadCount: conv._count.messages,
      lastMessage: conv.messages[0] || null,
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get conversation details with messages
router.get('/conversations/:id', verifySuperAdmin, async (req, res) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: {
        restaurant: {
          select: { id: true, name: true, logoUrl: true, email: true, phone: true },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation non trouvee' });
    }

    // Marquer les messages du restaurant comme lus
    await prisma.message.updateMany({
      where: {
        conversationId: conversation.id,
        isFromAdmin: false,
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

// Send message from admin (with optional image)
router.post('/conversations/:id/send', verifySuperAdmin, upload.single('image'), async (req, res) => {
  try {
    const { content } = req.body;
    const imageUrl = req.file ? `/uploads/messages/${req.file.filename}` : null;

    if (!content?.trim() && !imageUrl) {
      return res.status(400).json({ error: 'Message ou image requis' });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation non trouvee' });
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: content?.trim() || '',
        imageUrl,
        isFromAdmin: true,
        senderId: req.admin.id,
      },
    });

    // Update conversation
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    });

    // Emit socket event for real-time to restaurant
    const io = req.app.get('io');
    if (io) {
      io.to(`restaurant_${conversation.restaurantId}`).emit('new_admin_message', {
        conversationId: conversation.id,
        message,
      });
    }

    res.json(message);
  } catch (error) {
    console.error('Send admin message error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get total unread messages count for admin
router.get('/messages/unread', verifySuperAdmin, async (req, res) => {
  try {
    const count = await prisma.message.count({
      where: {
        isFromAdmin: false,
        isRead: false,
      },
    });

    res.json({ count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Close/Archive conversation
router.patch('/conversations/:id/status', verifySuperAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['OPEN', 'CLOSED', 'ARCHIVED'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const conversation = await prisma.conversation.update({
      where: { id: req.params.id },
      data: { status },
    });

    res.json(conversation);
  } catch (error) {
    console.error('Update conversation status error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ==================== WHATSAPP CONFIG ====================

// Update restaurant WhatsApp API configuration (admin only)
router.patch('/restaurants/:id/whatsapp', verifySuperAdmin, async (req, res) => {
  try {
    const { phoneNumberId, businessAccountId } = req.body;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant non trouve' });
    }

    // Update the restaurant (whatsapp fields are on Restaurant table, not Settings)
    const updatedRestaurant = await prisma.restaurant.update({
      where: { id: req.params.id },
      data: {
        whatsappPhoneNumberId: phoneNumberId || null,
        whatsappBusinessAccountId: businessAccountId || null,
      },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.INFO,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Configuration WhatsApp mise a jour pour: ${restaurant.name}`,
      userId: req.admin.id,
      restaurantId: restaurant.id,
    });

    res.json({
      message: 'Configuration WhatsApp mise à jour',
      phoneNumberId: updatedRestaurant.whatsappPhoneNumberId,
      businessAccountId: updatedRestaurant.whatsappBusinessAccountId,
    });
  } catch (error) {
    console.error('Update WhatsApp config error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ==================== SETUP ====================

// Create initial super admin (only if none exists)
router.post('/setup', async (req, res) => {
  try {
    const existingAdmin = await prisma.superAdmin.findFirst();
    if (existingAdmin) {
      return res.status(400).json({ error: 'Un admin existe deja' });
    }

    const { username, password, name } = req.body;
    if (!username || !password || !name) {
      return res.status(400).json({ error: 'Identifiant, mot de passe et nom requis' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await prisma.superAdmin.create({
      data: {
        username,
        password: hashedPassword,
        name,
      },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.SUCCESS,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Super admin cree: ${username}`,
      userId: admin.id,
    });

    res.json({
      message: 'Super admin cree avec succes',
      admin: {
        id: admin.id,
        username: admin.username,
        name: admin.name,
      },
    });
  } catch (error) {
    console.error('Setup admin error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
