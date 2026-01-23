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
        // Supprimer tous les tokens et données persistées
        localStorage.removeItem('token');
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
        // Si l'utilisateur n'a pas coché "se souvenir de moi", on vérifie la session
        if (!shouldPersist() && state?.isAuthenticated) {
          // Vérifier si la session est toujours valide via le token
          const token = localStorage.getItem('token');
          if (!token) {
            // Pas de token, déconnecter
            state.logout?.();
          }
        }
      },
    }
  )
);

export default useAuthStore;
