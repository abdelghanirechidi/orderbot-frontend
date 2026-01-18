import { create } from 'zustand';
import * as messagingApi from '../api/messaging';

const useMessagingStore = create((set, get) => ({
  unreadCount: 0,
  lastFetch: null,

  setUnreadCount: (count) => set({ unreadCount: count }),

  incrementUnread: () => set((state) => ({ unreadCount: state.unreadCount + 1 })),

  resetUnread: () => set({ unreadCount: 0 }),

  fetchUnreadCount: async () => {
    try {
      const data = await messagingApi.getUnreadCount();
      set({ unreadCount: data.count || 0, lastFetch: Date.now() });
      return data.count || 0;
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
      return 0;
    }
  },
}));

export default useMessagingStore;
