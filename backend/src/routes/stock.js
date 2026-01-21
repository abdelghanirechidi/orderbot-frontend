const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');

const prisma = new PrismaClient();

// Middleware: verify restaurant ownership
const verifyRestaurantAccess = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user || !user.restaurantId) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    req.restaurantId = user.restaurantId;
    next();
  } catch (error) {
    console.error('Restaurant access verification error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Apply middleware to all routes
router.use(authenticateToken);
router.use(verifyRestaurantAccess);

// ==================== STOCK ITEMS ====================

// Get all stock items for restaurant
router.get('/items', async (req, res) => {
  try {
    const { category, lowStock } = req.query;

    const where = {
      restaurantId: req.restaurantId,
      isActive: true,
    };

    if (category) {
      where.category = category;
    }

    const items = await prisma.stockItem.findMany({
      where,
      include: {
        movements: {
          orderBy: { createdAt: 'desc' },
          take: 5, // Last 5 movements
        },
        menuItemIngredients: {
          include: {
            menuItem: {
              select: { id: true, name: true, isAvailable: true },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Filter for low stock if requested
    let filteredItems = items;
    if (lowStock === 'true') {
      filteredItems = items.filter(
        (item) => item.currentQuantity <= item.minQuantity
      );
    }

    res.json(filteredItems);
  } catch (error) {
    console.error('Get stock items error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get stock categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await prisma.stockItem.findMany({
      where: {
        restaurantId: req.restaurantId,
        isActive: true,
      },
      select: { category: true },
      distinct: ['category'],
    });

    res.json(categories.map((c) => c.category));
  } catch (error) {
    console.error('Get stock categories error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get single stock item
router.get('/items/:id', async (req, res) => {
  try {
    const item = await prisma.stockItem.findFirst({
      where: {
        id: req.params.id,
        restaurantId: req.restaurantId,
      },
      include: {
        movements: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        menuItemIngredients: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    if (!item) {
      return res.status(404).json({ error: 'Article non trouvé' });
    }

    res.json(item);
  } catch (error) {
    console.error('Get stock item error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Create stock item
router.post('/items', async (req, res) => {
  try {
    const {
      name,
      category,
      unit,
      currentQuantity,
      minQuantity,
      maxQuantity,
      unitCost,
      supplier,
      notes,
    } = req.body;

    if (!name || !category || !unit) {
      return res
        .status(400)
        .json({ error: 'Nom, catégorie et unité requis' });
    }

    const item = await prisma.stockItem.create({
      data: {
        name,
        category,
        unit,
        currentQuantity: currentQuantity || 0,
        minQuantity: minQuantity || 0,
        maxQuantity,
        unitCost,
        supplier,
        notes,
        restaurantId: req.restaurantId,
      },
    });

    // Create initial stock movement if quantity > 0
    if (currentQuantity && currentQuantity > 0) {
      await prisma.stockMovement.create({
        data: {
          stockItemId: item.id,
          type: 'IN',
          quantity: currentQuantity,
          reason: 'Stock initial',
          createdBy: req.user.id,
        },
      });
    }

    res.status(201).json(item);
  } catch (error) {
    console.error('Create stock item error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Update stock item
router.patch('/items/:id', async (req, res) => {
  try {
    const {
      name,
      category,
      unit,
      minQuantity,
      maxQuantity,
      unitCost,
      supplier,
      notes,
      isActive,
    } = req.body;

    const existingItem = await prisma.stockItem.findFirst({
      where: {
        id: req.params.id,
        restaurantId: req.restaurantId,
      },
    });

    if (!existingItem) {
      return res.status(404).json({ error: 'Article non trouvé' });
    }

    const item = await prisma.stockItem.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(category && { category }),
        ...(unit && { unit }),
        ...(minQuantity !== undefined && { minQuantity }),
        ...(maxQuantity !== undefined && { maxQuantity }),
        ...(unitCost !== undefined && { unitCost }),
        ...(supplier !== undefined && { supplier }),
        ...(notes !== undefined && { notes }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    res.json(item);
  } catch (error) {
    console.error('Update stock item error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Delete stock item (soft delete)
router.delete('/items/:id', async (req, res) => {
  try {
    const existingItem = await prisma.stockItem.findFirst({
      where: {
        id: req.params.id,
        restaurantId: req.restaurantId,
      },
    });

    if (!existingItem) {
      return res.status(404).json({ error: 'Article non trouvé' });
    }

    await prisma.stockItem.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    res.json({ message: 'Article supprimé' });
  } catch (error) {
    console.error('Delete stock item error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ==================== STOCK MOVEMENTS ====================

// Add stock movement (IN, OUT, ADJUSTMENT)
router.post('/movements', async (req, res) => {
  try {
    const { stockItemId, type, quantity, reason, notes } = req.body;

    if (!stockItemId || !type || !quantity) {
      return res
        .status(400)
        .json({ error: 'Article, type et quantité requis' });
    }

    if (!['IN', 'OUT', 'ADJUSTMENT'].includes(type)) {
      return res.status(400).json({ error: 'Type invalide' });
    }

    // Verify stock item belongs to restaurant
    const stockItem = await prisma.stockItem.findFirst({
      where: {
        id: stockItemId,
        restaurantId: req.restaurantId,
      },
    });

    if (!stockItem) {
      return res.status(404).json({ error: 'Article non trouvé' });
    }

    // Calculate new quantity
    let newQuantity = stockItem.currentQuantity;
    if (type === 'IN') {
      newQuantity += parseFloat(quantity);
    } else if (type === 'OUT') {
      newQuantity -= parseFloat(quantity);
    } else if (type === 'ADJUSTMENT') {
      newQuantity = parseFloat(quantity);
    }

    // Ensure quantity doesn't go negative
    if (newQuantity < 0) {
      return res
        .status(400)
        .json({ error: 'Quantité insuffisante en stock' });
    }

    // Create movement and update stock in a transaction
    const [movement] = await prisma.$transaction([
      prisma.stockMovement.create({
        data: {
          stockItemId,
          type,
          quantity: parseFloat(quantity),
          reason,
          notes,
          createdBy: req.user.id,
        },
      }),
      prisma.stockItem.update({
        where: { id: stockItemId },
        data: { currentQuantity: newQuantity },
      }),
    ]);

    // Get updated stock item with movements
    const updatedItem = await prisma.stockItem.findUnique({
      where: { id: stockItemId },
      include: {
        movements: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    res.status(201).json({ movement, stockItem: updatedItem });
  } catch (error) {
    console.error('Create stock movement error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get stock movements for an item
router.get('/items/:id/movements', async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    // Verify stock item belongs to restaurant
    const stockItem = await prisma.stockItem.findFirst({
      where: {
        id: req.params.id,
        restaurantId: req.restaurantId,
      },
    });

    if (!stockItem) {
      return res.status(404).json({ error: 'Article non trouvé' });
    }

    const movements = await prisma.stockMovement.findMany({
      where: { stockItemId: req.params.id },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
    });

    res.json(movements);
  } catch (error) {
    console.error('Get stock movements error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ==================== MENU ITEM INGREDIENTS ====================

// Link ingredient to menu item
router.post('/menu-items/:menuItemId/ingredients', async (req, res) => {
  try {
    const { stockItemId, quantityNeeded } = req.body;
    const { menuItemId } = req.params;

    if (!stockItemId || !quantityNeeded) {
      return res
        .status(400)
        .json({ error: 'Ingrédient et quantité requis' });
    }

    // Verify menu item belongs to restaurant
    const menuItem = await prisma.menuItem.findFirst({
      where: {
        id: menuItemId,
        restaurantId: req.restaurantId,
      },
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Plat non trouvé' });
    }

    // Verify stock item belongs to restaurant
    const stockItem = await prisma.stockItem.findFirst({
      where: {
        id: stockItemId,
        restaurantId: req.restaurantId,
      },
    });

    if (!stockItem) {
      return res.status(404).json({ error: 'Ingrédient non trouvé' });
    }

    const link = await prisma.menuItemIngredient.create({
      data: {
        menuItemId,
        stockItemId,
        quantityNeeded: parseFloat(quantityNeeded),
      },
      include: {
        stockItem: true,
      },
    });

    res.status(201).json(link);
  } catch (error) {
    console.error('Link ingredient error:', error);
    if (error.code === 'P2002') {
      return res
        .status(400)
        .json({ error: 'Cet ingrédient est déjà lié à ce plat' });
    }
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get ingredients for a menu item
router.get('/menu-items/:menuItemId/ingredients', async (req, res) => {
  try {
    const { menuItemId } = req.params;

    // Verify menu item belongs to restaurant
    const menuItem = await prisma.menuItem.findFirst({
      where: {
        id: menuItemId,
        restaurantId: req.restaurantId,
      },
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Plat non trouvé' });
    }

    const ingredients = await prisma.menuItemIngredient.findMany({
      where: { menuItemId },
      include: {
        stockItem: true,
      },
    });

    res.json(ingredients);
  } catch (error) {
    console.error('Get menu item ingredients error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Remove ingredient from menu item
router.delete('/menu-items/:menuItemId/ingredients/:ingredientId', async (req, res) => {
  try {
    const { menuItemId, ingredientId } = req.params;

    // Verify menu item belongs to restaurant
    const menuItem = await prisma.menuItem.findFirst({
      where: {
        id: menuItemId,
        restaurantId: req.restaurantId,
      },
    });

    if (!menuItem) {
      return res.status(404).json({ error: 'Plat non trouvé' });
    }

    await prisma.menuItemIngredient.deleteMany({
      where: {
        menuItemId,
        stockItemId: ingredientId,
      },
    });

    res.json({ message: 'Ingrédient retiré du plat' });
  } catch (error) {
    console.error('Remove ingredient error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ==================== STATISTICS ====================

// Get stock statistics
router.get('/stats', async (req, res) => {
  try {
    const items = await prisma.stockItem.findMany({
      where: {
        restaurantId: req.restaurantId,
        isActive: true,
      },
    });

    const lowStockItems = items.filter(
      (item) => item.currentQuantity <= item.minQuantity
    );

    const totalValue = items.reduce(
      (sum, item) => sum + item.currentQuantity * (item.unitCost || 0),
      0
    );

    const stats = {
      totalItems: items.length,
      lowStockCount: lowStockItems.length,
      outOfStockCount: items.filter((item) => item.currentQuantity === 0)
        .length,
      totalValue: totalValue.toFixed(2),
    };

    res.json(stats);
  } catch (error) {
    console.error('Get stock stats error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
