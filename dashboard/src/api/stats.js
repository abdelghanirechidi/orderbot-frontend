import client from './client';

export const getOverview = async (period = 'today') => {
  const response = await client.get(`/stats/overview?period=${period}`);
  return response.data.data?.overview || response.data;
};

export const getTopItems = async (period = 'month', limit = 10) => {
  const response = await client.get(`/stats/top-items?period=${period}&limit=${limit}`);
  return response.data.data?.topItems || response.data;
};

export const getRevenueChart = async (period = 'month', granularity = 'day') => {
  const response = await client.get(`/stats/revenue-chart?period=${period}&granularity=${granularity}`);
  return response.data.data?.chartData || response.data;
};

export const getCategoryPerformance = async (period = 'today') => {
  const response = await client.get(`/stats/categories?period=${period}`);
  return response.data.data?.categories || [];
};

export const getDailyTrends = async () => {
  const response = await client.get('/stats/trends');
  return response.data.data?.trends || null;
};
