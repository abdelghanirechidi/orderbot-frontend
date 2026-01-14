import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import useSubscriptionStore from './subscriptionStore';

const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      restaurant: null,
      isAuthenticated: false,

      login: (token, user, restaurant, subscription) => {
        localStorage.setItem('token', token);
        set({
          token,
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

      logout: () => {
        localStorage.removeItem('token');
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
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        restaurant: state.restaurant,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;
