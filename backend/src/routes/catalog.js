const express = require('express');
const router = express.Router();
const { authenticateToken, verifyRestaurantAccess } = require('../middleware/auth');
const catalogService = require('../services/whatsappCatalogService');
const prisma = require('../config/database');
const logger = require('../utils/logger');

// Middleware
router.use(authenticateToken);
router.use(verifyRestaurantAccess);

/**
 * GET /api/catalog/status
 * Get catalog sync status
 */
router.get('/status', async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.restaurantId },
      include: { settings: true },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    const catalogId = restaurant.settings?.whatsappCatalogId;

    res.json({
      hasCatalog: !!catalogId,
      catalogId: catalogId || null,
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
 * Sync all menu items to WhatsApp catalog
 */
router.post('/sync', async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.restaurantId },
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

    // Sync all menu items
    const result = await catalogService.syncAllMenuItems(
      req.restaurantId,
      restaurant.whatsappPhoneNumberId,
      restaurant.whatsappBusinessAccountId
    );

    res.json({
      success: true,
      message: `Synced ${result.syncedCount}/${result.totalItems} menu items`,
      ...result,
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
 * Sync a single menu item to WhatsApp catalog
 */
router.post('/sync/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.restaurantId },
      include: { settings: true },
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    const catalogId = restaurant.settings?.whatsappCatalogId;
    if (!catalogId) {
      return res.status(400).json({
        error: 'No catalog configured',
        message: 'Please sync all items first to create a catalog',
      });
    }

    // Get menu item
    const menuItem = await prisma.menuItem.findFirst({
      where: {
        id: itemId,
        restaurantId: req.restaurantId,
      },
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    // Sync single item
    await catalogService.syncMenuItem(
      catalogId,
      menuItem,
      restaurant.whatsappPhoneNumberId
    );

    res.json({
      success: true,
      message: `Synced ${menuItem.name} to catalog`,
    });
  } catch (error) {
    logger.error('Error syncing menu item:', error);
    res.status(500).json({
      error: 'Failed to sync menu item',
      message: error.message,
    });
  }
});

/**
 * DELETE /api/catalog/product/:itemId
 * Delete a product from WhatsApp catalog
 */
router.delete('/product/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.restaurantId },
      include: { settings: true },
    });

    const catalogId = restaurant?.settings?.whatsappCatalogId;
    if (!catalogId) {
      return res.status(400).json({ error: 'No catalog configured' });
    }

    await catalogService.deleteProduct(catalogId, itemId);

    res.json({
      success: true,
      message: 'Product deleted from catalog',
    });
  } catch (error) {
    logger.error('Error deleting product:', error);
    res.status(500).json({
      error: 'Failed to delete product',
      message: error.message,
    });
  }
});

module.exports = router;
