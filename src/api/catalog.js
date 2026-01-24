import client from './client';

export const catalogApi = {
  // Get catalog status
  getStatus: async () => {
    const response = await client.get('/catalog/status');
    return response.data;
  },

  // Enable WhatsApp catalog for this restaurant
  enableCatalog: async () => {
    const response = await client.post('/catalog/enable');
    return response.data;
  },

  // Get catalog settings
  getSettings: async () => {
    const response = await client.get('/catalog/settings');
    return response.data;
  },

  // Sync all menu items to WhatsApp catalog
  syncAll: async () => {
    const response = await client.post('/catalog/sync');
    return response.data;
  },

  // Sync a single menu item
  syncItem: async (itemId) => {
    const response = await client.post(`/catalog/sync/${itemId}`);
    return response.data;
  },

  // Delete product from catalog
  deleteProduct: async (itemId) => {
    const response = await client.delete(`/catalog/product/${itemId}`);
    return response.data;
  },
};

export default catalogApi;
