const orderService = require('../services/orderService');
const { AppError } = require('../middleware/errorHandler');

const getOrders = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { status, search, page = 1, limit = 20 } = req.query;

    const result = await orderService.getOrders(restaurantId, {
      status,
      search,
      page: parseInt(page),
      limit: parseInt(limit),
    });

    res.json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    const order = await orderService.getOrderById(id, restaurantId);

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    res.json({
      status: 'success',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const { status, estimatedTime } = req.body;

    if (!status) {
      throw new AppError('Status is required', 400);
    }

    const socketService = req.app.get('socketService');
    const order = await orderService.updateStatus(id, status, restaurantId, estimatedTime, socketService);

    res.json({
      status: 'success',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const { reason } = req.body;

    const socketService = req.app.get('socketService');
    const order = await orderService.cancelOrder(id, reason, restaurantId, socketService);

    res.json({
      status: 'success',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

const updatePaymentStatus = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const { isPaid } = req.body;

    if (isPaid === undefined) {
      throw new AppError('isPaid is required', 400);
    }

    const socketService = req.app.get('socketService');
    const order = await orderService.updatePaymentStatus(id, isPaid, restaurantId, socketService);

    res.json({
      status: 'success',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

const createOrder = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const socketService = req.app.get('socketService');

    const order = await orderService.createManualOrder(req.body, restaurantId, socketService);

    res.status(201).json({
      status: 'success',
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  updatePaymentStatus,
  cancelOrder,
};
