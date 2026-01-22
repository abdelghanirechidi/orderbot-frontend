const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// ==================== STOCK ITEMS ====================

// Get all stock items (placeholder - returns empty array)
router.get('/items', async (req, res) => {
  // Return empty array for now (feature not yet implemented)
  res.json([]);
});

// Get stock categories (placeholder - returns empty array)
router.get('/categories', async (req, res) => {
  // Return empty array for now (feature not yet implemented)
  res.json([]);
});

// Get single stock item (placeholder)
router.get('/items/:id', async (req, res) => {
  res.status(404).json({ error: 'Stock feature coming soon' });
});

// Create stock item (placeholder)
router.post('/items', async (req, res) => {
  res.status(501).json({ error: 'Stock feature coming soon' });
});

// Update stock item (placeholder)
router.patch('/items/:id', async (req, res) => {
  res.status(501).json({ error: 'Stock feature coming soon' });
});

// Delete stock item (placeholder)
router.delete('/items/:id', async (req, res) => {
  res.status(501).json({ error: 'Stock feature coming soon' });
});

// ==================== STOCK MOVEMENTS ====================

// Add stock movement (placeholder)
router.post('/movements', async (req, res) => {
  res.status(501).json({ error: 'Stock feature coming soon' });
});

// Get stock movements for an item (placeholder - returns empty array)
router.get('/items/:id/movements', async (req, res) => {
  // Return empty array for now (feature not yet implemented)
  res.json([]);
});

// ==================== MENU ITEM INGREDIENTS ====================

// Get ingredients for menu item (placeholder - returns empty array)
router.get('/menu-items/:menuItemId/ingredients', async (req, res) => {
  // Return empty array for now (feature not yet implemented)
  res.json([]);
});

// Link ingredient to menu item (placeholder)
router.post('/menu-items/:menuItemId/ingredients', async (req, res) => {
  res.status(501).json({ error: 'Stock feature coming soon' });
});

// Remove ingredient from menu item (placeholder)
router.delete('/menu-items/:menuItemId/ingredients/:ingredientId', async (req, res) => {
  res.status(501).json({ error: 'Stock feature coming soon' });
});

// ==================== STATISTICS ====================

// Get stock statistics (placeholder)
router.get('/stats', async (req, res) => {
  res.json({
    totalItems: 0,
    lowStockItems: 0,
    outOfStockItems: 0,
    totalValue: 0,
    message: 'Stock feature coming soon',
  });
});

module.exports = router;
