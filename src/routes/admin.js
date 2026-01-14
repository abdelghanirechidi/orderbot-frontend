const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const logService = require('../services/logService');

const prisma = new PrismaClient();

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
    const { email, password } = req.body;

    const admin = await prisma.superAdmin.findUnique({
      where: { email },
    });

    if (!admin) {
      await logService.createLog({
        level: logService.LOG_LEVELS.WARNING,
        action: logService.LOG_ACTIONS.LOGIN_FAILED,
        message: `Tentative de connexion admin echouee: ${email}`,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    const isValidPassword = await bcrypt.compare(password, admin.password);
    if (!isValidPassword) {
      await logService.createLog({
        level: logService.LOG_LEVELS.WARNING,
        action: logService.LOG_ACTIONS.LOGIN_FAILED,
        message: `Mot de passe incorrect pour admin: ${email}`,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    // Update last login
    await prisma.superAdmin.update({
      where: { id: admin.id },
      data: { lastLogin: new Date() },
    });

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: 'superadmin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    await logService.createLog({
      level: logService.LOG_LEVELS.SUCCESS,
      action: logService.LOG_ACTIONS.ADMIN_LOGIN,
      message: `Admin connecte: ${email}`,
      userId: admin.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({
      token,
      admin: {
        id: admin.id,
        email: admin.email,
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
        settings: true,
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
      subscriptionsByPlan,
      monthlyRevenue,
    ] = await Promise.all([
      prisma.subscription.count(),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.subscription.count({ where: { status: 'PENDING' } }),
      prisma.subscription.count({ where: { status: 'CANCELLED' } }),
      prisma.subscription.groupBy({
        by: ['planId'],
        _count: true,
      }),
      // Calculate estimated monthly revenue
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

    const byPlan = subscriptionsByPlan.map(item => ({
      plan: planMap[item.planId],
      count: item._count,
    }));

    res.json({
      total: totalSubscriptions,
      active: activeSubscriptions,
      pending: pendingSubscriptions,
      cancelled: cancelledSubscriptions,
      byPlan,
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

// Create initial super admin (only if none exists)
router.post('/setup', async (req, res) => {
  try {
    const existingAdmin = await prisma.superAdmin.findFirst();
    if (existingAdmin) {
      return res.status(400).json({ error: 'Un admin existe deja' });
    }

    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, mot de passe et nom requis' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await prisma.superAdmin.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    await logService.createLog({
      level: logService.LOG_LEVELS.SUCCESS,
      action: logService.LOG_ACTIONS.ADMIN_ACTION,
      message: `Super admin cree: ${email}`,
      userId: admin.id,
    });

    res.json({
      message: 'Super admin cree avec succes',
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
      },
    });
  } catch (error) {
    console.error('Setup admin error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
