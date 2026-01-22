const menuService = require('../services/menuService');
const { AppError } = require('../middleware/errorHandler');

// Items
const getItems = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { categoryId } = req.query;

    const items = await menuService.getItems(restaurantId, categoryId);

    res.json({
      status: 'success',
      data: { items },
    });
  } catch (error) {
    next(error);
  }
};

const createItem = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const item = await menuService.createItem(req.body, restaurantId);

    res.status(201).json({
      status: 'success',
      data: { item },
    });
  } catch (error) {
    next(error);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    const item = await menuService.updateItem(id, req.body, restaurantId);

    res.json({
      status: 'success',
      data: { item },
    });
  } catch (error) {
    next(error);
  }
};

const toggleAvailability = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    const item = await menuService.toggleAvailability(id, restaurantId);

    res.json({
      status: 'success',
      data: { item },
    });
  } catch (error) {
    next(error);
  }
};

const deleteItem = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    await menuService.deleteItem(id, restaurantId);

    res.json({
      status: 'success',
      message: 'Item deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// Categories
const getCategories = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const categories = await menuService.getCategories(restaurantId);

    res.json({
      status: 'success',
      data: { categories },
    });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const category = await menuService.createCategory(req.body, restaurantId);

    res.status(201).json({
      status: 'success',
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    const category = await menuService.updateCategory(id, req.body, restaurantId);

    res.json({
      status: 'success',
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    await menuService.deleteCategory(id, restaurantId);

    res.json({
      status: 'success',
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getItems,
  createItem,
  updateItem,
  toggleAvailability,
  deleteItem,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
