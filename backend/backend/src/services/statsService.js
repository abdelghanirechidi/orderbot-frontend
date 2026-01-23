const prisma = require('../config/database');

// Parse period to date range
const getPeriodDates = (period) => {
  const now = new Date();
  let dateFrom, dateTo;

  dateTo = new Date(now);
  dateTo.setHours(23, 59, 59, 999);

  switch (period) {
    case 'today':
      dateFrom = new Date(now);
      dateFrom.setHours(0, 0, 0, 0);
      break;
    case 'week':
      dateFrom = new Date(now);
      dateFrom.setDate(now.getDate() - 7);
      dateFrom.setHours(0, 0, 0, 0);
      break;
    case 'month':
      dateFrom = new Date(now);
      dateFrom.setMonth(now.getMonth() - 1);
      dateFrom.setHours(0, 0, 0, 0);
      break;
    case 'year':
      dateFrom = new Date(now);
      dateFrom.setFullYear(now.getFullYear() - 1);
      dateFrom.setHours(0, 0, 0, 0);
      break;
    default:
      dateFrom = new Date(now);
      dateFrom.setHours(0, 0, 0, 0);
  }

  return { dateFrom, dateTo };
};

// Get previous period for comparison
const getPreviousPeriodDates = (period, dateFrom, dateTo) => {
  const duration = dateTo.getTime() - dateFrom.getTime();
  return {
    dateFrom: new Date(dateFrom.getTime() - duration),
    dateTo: new Date(dateFrom.getTime() - 1),
  };
};

const getOverview = async (restaurantId, period) => {
  const { dateFrom, dateTo } = getPeriodDates(period);
  const previous = getPreviousPeriodDates(period, dateFrom, dateTo);

  // Current period stats - only paid orders
  const currentOrders = await prisma.order.findMany({
    where: {
      restaurantId,
      createdAt: { gte: dateFrom, lte: dateTo },
      status: { not: 'CANCELLED' },
      isPaid: true, // Only include paid orders in stats
    },
    select: {
      total: true,
      status: true,
      paymentMethod: true,
    },
  });

  // Previous period stats - only paid orders
  const previousOrders = await prisma.order.findMany({
    where: {
      restaurantId,
      createdAt: { gte: previous.dateFrom, lte: previous.dateTo },
      status: { not: 'CANCELLED' },
      isPaid: true, // Only include paid orders in stats
    },
    select: {
      total: true,
    },
  });

  // Cancelled orders count
  const cancelledCount = await prisma.order.count({
    where: {
      restaurantId,
      createdAt: { gte: dateFrom, lte: dateTo },
      status: 'CANCELLED',
    },
  });

  // Calculate metrics
  const totalOrders = currentOrders.length;
  const previousTotalOrders = previousOrders.length;

  const revenue = currentOrders.reduce((sum, o) => sum + parseFloat(o.total), 0);
  const previousRevenue = previousOrders.reduce((sum, o) => sum + parseFloat(o.total), 0);

  const avgOrderValue = totalOrders > 0 ? revenue / totalOrders : 0;
  const previousAvgOrderValue = previousTotalOrders > 0 ? previousRevenue / previousTotalOrders : 0;

  const totalWithCancelled = totalOrders + cancelledCount;
  const cancellationRate = totalWithCancelled > 0 ? (cancelledCount / totalWithCancelled) * 100 : 0;

  // Calculate trends (percentage change)
  const calculateTrend = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  // Group by status
  const statusBreakdown = currentOrders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1;
    return acc;
  }, {});

  // Group by payment method
  const paymentBreakdown = currentOrders.reduce((acc, order) => {
    acc[order.paymentMethod] = (acc[order.paymentMethod] || 0) + 1;
    return acc;
  }, {});

  return {
    totalOrders,
    revenue: Math.round(revenue * 100) / 100,
    avgOrderValue: Math.round(avgOrderValue * 100) / 100,
    cancellationRate: Math.round(cancellationRate * 10) / 10,
    trends: {
      orders: Math.round(calculateTrend(totalOrders, previousTotalOrders) * 10) / 10,
      revenue: Math.round(calculateTrend(revenue, previousRevenue) * 10) / 10,
      avgOrderValue: Math.round(calculateTrend(avgOrderValue, previousAvgOrderValue) * 10) / 10,
    },
    statusBreakdown,
    paymentBreakdown,
    period: {
      from: dateFrom.toISOString(),
      to: dateTo.toISOString(),
    },
  };
};

const getTopItems = async (restaurantId, period, limit = 10) => {
  const { dateFrom, dateTo } = getPeriodDates(period);

  const topItems = await prisma.orderItem.groupBy({
    by: ['menuItemId'],
    where: {
      order: {
        restaurantId,
        createdAt: { gte: dateFrom, lte: dateTo },
        status: { not: 'CANCELLED' },
      },
    },
    _sum: {
      quantity: true,
      total: true,
    },
    orderBy: {
      _sum: {
        quantity: 'desc',
      },
    },
    take: limit,
  });

  // Get item details
  const itemIds = topItems.map((item) => item.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: itemIds } },
    select: {
      id: true,
      name: true,
      price: true,
      category: {
        select: { name: true },
      },
    },
  });

  const menuItemsMap = menuItems.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});

  // Calculate total for percentages
  const totalQuantity = topItems.reduce((sum, item) => sum + (item._sum.quantity || 0), 0);

  return topItems.map((item, index) => ({
    rank: index + 1,
    menuItem: menuItemsMap[item.menuItemId],
    quantitySold: item._sum.quantity || 0,
    revenue: parseFloat(item._sum.total || 0).toFixed(2),
    percentageOfTotal: totalQuantity > 0
      ? Math.round((item._sum.quantity / totalQuantity) * 1000) / 10
      : 0,
  }));
};

const getRevenueChart = async (restaurantId, period, granularity = 'day') => {
  const { dateFrom, dateTo } = getPeriodDates(period);

  const orders = await prisma.order.findMany({
    where: {
      restaurantId,
      createdAt: { gte: dateFrom, lte: dateTo },
      status: { not: 'CANCELLED' },
      isPaid: true, // Only include paid orders in stats
    },
    select: {
      total: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  // Group by granularity
  const groupedData = {};

  orders.forEach((order) => {
    let key;
    const date = new Date(order.createdAt);

    switch (granularity) {
      case 'hour':
        key = `${date.toISOString().split('T')[0]} ${date.getHours()}:00`;
        break;
      case 'day':
        key = date.toISOString().split('T')[0];
        break;
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split('T')[0];
        break;
      case 'month':
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        break;
      default:
        key = date.toISOString().split('T')[0];
    }

    if (!groupedData[key]) {
      groupedData[key] = { date: key, orders: 0, revenue: 0 };
    }

    groupedData[key].orders += 1;
    groupedData[key].revenue += parseFloat(order.total);
  });

  return Object.values(groupedData).map((point) => ({
    ...point,
    revenue: Math.round(point.revenue * 100) / 100,
    avgOrderValue: point.orders > 0
      ? Math.round((point.revenue / point.orders) * 100) / 100
      : 0,
  }));
};

// Get performance by category
const getCategoryPerformance = async (restaurantId, period) => {
  const { dateFrom, dateTo } = getPeriodDates(period);

  // Get all categories for this restaurant
  const categories = await prisma.category.findMany({
    where: { restaurantId, isActive: true },
    select: {
      id: true,
      name: true,
    },
  });

  // Get order items with their categories
  const orderItems = await prisma.orderItem.findMany({
    where: {
      order: {
        restaurantId,
        createdAt: { gte: dateFrom, lte: dateTo },
        status: { not: 'CANCELLED' },
      },
    },
    select: {
      quantity: true,
      total: true,
      menuItem: {
        select: {
          categoryId: true,
        },
      },
    },
  });

  // Calculate total revenue
  const totalRevenue = orderItems.reduce((sum, item) => sum + parseFloat(item.total), 0);

  // Group by category
  const categoryStats = {};
  orderItems.forEach((item) => {
    const catId = item.menuItem?.categoryId;
    if (!catId) return;

    if (!categoryStats[catId]) {
      categoryStats[catId] = { quantity: 0, revenue: 0 };
    }
    categoryStats[catId].quantity += item.quantity;
    categoryStats[catId].revenue += parseFloat(item.total);
  });

  // Build result with percentages
  return categories.map((cat) => {
    const stats = categoryStats[cat.id] || { quantity: 0, revenue: 0 };
    const percentage = totalRevenue > 0 ? Math.round((stats.revenue / totalRevenue) * 100) : 0;

    return {
      id: cat.id,
      label: cat.name,
      value: percentage,
      revenue: Math.round(stats.revenue * 100) / 100,
      quantity: stats.quantity,
    };
  }).filter((cat) => cat.quantity > 0) // Only show categories with sales
    .sort((a, b) => b.value - a.value) // Sort by percentage descending
    .slice(0, 5); // Top 5 categories
};

// Get daily trends comparing to yesterday
const getDailyTrends = async (restaurantId) => {
  const now = new Date();

  // Today
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  // Yesterday
  const yesterdayStart = new Date(now);
  yesterdayStart.setDate(now.getDate() - 1);
  yesterdayStart.setHours(0, 0, 0, 0);
  const yesterdayEnd = new Date(now);
  yesterdayEnd.setDate(now.getDate() - 1);
  yesterdayEnd.setHours(23, 59, 59, 999);

  // Get today's orders - only paid
  const todayOrders = await prisma.order.findMany({
    where: {
      restaurantId,
      createdAt: { gte: todayStart, lte: todayEnd },
      status: { not: 'CANCELLED' },
      isPaid: true, // Only include paid orders in stats
    },
    select: {
      total: true,
      items: {
        select: {
          quantity: true,
          menuItem: {
            select: { categoryId: true },
          },
        },
      },
    },
  });

  // Get yesterday's orders - only paid
  const yesterdayOrders = await prisma.order.findMany({
    where: {
      restaurantId,
      createdAt: { gte: yesterdayStart, lte: yesterdayEnd },
      status: { not: 'CANCELLED' },
      isPaid: true, // Only include paid orders in stats
    },
    select: {
      total: true,
      items: {
        select: {
          quantity: true,
          menuItem: {
            select: { categoryId: true },
          },
        },
      },
    },
  });

  // Calculate metrics
  const todayRevenue = todayOrders.reduce((sum, o) => sum + parseFloat(o.total), 0);
  const yesterdayRevenue = yesterdayOrders.reduce((sum, o) => sum + parseFloat(o.total), 0);

  const todayOrderCount = todayOrders.length;
  const yesterdayOrderCount = yesterdayOrders.length;

  // Calculate trends
  const orderTrend = yesterdayOrderCount > 0
    ? ((todayOrderCount - yesterdayOrderCount) / yesterdayOrderCount) * 100
    : (todayOrderCount > 0 ? 100 : 0);

  const revenueTrend = yesterdayRevenue > 0
    ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100
    : (todayRevenue > 0 ? 100 : 0);

  // Find top category today
  const categoryQuantities = {};
  todayOrders.forEach((order) => {
    order.items.forEach((item) => {
      const catId = item.menuItem?.categoryId;
      if (catId) {
        categoryQuantities[catId] = (categoryQuantities[catId] || 0) + item.quantity;
      }
    });
  });

  let topCategory = null;
  let maxQuantity = 0;
  Object.entries(categoryQuantities).forEach(([catId, qty]) => {
    if (qty > maxQuantity) {
      maxQuantity = qty;
      topCategory = catId;
    }
  });

  // Get category name if found
  let topCategoryName = null;
  if (topCategory) {
    const cat = await prisma.category.findUnique({
      where: { id: topCategory },
      select: { name: true },
    });
    topCategoryName = cat?.name || 'Inconnu';
  }

  return {
    orderTrend: Math.round(orderTrend * 10) / 10,
    revenueTrend: Math.round(revenueTrend * 10) / 10,
    todayOrders: todayOrderCount,
    yesterdayOrders: yesterdayOrderCount,
    todayRevenue: Math.round(todayRevenue * 100) / 100,
    yesterdayRevenue: Math.round(yesterdayRevenue * 100) / 100,
    topCategory: topCategoryName,
    message: generateTrendMessage(orderTrend, revenueTrend, topCategoryName),
  };
};

// Generate human-readable trend message
const generateTrendMessage = (orderTrend, revenueTrend, topCategory) => {
  let message = '';

  if (orderTrend > 0) {
    message = `Les commandes ont augmente de ${Math.abs(orderTrend).toFixed(1)}% par rapport a hier`;
  } else if (orderTrend < 0) {
    message = `Les commandes ont diminue de ${Math.abs(orderTrend).toFixed(1)}% par rapport a hier`;
  } else {
    message = `Les commandes sont stables par rapport a hier`;
  }

  if (topCategory) {
    message += `, avec une forte demande sur les ${topCategory.toLowerCase()}`;
  }

  message += '.';

  return message;
};

module.exports = {
  getOverview,
  getTopItems,
  getRevenueChart,
  getCategoryPerformance,
  getDailyTrends,
};
