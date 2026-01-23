const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// Get overview stats
router.get('/overview', statsController.getOverview);

// Get top selling items
router.get('/top-items', statsController.getTopItems);

// Get revenue chart data
router.get('/revenue-chart', statsController.getRevenueChart);

// Get category performance
router.get('/categories', statsController.getCategoryPerformance);

// Get daily trends
router.get('/trends', statsController.getDailyTrends);

module.exports = router;
