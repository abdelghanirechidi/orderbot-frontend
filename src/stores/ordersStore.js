import { create } from 'zustand';

const useOrdersStore = create((set, get) => ({
  orders: [],
  selectedOrder: null,
  filters: {
    status: 'all',
    search: '',
    productSearch: '', // Recherche par produit
    deliveryType: 'all', // all, DELIVERY, PICKUP
    paymentStatus: 'all', // all, paid, unpaid
    timeFilter: 'all', // all, today, late
    page: 1,
    limit: 9, // Max 9 commandes par page
  },
  pagination: null,
  summary: {},
  isLoading: false,
  error: null,

  // Actions
  setOrders: (orders) => {
    const summary = {};
    orders.forEach((o) => {
      const status = o.status.toLowerCase();
      summary[status] = (summary[status] || 0) + 1;
    });
    set({ orders, summary });
  },

  addOrder: (order) => {
    const state = get();
    // Éviter les doublons (peut arriver avec Socket.io + API response)
    const exists = state.orders.some((o) => o.id === order.id);
    if (exists) {
      return;
    }
    const newOrders = [order, ...state.orders];
    // Recalculer le summary à partir des nouvelles commandes
    const summary = {};
    newOrders.forEach((o) => {
      const status = o.status.toLowerCase();
      summary[status] = (summary[status] || 0) + 1;
    });

    set({ orders: newOrders, summary });
  },

  updateOrder: (orderId, updates) => set((state) => ({
    orders: state.orders.map((order) =>
      order.id === orderId ? { ...order, ...updates } : order
    ),
  })),

  updateOrderStatus: (orderId, status) => {
    const state = get();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;

    const updatedOrders = state.orders.map((o) =>
      o.id === orderId ? { ...o, status } : o
    );

    // Recalculer le summary à partir des commandes mises à jour
    const summary = {};
    updatedOrders.forEach((o) => {
      const s = o.status.toLowerCase();
      summary[s] = (summary[s] || 0) + 1;
    });

    set({ orders: updatedOrders, summary });
  },

  removeOrder: (orderId) => set((state) => ({
    orders: state.orders.filter((order) => order.id !== orderId),
  })),

  setSelectedOrder: (order) => set({ selectedOrder: order }),

  setFilters: (filters) => set((state) => ({
    filters: { ...state.filters, ...filters },
  })),

  setPagination: (pagination) => set({ pagination }),

  setSummary: (summary) => set({ summary }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  // Computed
  getFilteredOrders: () => {
    const state = get();
    let filtered = [...state.orders];

    // Tri par ancienneté (plus ancien en premier)
    filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    // Auto-archivage: exclure les commandes terminées par défaut
    // Sauf si l'utilisateur filtre spécifiquement sur ces statuts
    if (!state.filters.status || state.filters.status === 'all') {
      filtered = filtered.filter(
        (order) => !['DELIVERED', 'CANCELLED'].includes(order.status)
      );
    } else if (state.filters.status && state.filters.status !== 'all') {
      // Filtre par statut spécifique
      filtered = filtered.filter(
        (order) => order.status.toLowerCase() === state.filters.status.toLowerCase()
      );
    }

    // Filtre par recherche générale
    if (state.filters.search) {
      const search = state.filters.search.toLowerCase();
      filtered = filtered.filter(
        (order) =>
          order.orderNumber.toLowerCase().includes(search) ||
          order.customerName?.toLowerCase().includes(search) ||
          order.customerPhone.includes(search)
      );
    }

    // Filtre par produit
    if (state.filters.productSearch) {
      const productSearch = state.filters.productSearch.toLowerCase();
      filtered = filtered.filter((order) =>
        order.items?.some((item) =>
          item.menuItem?.name?.toLowerCase().includes(productSearch)
        )
      );
    }

    // Filtre par type de livraison
    if (state.filters.deliveryType && state.filters.deliveryType !== 'all') {
      filtered = filtered.filter(
        (order) => order.deliveryType === state.filters.deliveryType
      );
    }

    // Filtre par statut de paiement
    if (state.filters.paymentStatus && state.filters.paymentStatus !== 'all') {
      filtered = filtered.filter((order) => {
        const isPaid = order.isPaid || order.paymentStatus === 'PAID';
        return state.filters.paymentStatus === 'paid' ? isPaid : !isPaid;
      });
    }

    // Filtre temporel (aujourd'hui, en retard)
    if (state.filters.timeFilter && state.filters.timeFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (state.filters.timeFilter === 'today') {
        filtered = filtered.filter((order) => {
          const orderDate = new Date(order.createdAt);
          return orderDate >= today;
        });
      } else if (state.filters.timeFilter === 'late') {
        // Commandes de plus de 15 minutes non livrées
        const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);
        filtered = filtered.filter((order) => {
          const orderDate = new Date(order.createdAt);
          const isNotFinished = !['DELIVERED', 'CANCELLED'].includes(order.status);
          return orderDate < fifteenMinutesAgo && isNotFinished;
        });
      }
    }

    return filtered;
  },

  // Obtenir les commandes paginées
  getPaginatedOrders: () => {
    const state = get();
    const filtered = state.getFilteredOrders();
    const { page, limit } = state.filters;
    const start = (page - 1) * limit;
    const end = start + limit;

    return {
      orders: filtered.slice(start, end),
      totalPages: Math.ceil(filtered.length / limit),
      totalOrders: filtered.length,
      currentPage: page,
    };
  },

  getOrdersByStatus: (status) => {
    const state = get();
    return state.orders.filter(
      (order) => order.status.toLowerCase() === status.toLowerCase()
    );
  },

  getNewOrdersCount: () => {
    const state = get();
    return state.summary.new || 0;
  },

  // Recalculer le summary dynamiquement à partir des vraies commandes
  getSummary: () => {
    const state = get();
    const summary = {
      new: 0,
      accepted: 0,
      preparing: 0,
      ready: 0,
      delivering: 0,
      delivered: 0,
      cancelled: 0,
    };

    // Compter les commandes par statut
    state.orders.forEach((order) => {
      const status = order.status.toLowerCase();
      if (summary.hasOwnProperty(status)) {
        summary[status]++;
      }
    });

    return summary;
  },
}));

export default useOrdersStore;
