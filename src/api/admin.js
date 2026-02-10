import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Create axios instance for admin API
const adminApi = axios.create({
  baseURL: `${API_URL}/admin`,
});

// Add auth token to requests
adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('admin_token');
      window.location.href = '/admin/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const adminLogin = async (username, password) => {
  const response = await adminApi.post('/login', { username, password });
  return response.data;
};

export const setupAdmin = async (username, password, name) => {
  const response = await adminApi.post('/setup', { username, password, name });
  return response.data;
};

// Overview
export const getOverview = async () => {
  const response = await adminApi.get('/overview');
  return response.data;
};

// Restaurants
export const getRestaurants = async (search = '') => {
  const response = await adminApi.get('/restaurants', {
    params: search ? { search } : {}
  });
  return response.data;
};

export const getRestaurantDetails = async (id) => {
  const response = await adminApi.get(`/restaurants/${id}`);
  return response.data;
};

export const toggleRestaurantStatus = async (id) => {
  const response = await adminApi.patch(`/restaurants/${id}/toggle`);
  return response.data;
};

export const deleteRestaurant = async (id) => {
  const response = await adminApi.delete(`/restaurants/${id}`);
  return response.data;
};

// Users
export const getUsers = async () => {
  const response = await adminApi.get('/users');
  return response.data;
};

export const deleteUser = async (id) => {
  const response = await adminApi.delete(`/users/${id}`);
  return response.data;
};

// Logs
export const getLogs = async (params = {}) => {
  const response = await adminApi.get('/logs', { params });
  return response.data;
};

export const getLogStats = async (days = 7) => {
  const response = await adminApi.get('/logs/stats', { params: { days } });
  return response.data;
};

// Online status
export const getOnlineRestaurants = async () => {
  const response = await adminApi.get('/online');
  return response.data;
};

// Subscriptions
export const getSubscriptions = async () => {
  const response = await adminApi.get('/subscriptions');
  return response.data;
};

export const getSubscriptionStats = async () => {
  const response = await adminApi.get('/subscriptions/stats');
  return response.data;
};

export const updateSubscriptionStatus = async (id, status) => {
  const response = await adminApi.patch(`/subscriptions/${id}/status`, { status });
  return response.data;
};

export const updateSubscriptionPlan = async (id, planCode) => {
  const response = await adminApi.patch(`/subscriptions/${id}/plan`, { planCode });
  return response.data;
};

export const getPlans = async () => {
  const response = await adminApi.get('/plans');
  return response.data;
};

// ==================== ADMIN MANAGEMENT ====================

export const getAdmins = async () => {
  const response = await adminApi.get('/admins');
  return response.data;
};

export const createAdmin = async (data) => {
  const response = await adminApi.post('/admins', data);
  return response.data;
};

export const updateAdmin = async (id, data) => {
  const response = await adminApi.patch(`/admins/${id}`, data);
  return response.data;
};

export const deleteAdmin = async (id) => {
  const response = await adminApi.delete(`/admins/${id}`);
  return response.data;
};

// ==================== MESSAGING ====================

export const getConversations = async () => {
  const response = await adminApi.get('/conversations');
  return response.data;
};

export const getConversation = async (id) => {
  const response = await adminApi.get(`/conversations/${id}`);
  return response.data;
};

export const sendAdminMessage = async (conversationId, content, imageFile = null) => {
  if (imageFile) {
    // Convert image to base64
    const base64 = await fileToBase64(imageFile);
    
    const response = await adminApi.post(`/conversations/${conversationId}/send`, {
      content: content || '',
      imageData: base64,
    });
    return response.data;
  }

  const response = await adminApi.post(`/conversations/${conversationId}/send`, { content });
  return response.data;
};

// Helper function to convert file to base64
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
};

export const getUnreadMessagesCount = async () => {
  const response = await adminApi.get('/messages/unread');
  return response.data;
};

export const updateConversationStatus = async (id, status) => {
  const response = await adminApi.patch(`/conversations/${id}/status`, { status });
  return response.data;
};

export const getArchivedConversations = async () => {
  const response = await adminApi.get('/conversations/archived');
  return response.data;
};

export const startConversation = async (restaurantId) => {
  const response = await adminApi.post('/conversations/start', { restaurantId });
  return response.data;
};

// ==================== WHATSAPP CONFIG ====================

export const updateRestaurantWhatsApp = async (restaurantId, phoneNumberId, businessAccountId) => {
  const response = await adminApi.patch(`/restaurants/${restaurantId}/whatsapp`, {
    phoneNumberId,
    businessAccountId,
  });
  return response.data;
};

// ==================== BLOCKED PHONES (ANTI-SPAM) ====================

export const getAllBlockedPhones = async () => {
  const response = await adminApi.get('/blocked-phones');
  return response.data;
};

export const adminUnblockPhone = async (phone, restaurantId) => {
  const response = await adminApi.post('/unblock-phone', { phone, restaurantId });
  return response.data;
};

// ==================== SYSTEM HEALTH ====================

export const getSystemHealth = async () => {
  const response = await adminApi.get('/system/health');
  return response.data;
};
