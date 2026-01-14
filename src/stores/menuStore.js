import { create } from 'zustand';

const useMenuStore = create((set, get) => ({
  items: [],
  categories: [],
  selectedCategory: null,
  isLoading: false,
  error: null,

  // Actions
  setItems: (items) => set({ items }),

  setCategories: (categories) => set({ categories }),

  addItem: (item) => set((state) => ({
    items: [...state.items, item],
  })),

  updateItem: (itemId, updates) => set((state) => ({
    items: state.items.map((item) =>
      item.id === itemId ? { ...item, ...updates } : item
    ),
  })),

  deleteItem: (itemId) => set((state) => ({
    items: state.items.filter((item) => item.id !== itemId),
  })),

  toggleItemAvailability: (itemId) => set((state) => ({
    items: state.items.map((item) =>
      item.id === itemId ? { ...item, isAvailable: !item.isAvailable } : item
    ),
  })),

  addCategory: (category) => set((state) => ({
    categories: [...state.categories, category],
  })),

  updateCategory: (categoryId, updates) => set((state) => ({
    categories: state.categories.map((cat) =>
      cat.id === categoryId ? { ...cat, ...updates } : cat
    ),
  })),

  deleteCategory: (categoryId) => set((state) => ({
    categories: state.categories.filter((cat) => cat.id !== categoryId),
    items: state.items.filter((item) => item.categoryId !== categoryId),
  })),

  setSelectedCategory: (categoryId) => set({ selectedCategory: categoryId }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  // Computed
  getItemsByCategory: () => {
    const state = get();
    const grouped = {};

    state.categories.forEach((cat) => {
      grouped[cat.id] = {
        category: cat,
        items: state.items.filter((item) => item.categoryId === cat.id),
      };
    });

    return grouped;
  },

  getFilteredItems: () => {
    const state = get();
    if (!state.selectedCategory) return state.items;
    return state.items.filter((item) => item.categoryId === state.selectedCategory);
  },
}));

export default useMenuStore;
