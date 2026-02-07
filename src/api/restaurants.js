import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/**
 * Fetch nearby restaurants (public endpoint, no auth)
 */
export const getNearbyRestaurants = async (lat, lng, radius = 10) => {
  const response = await axios.get(`${API_URL}/restaurants/nearby`, {
    params: { lat, lng, radius }
  });
  return response.data;
};
