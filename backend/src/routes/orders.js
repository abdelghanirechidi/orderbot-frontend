const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/ordersController');
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// Get orders with filters and pagination
router.get('/', ordersController.getOrders);

// Create manual order
router.post('/', ordersController.createOrder);

// Get single order
router.get('/:id', ordersController.getOrderById);

// Update order status
router.patch('/:id/status', ordersController.updateOrderStatus);

// Update payment status
router.patch('/:id/payment', ordersController.updatePaymentStatus);

// Cancel order
router.post('/:id/cancel', ordersController.cancelOrder);

module.exports = router;
