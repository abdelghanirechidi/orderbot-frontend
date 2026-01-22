import { create } from 'zustand';

// Generate distinctive notification sound using Web Audio API (restaurant bell style)
const generateNotificationSound = (volume = 0.5) => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    // Create multiple oscillators for a richer bell sound
    const playBell = (startTime, frequency, duration) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, startTime);

      // Bell envelope - quick attack, slow decay
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      oscillator.start(startTime);
      oscillator.stop(startTime + duration);
    };

    const now = audioContext.currentTime;

    // Triple ding - restaurant order bell pattern
    // First ding
    playBell(now, 1200, 0.4);
    playBell(now, 2400, 0.3); // Harmonic

    // Second ding (slightly higher)
    playBell(now + 0.25, 1400, 0.4);
    playBell(now + 0.25, 2800, 0.3);

    // Third ding (highest)
    playBell(now + 0.5, 1600, 0.5);
    playBell(now + 0.5, 3200, 0.35);

  } catch (e) {
    console.error('Failed to play notification sound:', e);
  }
};

// Play notification sound (tries mp3 first, falls back to generated sound)
const playNotificationSound = async (soundEnabled = true, volume = 0.5) => {
  if (!soundEnabled) return;

  try {
    const audio = new Audio('/sounds/notification.mp3');
    audio.volume = volume;
    await audio.play();
  } catch (e) {
    // Fallback to generated sound
    generateNotificationSound(volume);
  }
};

// Vibrate device (for mobile)
const vibrateDevice = (enabled = true) => {
  if (!enabled || !navigator.vibrate) return;
  // Pattern: vibrate 200ms, pause 100ms, vibrate 200ms, pause 100ms, vibrate 300ms
  navigator.vibrate([200, 100, 200, 100, 300]);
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
  soundVolume: 0.5,
  vibrationEnabled: true,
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

    // Play sound, vibrate, and show browser notification
    const state = get();
    if (state.soundEnabled) {
      playNotificationSound(true, state.soundVolume);
    }

    if (state.vibrationEnabled) {
      vibrateDevice(true);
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

  // Set sound volume (0 to 1)
  setSoundVolume: (volume) => {
    set({ soundVolume: Math.max(0, Math.min(1, volume)) });
    localStorage.setItem('notification-sound-volume', JSON.stringify(volume));
  },

  // Toggle vibration
  setVibrationEnabled: (enabled) => {
    set({ vibrationEnabled: enabled });
    localStorage.setItem('notification-vibration-enabled', JSON.stringify(enabled));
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
    const soundVolume = localStorage.getItem('notification-sound-volume');
    const vibrationEnabled = localStorage.getItem('notification-vibration-enabled');
    const browserEnabled = localStorage.getItem('browser-notifications-enabled');

    set({
      soundEnabled: soundEnabled !== null ? JSON.parse(soundEnabled) : true,
      soundVolume: soundVolume !== null ? JSON.parse(soundVolume) : 0.5,
      vibrationEnabled: vibrationEnabled !== null ? JSON.parse(vibrationEnabled) : true,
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
    playNotificationSound(state.soundEnabled, state.soundVolume);
    if (state.vibrationEnabled) {
      vibrateDevice(true);
    }
    if (state.browserNotificationsEnabled) {
      showBrowserNotification('Test de notification', 'Nouvelle commande de test !');
    }
  }
}));

export { playNotificationSound, showBrowserNotification, requestNotificationPermission, vibrateDevice };
export default useNotificationStore;
