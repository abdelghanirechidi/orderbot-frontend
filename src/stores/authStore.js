import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import useSubscriptionStore from './subscriptionStore';

// Vérifier si "Se souvenir de moi" est activé
const shouldPersist = () => {
  return localStorage.getItem('rememberMe') === 'true';
};

// Custom storage qui persiste ou non selon le rememberMe
const customStorage = {
  getItem: (name) => {
    const str = localStorage.getItem(name);
    if (!str) return null;
    return JSON.parse(str);
  },
  setItem: (name, value) => {
    // Toujours sauvegarder, le nettoyage se fait au logout
    localStorage.setItem(name, JSON.stringify(value));
  },
  removeItem: (name) => {
    localStorage.removeItem(name);
  },
};

const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      restaurant: null,
      isAuthenticated: false,

      login: (user, restaurant, subscription) => {
        // SECURITY: Token is now in httpOnly cookie (not localStorage)
        // The backend sets the cookie automatically - we don't handle token client-side
        set({
          token: 'cookie', // Placeholder to indicate token exists in cookie
          user,
          restaurant,
          isAuthenticated: true,
        });
        // Mettre à jour le store d'abonnement
        useSubscriptionStore.getState().setSubscription(subscription);
      },

      setUser: (user) => set({ user }),

      updateUser: (updates) => set((state) => ({
        user: state.user ? { ...state.user, ...updates } : null,
      })),

      setRestaurant: (restaurant) => set({ restaurant }),

      setSubscription: (subscription) => {
        useSubscriptionStore.getState().setSubscription(subscription);
      },

      logout: async () => {
        // SECURITY: Call backend to clear httpOnly cookie and blacklist token
        try {
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
          await fetch(`${API_URL}/auth/logout`, {
            method: 'POST',
            credentials: 'include', // Send httpOnly cookie
          });
        } catch (error) {
          console.error('Logout API call failed:', error);
          // Continue with local cleanup even if API call fails
        }

        // Clear local state and preferences
        localStorage.removeItem('auth-storage');
        localStorage.removeItem('admin_token');
        localStorage.removeItem('rememberMe');

        set({
          token: null,
          user: null,
          restaurant: null,
          isAuthenticated: false,
        });
        // Reset le store d'abonnement
        useSubscriptionStore.getState().reset();
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => customStorage),
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        restaurant: state.restaurant,
        isAuthenticated: state.isAuthenticated,
      }),
      // Ne pas hydrater si rememberMe n'est pas activé
      skipHydration: false,
      onRehydrateStorage: () => (state) => {
        // SECURITY: Token is now in httpOnly cookie
        // Session validity is checked by backend on each request
        // If cookie expired or invalid, backend returns 401 and client.js interceptor handles logout
        if (!shouldPersist() && state?.isAuthenticated) {
          // Token validation handled by API calls (401 interceptor)
          // No need to check localStorage anymore
        }
      },
    }
  )
);

export default useAuthStore;
