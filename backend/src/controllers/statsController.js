const statsService = require('../services/statsService');

const getOverview = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { period = 'today' } = req.query;

    const overview = await statsService.getOverview(restaurantId, period);

    res.json({
      status: 'success',
      data: { overview },
    });
  } catch (error) {
    next(error);
  }
};

const getTopItems = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { period = 'month', limit = 10 } = req.query;

    const topItems = await statsService.getTopItems(restaurantId, period, parseInt(limit));

    res.json({
      status: 'success',
      data: { topItems },
    });
  } catch (error) {
    next(error);
  }
};

const getRevenueChart = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { period = 'month', granularity = 'day' } = req.query;

    const chartData = await statsService.getRevenueChart(restaurantId, period, granularity);

    res.json({
      status: 'success',
      data: { chartData },
    });
  } catch (error) {
    next(error);
  }
};

const getCategoryPerformance = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { period = 'today' } = req.query;

    const categories = await statsService.getCategoryPerformance(restaurantId, period);

    res.json({
      status: 'success',
      data: { categories },
    });
  } catch (error) {
    next(error);
  }
};

const getDailyTrends = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;

    const trends = await statsService.getDailyTrends(restaurantId);

    res.json({
      status: 'success',
      data: { trends },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getTopItems,
  getRevenueChart,
  getCategoryPerformance,
  getDailyTrends,
};
