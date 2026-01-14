const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const LOG_LEVELS = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  SUCCESS: 'success',
};

const LOG_ACTIONS = {
  // Auth
  LOGIN: 'login',
  LOGOUT: 'logout',
  LOGIN_FAILED: 'login_failed',
  PASSWORD_CHANGED: 'password_changed',

  // Orders
  ORDER_CREATED: 'order_created',
  ORDER_UPDATED: 'order_updated',
  ORDER_CANCELLED: 'order_cancelled',
  ORDER_COMPLETED: 'order_completed',

  // Menu
  MENU_ITEM_CREATED: 'menu_item_created',
  MENU_ITEM_UPDATED: 'menu_item_updated',
  MENU_ITEM_DELETED: 'menu_item_deleted',
  CATEGORY_CREATED: 'category_created',
  CATEGORY_UPDATED: 'category_updated',
  CATEGORY_DELETED: 'category_deleted',

  // Settings
  SETTINGS_UPDATED: 'settings_updated',
  RESTAURANT_UPDATED: 'restaurant_updated',

  // System
  SYSTEM_ERROR: 'system_error',
  WHATSAPP_MESSAGE: 'whatsapp_message',
  WHATSAPP_ERROR: 'whatsapp_error',

  // Admin
  ADMIN_LOGIN: 'admin_login',
  ADMIN_ACTION: 'admin_action',
};

/**
 * Create a system log entry
 */
async function createLog({
  level = LOG_LEVELS.INFO,
  action,
  message,
  details = null,
  userId = null,
  restaurantId = null,
  ipAddress = null,
  userAgent = null,
}) {
  try {
    const log = await prisma.systemLog.create({
      data: {
        level,
        action,
        message,
        details: details ? JSON.stringify(details) : null,
        userId,
        restaurantId,
        ipAddress,
        userAgent,
      },
    });
    return log;
  } catch (error) {
    console.error('Failed to create log:', error);
    return null;
  }
}

/**
 * Get logs with pagination and filters
 */
async function getLogs({
  page = 1,
  limit = 50,
  action = null,
  level = null,
  restaurantId = null,
  startDate = null,
  endDate = null,
}) {
  const where = {};

  if (action) where.action = action;
  if (level) where.level = level;
  if (restaurantId) where.restaurantId = restaurantId;

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  const [logs, total] = await Promise.all([
    prisma.systemLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.systemLog.count({ where }),
  ]);

  return {
    logs: logs.map(log => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null,
    })),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

/**
 * Get log statistics
 */
async function getLogStats(days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const [byAction, byLevel, total] = await Promise.all([
    prisma.systemLog.groupBy({
      by: ['action'],
      where: { createdAt: { gte: startDate } },
      _count: true,
    }),
    prisma.systemLog.groupBy({
      by: ['level'],
      where: { createdAt: { gte: startDate } },
      _count: true,
    }),
    prisma.systemLog.count({
      where: { createdAt: { gte: startDate } },
    }),
  ]);

  return {
    total,
    byAction: byAction.reduce((acc, item) => {
      acc[item.action] = item._count;
      return acc;
    }, {}),
    byLevel: byLevel.reduce((acc, item) => {
      acc[item.level] = item._count;
      return acc;
    }, {}),
  };
}

/**
 * Clean old logs (keep last N days)
 */
async function cleanOldLogs(daysToKeep = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

  const result = await prisma.systemLog.deleteMany({
    where: { createdAt: { lt: cutoffDate } },
  });

  return result.count;
}

module.exports = {
  LOG_LEVELS,
  LOG_ACTIONS,
  createLog,
  getLogs,
  getLogStats,
  cleanOldLogs,
};
