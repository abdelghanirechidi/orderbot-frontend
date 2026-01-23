const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menuController');
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// Menu items
router.get('/items', menuController.getItems);
router.post('/items', menuController.createItem);
router.put('/items/:id', menuController.updateItem);
router.patch('/items/:id/toggle-availability', menuController.toggleAvailability);
router.delete('/items/:id', menuController.deleteItem);

// Categories
router.get('/categories', menuController.getCategories);
router.post('/categories', menuController.createCategory);
router.put('/categories/:id', menuController.updateCategory);
router.delete('/categories/:id', menuController.deleteCategory);

module.exports = router;
