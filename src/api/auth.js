import client from './client';

export const login = async (email, password, rememberMe = false) => {
  const response = await client.post('/auth/login', { email, password });
  const data = response.data.data || response.data;

  // Si rememberMe est activé, stocker cette préférence
  if (rememberMe) {
    localStorage.setItem('rememberMe', 'true');
  } else {
    localStorage.removeItem('rememberMe');
  }

  return data;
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
