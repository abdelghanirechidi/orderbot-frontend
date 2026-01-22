const prisma = require('../config/database');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');

const CLEANUP_INTERVAL = 60 * 60 * 1000; // Run every hour
const CONVERSATION_RETENTION_DAYS = 7; // Delete conversations after 7 days
const PENDING_SUBSCRIPTION_GRACE_HOURS = 24; // Downgrade PENDING subscriptions after 24 hours

/**
 * Delete old closed conversations and their messages
 * Conversations are deleted 7 days after being closed
 */
const cleanupOldConversations = async () => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - CONVERSATION_RETENTION_DAYS);

    // Find conversations that have been closed for more than 7 days
    const oldConversations = await prisma.conversation.findMany({
      where: {
        status: 'CLOSED',
        updatedAt: {
          lt: cutoffDate,
        },
      },
      include: {
        messages: {
          select: {
            imageUrl: true,
          },
        },
        restaurant: {
          select: {
            name: true,
          },
        },
      },
    });

    if (oldConversations.length === 0) {
      return { deleted: 0 };
    }

    // Collect image URLs to delete
    const imagesToDelete = [];
    for (const conv of oldConversations) {
      for (const message of conv.messages) {
        if (message.imageUrl) {
          imagesToDelete.push(message.imageUrl);
        }
      }
    }

    // Delete the conversations (messages will be cascade deleted)
    const deleteResult = await prisma.conversation.deleteMany({
      where: {
        id: {
          in: oldConversations.map(c => c.id),
        },
      },
    });

    // Delete associated image files (only for file paths, not base64)
    for (const imageUrl of imagesToDelete) {
      if (imageUrl.startsWith('/uploads/')) {
        try {
          const filePath = path.join(__dirname, '../../', imageUrl);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (err) {
          logger.warn(`Failed to delete image file: ${imageUrl}`, err);
        }
      }
    }

    logger.info(`Cleanup: Deleted ${deleteResult.count} old conversations with ${imagesToDelete.length} images`);

    return {
      deleted: deleteResult.count,
      imagesDeleted: imagesToDelete.length,
      conversations: oldConversations.map(c => ({
        id: c.id,
        restaurant: c.restaurant?.name,
        closedAt: c.updatedAt,
      })),
    };
  } catch (error) {
    logger.error('Error during conversation cleanup:', error);
    throw error;
  }
};

/**
 * Delete orphaned image files (images without associated messages)
 */
const cleanupOrphanedImages = async () => {
  try {
    const uploadsDir = path.join(__dirname, '../../uploads/messages');

    if (!fs.existsSync(uploadsDir)) {
      return { deleted: 0 };
    }

    // Get all image files
    const files = fs.readdirSync(uploadsDir);

    // Get all image URLs from database
    const messages = await prisma.message.findMany({
      where: {
        imageUrl: {
          not: null,
        },
      },
      select: {
        imageUrl: true,
      },
    });

    const dbImageFiles = new Set(
      messages.map(m => path.basename(m.imageUrl))
    );

    // Find orphaned files (files not in database)
    let deletedCount = 0;
    for (const file of files) {
      if (!dbImageFiles.has(file)) {
        try {
          fs.unlinkSync(path.join(uploadsDir, file));
          deletedCount++;
        } catch (err) {
          logger.warn(`Failed to delete orphaned file: ${file}`, err);
        }
      }
    }

    if (deletedCount > 0) {
      logger.info(`Cleanup: Deleted ${deletedCount} orphaned image files`);
    }

    return { deleted: deletedCount };
  } catch (error) {
    logger.error('Error during orphaned images cleanup:', error);
    throw error;
  }
};

/**
 * Downgrade PENDING subscriptions to BASIC TRIAL after 24 hours
 * This handles users who selected PRO/ULTRA but didn't complete payment
 */
const downgradePendingSubscriptions = async () => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - PENDING_SUBSCRIPTION_GRACE_HOURS);

    // Find PENDING subscriptions older than 24 hours
    const pendingSubscriptions = await prisma.subscription.findMany({
      where: {
        status: 'PENDING',
        createdAt: {
          lt: cutoffDate,
        },
      },
      include: {
        restaurant: {
          select: {
            name: true,
          },
        },
        plan: {
          select: {
            code: true,
          },
        },
      },
    });

    if (pendingSubscriptions.length === 0) {
      return { downgraded: 0 };
    }

    // Get BASIC plan
    const basicPlan = await prisma.subscriptionPlan.findUnique({
      where: { code: 'BASIC' },
    });

    if (!basicPlan) {
      logger.error('BASIC plan not found in database');
      return { downgraded: 0 };
    }

    // Calculate trial end date (7 days from now)
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 7);

    // Downgrade each subscription to BASIC TRIAL
    let downgradedCount = 0;
    for (const subscription of pendingSubscriptions) {
      try {
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: {
            planId: basicPlan.id,
            status: 'TRIAL',
            trialEndsAt,
            stripeSubscriptionId: null, // Clear any pending Stripe subscription
          },
        });

        logger.info(`Downgraded pending subscription to BASIC TRIAL: ${subscription.restaurant?.name}`, {
          restaurantId: subscription.restaurantId,
          previousPlan: subscription.plan?.code,
        });

        downgradedCount++;
      } catch (err) {
        logger.error(`Failed to downgrade subscription ${subscription.id}:`, err);
      }
    }

    logger.info(`Downgraded ${downgradedCount} pending subscriptions to BASIC TRIAL`);

    return {
      downgraded: downgradedCount,
      subscriptions: pendingSubscriptions.map(s => ({
        id: s.id,
        restaurant: s.restaurant?.name,
        previousPlan: s.plan?.code,
      })),
    };
  } catch (error) {
    logger.error('Error during pending subscription downgrade:', error);
    throw error;
  }
};

/**
 * Start the cleanup scheduler
 */
const startCleanupScheduler = () => {
  logger.info('Starting cleanup scheduler...');

  // Run cleanup immediately on startup
  runCleanup();

  // Schedule recurring cleanup
  setInterval(runCleanup, CLEANUP_INTERVAL);
};

/**
 * Run all cleanup tasks
 */
const runCleanup = async () => {
  try {
    logger.info('Running scheduled cleanup...');

    const convResult = await cleanupOldConversations();
    const imageResult = await cleanupOrphanedImages();
    const subscriptionResult = await downgradePendingSubscriptions();

    logger.info('Cleanup completed', {
      conversationsDeleted: convResult.deleted,
      orphanedImagesDeleted: imageResult.deleted,
      subscriptionsDowngraded: subscriptionResult.downgraded,
    });
  } catch (error) {
    logger.error('Cleanup failed:', error);
  }
};

module.exports = {
  cleanupOldConversations,
  cleanupOrphanedImages,
  downgradePendingSubscriptions,
  startCleanupScheduler,
  runCleanup,
};
