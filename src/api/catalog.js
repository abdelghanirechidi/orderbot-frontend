import client from './client';

export const syncAllProducts = async () => {
  const response = await client.post('/catalog/sync');
  return response.data;
};

export const getCatalogProducts = async () => {
  const response = await client.get('/catalog/products');
  return response.data;
};

export const syncSingleProduct = async (itemId) => {
  const response = await client.post(`/catalog/sync/${itemId}`);
  return response.data;
};
