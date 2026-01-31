import api from './api';

export const syncAllProducts = async () => {
  const response = await api.post('/catalog/sync');
  return response.data;
};

export const getCatalogProducts = async () => {
  const response = await api.get('/catalog/products');
  return response.data;
};

export const syncSingleProduct = async (itemId) => {
  const response = await api.post(`/catalog/sync/${itemId}`);
  return response.data;
};
