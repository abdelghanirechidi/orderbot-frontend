import client from './client';

/**
 * Get all stocks with intelligent suggestions
 * Returns stocks ordered by configuration status and usage count
 */
export const getStocks = async () => {
  const response = await client.get('/stock');
  return response.data;
};

/**
 * Update a stock
 * @param {string} stockId - Stock ID
 * @param {object} data - { quantity, unit, lowStockThreshold, isConfigured, notes }
 */
export const updateStock = async (stockId, data) => {
  const response = await client.put(`/stock/${stockId}`, data);
  return response.data;
};

/**
 * Create a custom stock
 * @param {object} data - { ingredientName, quantity, unit, lowStockThreshold, notes }
 */
export const createStock = async (data) => {
  const response = await client.post('/stock', data);
  return response.data;
};

/**
 * Delete a stock (soft delete)
 */
export const deleteStock = async (stockId) => {
  const response = await client.delete(`/stock/${stockId}`);
  return response.data;
};

/**
 * Trigger manual sync of ingredients to stocks
 * Automatically extracts ingredients from composable menu items
 */
export const syncStocks = async () => {
  const response = await client.post('/stock/sync');
  return response.data;
};
