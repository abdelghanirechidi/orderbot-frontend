import client from './client';

export const login = async (email, password) => {
  const response = await client.post('/auth/login', { email, password });
  // Backend returns { status: 'success', data: { token, user, restaurant } }
  return response.data.data || response.data;
};

export const register = async (data) => {
  const response = await client.post('/auth/register', data);
  return response.data.data || response.data;
};

export const getMe = async () => {
  const response = await client.get('/auth/me');
  // Backend returns { status: 'success', user, restaurant }
  return response.data;
};

export const logout = async () => {
  const response = await client.post('/auth/logout');
  return response.data;
};
