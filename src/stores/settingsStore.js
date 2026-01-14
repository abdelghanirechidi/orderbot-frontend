import { create } from 'zustand';

const useSettingsStore = create((set) => ({
  settings: null,
  isLoading: false,
  isSaving: false,
  error: null,

  // Actions
  setSettings: (settings) => set({ settings }),

  updateSettings: (updates) => set((state) => ({
    settings: state.settings ? { ...state.settings, ...updates } : updates,
  })),

  setLoading: (isLoading) => set({ isLoading }),

  setSaving: (isSaving) => set({ isSaving }),

  setError: (error) => set({ error }),
}));

export default useSettingsStore;
