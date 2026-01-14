import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Default widget configuration
const DEFAULT_WIDGETS = {
  statsCards: { enabled: true, order: 0, label: 'Cartes statistiques' },
  categoryChart: { enabled: true, order: 1, label: 'Performance par catégorie' },
  performanceScore: { enabled: true, order: 2, label: 'Score de performance' },
  trendsInsight: { enabled: true, order: 3, label: 'Tendances du jour' },
  revenueChart: { enabled: true, order: 4, label: 'Chiffre d\'affaires' },
  topItems: { enabled: true, order: 5, label: 'Top des ventes' },
  ordersChart: { enabled: true, order: 6, label: 'Nombre de commandes' },
};

// Default stats cards configuration
const DEFAULT_STATS_CARDS = {
  orders: { enabled: true, order: 0, label: 'Commandes' },
  revenue: { enabled: true, order: 1, label: 'Chiffre d\'affaires' },
  avgOrderValue: { enabled: true, order: 2, label: 'Panier moyen' },
  cancellationRate: { enabled: true, order: 3, label: 'Taux d\'annulation' },
};

const useStatsWidgetStore = create(
  persist(
    (set, get) => ({
      // Widget visibility and order
      widgets: { ...DEFAULT_WIDGETS },
      statsCards: { ...DEFAULT_STATS_CARDS },

      // Toggle widget visibility
      toggleWidget: (widgetId) => {
        set((state) => ({
          widgets: {
            ...state.widgets,
            [widgetId]: {
              ...state.widgets[widgetId],
              enabled: !state.widgets[widgetId].enabled,
            },
          },
        }));
      },

      // Toggle stats card visibility
      toggleStatsCard: (cardId) => {
        set((state) => ({
          statsCards: {
            ...state.statsCards,
            [cardId]: {
              ...state.statsCards[cardId],
              enabled: !state.statsCards[cardId].enabled,
            },
          },
        }));
      },

      // Reorder widgets
      reorderWidgets: (newOrder) => {
        set((state) => {
          const updatedWidgets = { ...state.widgets };
          newOrder.forEach((widgetId, index) => {
            if (updatedWidgets[widgetId]) {
              updatedWidgets[widgetId] = {
                ...updatedWidgets[widgetId],
                order: index,
              };
            }
          });
          return { widgets: updatedWidgets };
        });
      },

      // Reorder stats cards
      reorderStatsCards: (newOrder) => {
        set((state) => {
          const updatedCards = { ...state.statsCards };
          newOrder.forEach((cardId, index) => {
            if (updatedCards[cardId]) {
              updatedCards[cardId] = {
                ...updatedCards[cardId],
                order: index,
              };
            }
          });
          return { statsCards: updatedCards };
        });
      },

      // Get sorted widgets
      getSortedWidgets: () => {
        const { widgets } = get();
        return Object.entries(widgets)
          .sort(([, a], [, b]) => a.order - b.order)
          .map(([id, config]) => ({ id, ...config }));
      },

      // Get sorted and enabled widgets
      getEnabledWidgets: () => {
        const { widgets } = get();
        return Object.entries(widgets)
          .filter(([, config]) => config.enabled)
          .sort(([, a], [, b]) => a.order - b.order)
          .map(([id, config]) => ({ id, ...config }));
      },

      // Get sorted stats cards
      getSortedStatsCards: () => {
        const { statsCards } = get();
        return Object.entries(statsCards)
          .sort(([, a], [, b]) => a.order - b.order)
          .map(([id, config]) => ({ id, ...config }));
      },

      // Get enabled stats cards
      getEnabledStatsCards: () => {
        const { statsCards } = get();
        return Object.entries(statsCards)
          .filter(([, config]) => config.enabled)
          .sort(([, a], [, b]) => a.order - b.order)
          .map(([id, config]) => ({ id, ...config }));
      },

      // Reset to defaults
      resetToDefaults: () => {
        set({
          widgets: { ...DEFAULT_WIDGETS },
          statsCards: { ...DEFAULT_STATS_CARDS },
        });
      },
    }),
    {
      name: 'stats-widget-preferences',
    }
  )
);

export default useStatsWidgetStore;
