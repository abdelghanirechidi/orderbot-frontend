import { create } from 'zustand';

// Generate notification sound using Web Audio API
const generateNotificationSound = () => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.4);
  } catch (e) {
    console.error('Failed to play notification sound:', e);
  }
};

// Play notification sound (tries mp3 first, falls back to generated sound)
const playNotificationSound = async (soundEnabled = true) => {
  if (!soundEnabled) return;

  try {
    const audio = new Audio('/sounds/notification.mp3');
    audio.volume = 0.5;
    await audio.play();
  } catch (e) {
    // Fallback to generated sound
    generateNotificationSound();
  }
};

// Show browser notification
const showBrowserNotification = async (title, body, options = {}) => {
  if (!('Notification' in window)) return;

  if (Notification.permission === 'granted') {
    const notification = new Notification(title, {
      body,
      icon: '/vite.svg',
      badge: '/vite.svg',
      tag: options.tag || 'order-notification',
      renotify: true,
      requireInteraction: options.requireInteraction || false,
      ...options
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
      if (options.onClick) options.onClick();
    };

    return notification;
  }
};

// Request notification permission
const requestNotificationPermission = async () => {
  if ('Notification' in window && Notification.permission === 'default') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  return Notification.permission === 'granted';
};

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  soundEnabled: true,
  browserNotificationsEnabled: true,
  permissionGranted: false,

  // Add a new notification
  addNotification: (notification) => {
    const newNotification = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      read: false,
      ...notification
    };

    set((state) => ({
      notifications: [newNotification, ...state.notifications].slice(0, 50),
      unreadCount: state.unreadCount + 1
    }));

    // Play sound and show browser notification
    const state = get();
    if (state.soundEnabled) {
      playNotificationSound(true);
    }

    if (state.browserNotificationsEnabled && state.permissionGranted) {
      showBrowserNotification(notification.title, notification.body, {
        onClick: notification.onClick
      });
    }

    return newNotification;
  },

  // Mark notification as read
  markAsRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1)
    }));
  },

  // Mark all as read
  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0
    }));
  },

  // Remove a single notification
  removeNotification: (id) => {
    set((state) => {
      const notification = state.notifications.find((n) => n.id === id);
      const wasUnread = notification && !notification.read;
      return {
        notifications: state.notifications.filter((n) => n.id !== id),
        unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount
      };
    });
  },

  // Clear all notifications
  clearAll: () => {
    set({ notifications: [], unreadCount: 0 });
  },

  // Toggle sound
  setSoundEnabled: (enabled) => {
    set({ soundEnabled: enabled });
    localStorage.setItem('notification-sound-enabled', JSON.stringify(enabled));
  },

  // Toggle browser notifications
  setBrowserNotificationsEnabled: (enabled) => {
    set({ browserNotificationsEnabled: enabled });
    localStorage.setItem('browser-notifications-enabled', JSON.stringify(enabled));
  },

  // Set permission status
  setPermissionGranted: (granted) => {
    set({ permissionGranted: granted });
  },

  // Initialize from localStorage
  initialize: async () => {
    const soundEnabled = localStorage.getItem('notification-sound-enabled');
    const browserEnabled = localStorage.getItem('browser-notifications-enabled');

    set({
      soundEnabled: soundEnabled !== null ? JSON.parse(soundEnabled) : true,
      browserNotificationsEnabled: browserEnabled !== null ? JSON.parse(browserEnabled) : true
    });

    const granted = await requestNotificationPermission();
    set({ permissionGranted: granted });
  },

  // Request permission
  requestPermission: async () => {
    const granted = await requestNotificationPermission();
    set({ permissionGranted: granted });
    return granted;
  },

  // Test notification
  testNotification: () => {
    const state = get();
    playNotificationSound(state.soundEnabled);
    if (state.browserNotificationsEnabled) {
      showBrowserNotification('Test de notification', 'Les notifications fonctionnent correctement !');
    }
  }
}));

export { playNotificationSound, showBrowserNotification, requestNotificationPermission };
export default useNotificationStore;
