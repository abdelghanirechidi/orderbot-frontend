const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const prisma = require('../config/database');
const logger = require('../utils/logger');

// Middleware
router.use(authenticateToken);

/**
 * GET /api/catalog/status
 * Get catalog sync status
 */
router.get('/status', async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.user.restaurantId },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    res.json({
      hasCatalog: !!(restaurant.whatsappPhoneNumberId && restaurant.whatsappBusinessAccountId),
      phoneNumberId: restaurant.whatsappPhoneNumberId || null,
      businessAccountId: restaurant.whatsappBusinessAccountId || null,
    });
  } catch (error) {
    logger.error('Error getting catalog status:', error);
    res.status(500).json({ error: 'Failed to get catalog status' });
  }
});

/**
 * POST /api/catalog/sync
 * Sync all menu items to WhatsApp catalog (placeholder)
 */
router.post('/sync', async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.user.restaurantId },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    if (!restaurant.whatsappPhoneNumberId || !restaurant.whatsappBusinessAccountId) {
      return res.status(400).json({
        error: 'WhatsApp configuration missing',
        message: 'Please configure WhatsApp Phone Number ID and Business Account ID in settings',
      });
    }

    // Placeholder - catalog sync not implemented yet
    res.json({
      success: true,
      message: 'Catalog sync feature coming soon',
      totalItems: 0,
      syncedCount: 0,
    });
  } catch (error) {
    logger.error('Error syncing catalog:', error);
    res.status(500).json({
      error: 'Failed to sync catalog',
      message: error.message,
    });
  }
});

/**
 * POST /api/catalog/sync/:itemId
 * Sync a single menu item (placeholder)
 */
router.post('/sync/:itemId', async (req, res) => {
  res.json({
    success: true,
    message: 'Single item sync feature coming soon',
  });
});

/**
 * DELETE /api/catalog/product/:itemId
 * Delete a product from catalog (placeholder)
 */
router.delete('/product/:itemId', async (req, res) => {
  res.json({
    success: true,
    message: 'Product deletion feature coming soon',
  });
});

module.exports = router;
