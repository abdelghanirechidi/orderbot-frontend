import client from './client';

export const getSettings = async () => {
  const response = await client.get('/settings');
  return response.data.data?.settings || response.data;
};

export const updateSettings = async (updates) => {
  const response = await client.put('/settings', updates);
  return response.data.data?.settings || response.data;
};
