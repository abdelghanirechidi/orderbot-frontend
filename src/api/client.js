import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const client = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // SECURITY: Send cookies with requests (httpOnly cookies for JWT)
  withCredentials: true,
});

// Request interceptor - token now in httpOnly cookie (sent automatically)
client.interceptors.request.use(
  (config) => {
    // SECURITY: Token is now in httpOnly cookie and sent automatically
    // No need to manually add Authorization header
    // Cookie is sent automatically by browser with withCredentials: true
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle 401 errors
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // SECURITY: Token revoked or expired (cookie cleared by backend)
      // Clear local state and redirect to login
      localStorage.removeItem('auth-storage'); // Clear Zustand persisted state
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default client;
