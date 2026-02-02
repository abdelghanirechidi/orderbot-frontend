import client from './client';

/**
 * Get temporarily blocked phones for the current restaurant
 */
export const getBlockedPhones = async () => {
  const response = await client.get('/user/blocked-phones');
  return response.data;
};

/**
 * Unblock a temporarily blocked phone
 */
export const unblockPhone = async (phone) => {
  const response = await client.post('/user/unblock-phone', { phone });
  return response.data;
};

/**
 * Get ALL blocked phones (super admin only)
 */
export const getAllBlockedPhones = async () => {
  const response = await client.get('/admin/blocked-phones');
  return response.data;
};

/**
 * Unblock a phone for any restaurant (super admin only)
 */
export const adminUnblockPhone = async (phone, restaurantId) => {
  const response = await client.post('/admin/unblock-phone', { phone, restaurantId });
  return response.data;
};
