import api from './index';

// ==================== STOCK ITEMS ====================

// Get all stock items
export const getStockItems = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.category) params.append('category', filters.category);
  if (filters.lowStock) params.append('lowStock', 'true');

  const response = await api.get(`/stock/items?${params.toString()}`);
  return response.data;
};

// Get stock categories
export const getStockCategories = async () => {
  const response = await api.get('/stock/categories');
  return response.data;
};

// Get single stock item
export const getStockItem = async (id) => {
  const response = await api.get(`/stock/items/${id}`);
  return response.data;
};

// Create stock item
export const createStockItem = async (data) => {
  const response = await api.post('/stock/items', data);
  return response.data;
};

// Update stock item
export const updateStockItem = async (id, data) => {
  const response = await api.patch(`/stock/items/${id}`, data);
  return response.data;
};

// Delete stock item
export const deleteStockItem = async (id) => {
  const response = await api.delete(`/stock/items/${id}`);
  return response.data;
};

// ==================== STOCK MOVEMENTS ====================

// Add stock movement
export const addStockMovement = async (data) => {
  const response = await api.post('/stock/movements', data);
  return response.data;
};

// Get stock movements for an item
export const getStockMovements = async (itemId, limit = 50) => {
  const response = await api.get(`/stock/items/${itemId}/movements?limit=${limit}`);
  return response.data;
};

// ==================== MENU ITEM INGREDIENTS ====================

// Link ingredient to menu item
export const linkIngredientToMenuItem = async (menuItemId, data) => {
  const response = await api.post(`/stock/menu-items/${menuItemId}/ingredients`, data);
  return response.data;
};

// Get ingredients for menu item
export const getMenuItemIngredients = async (menuItemId) => {
  const response = await api.get(`/stock/menu-items/${menuItemId}/ingredients`);
  return response.data;
};

// Remove ingredient from menu item
export const removeIngredientFromMenuItem = async (menuItemId, ingredientId) => {
  const response = await api.delete(`/stock/menu-items/${menuItemId}/ingredients/${ingredientId}`);
  return response.data;
};

// ==================== STATISTICS ====================

// Get stock statistics
export const getStockStats = async () => {
  const response = await api.get('/stock/stats');
  return response.data;
};
