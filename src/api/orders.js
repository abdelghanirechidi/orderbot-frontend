import client from './client';

export const getOrders = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  if (filters.search) params.append('search', filters.search);
  if (filters.page) params.append('page', filters.page);
  if (filters.limit) params.append('limit', filters.limit);

  const response = await client.get(`/orders?${params.toString()}`);
  return response.data.data || response.data;
};

export const getOrderById = async (id) => {
  const response = await client.get(`/orders/${id}`);
  return response.data.data?.order || response.data;
};

export const updateOrderStatus = async (id, status, estimatedTime = null) => {
  const response = await client.patch(`/orders/${id}/status`, { status, estimatedTime });
  return response.data.data?.order || response.data;
};

export const cancelOrder = async (id, reason = '') => {
  const response = await client.post(`/orders/${id}/cancel`, { reason });
  return response.data.data?.order || response.data;
};

export const updatePaymentStatus = async (id, isPaid) => {
  const response = await client.patch(`/orders/${id}/payment`, { isPaid });
  return response.data.data?.order || response.data;
};

export const createOrder = async (orderData) => {
  const response = await client.post('/orders', orderData);
  return response.data.data?.order || response.data;
};
