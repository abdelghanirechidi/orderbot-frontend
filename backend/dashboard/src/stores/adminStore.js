import { create } from 'zustand';

// Simple admin store - uses localStorage directly for token persistence
const useAdminStore = create((set, get) => ({
  token: localStorage.getItem('admin_token') || null,
  admin: JSON.parse(localStorage.getItem('admin_data') || 'null'),
  isAuthenticated: !!localStorage.getItem('admin_token'),

  // Overview data
  overview: null,
  restaurants: [],
  users: [],
  logs: [],
  logsPagination: null,
  onlineRestaurants: [],

  // Loading states
  loading: false,
  error: null,

  login: (token, admin) => {
    // Save to localStorage immediately
    localStorage.setItem('admin_token', token);
    localStorage.setItem('admin_data', JSON.stringify(admin));

    set({
      token,
      admin,
      isAuthenticated: true,
      error: null,
    });
  },

  logout: () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_data');

    set({
      token: null,
      admin: null,
      isAuthenticated: false,
      overview: null,
      restaurants: [],
      users: [],
      logs: [],
      onlineRestaurants: [],
    });
  },

  setOverview: (overview) => set({ overview }),
  setRestaurants: (restaurants) => set({ restaurants }),
  setUsers: (users) => set({ users }),
  setLogs: (logs, pagination) => set({ logs, logsPagination: pagination }),
  setOnlineRestaurants: (onlineRestaurants) => set({ onlineRestaurants }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  // Helper to check if admin is logged in
  checkAuth: () => {
    return !!localStorage.getItem('admin_token');
  },
}));

export default useAdminStore;
