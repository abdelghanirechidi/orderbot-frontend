import { create } from 'zustand';

// ============================================
// 5 NOTIFICATION SOUND TYPES — all generated via Web Audio API
// ============================================

const SOUND_TYPES = {
  classic: { name: 'Cloche classique', emoji: '🔔' },
  gentle: { name: 'Carillon doux', emoji: '🎵' },
  alert: { name: 'Alerte rapide', emoji: '⚡' },
  kitchen: { name: 'Cloche cuisine', emoji: '🍳' },
  digital: { name: 'Ping digital', emoji: '📱' },
};

// Helper: create oscillator with envelope
const playTone = (ctx, startTime, freq, duration, volume, type = 'sine') => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.start(startTime);
  osc.stop(startTime + duration);
};

// Sound 1: Classic Bell — triple ding ascending
const playClassicBell = (volume) => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  playTone(ctx, now, 1200, 0.4, volume);
  playTone(ctx, now, 2400, 0.3, volume * 0.5);
  playTone(ctx, now + 0.25, 1400, 0.4, volume);
  playTone(ctx, now + 0.25, 2800, 0.3, volume * 0.5);
  playTone(ctx, now + 0.5, 1600, 0.5, volume);
  playTone(ctx, now + 0.5, 3200, 0.35, volume * 0.5);
};

// Sound 2: Gentle Chime — soft ascending tones with triangle waves
const playGentleChime = (volume) => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  playTone(ctx, now, 523, 0.6, volume * 0.7, 'triangle');       // C5
  playTone(ctx, now + 0.2, 659, 0.6, volume * 0.7, 'triangle'); // E5
  playTone(ctx, now + 0.4, 784, 0.8, volume * 0.8, 'triangle'); // G5
  playTone(ctx, now + 0.6, 1047, 1.0, volume * 0.6, 'triangle'); // C6
};

// Sound 3: Alert Buzz — quick double beep, attention-grabbing
const playAlertBuzz = (volume) => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  playTone(ctx, now, 880, 0.15, volume, 'square');
  playTone(ctx, now, 1760, 0.12, volume * 0.3, 'square');
  playTone(ctx, now + 0.2, 880, 0.15, volume, 'square');
  playTone(ctx, now + 0.2, 1760, 0.12, volume * 0.3, 'square');
  playTone(ctx, now + 0.5, 1100, 0.3, volume * 0.8, 'square');
};

// Sound 4: Kitchen Bell — deep resonant ding-dong
const playKitchenBell = (volume) => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  // Low ding
  playTone(ctx, now, 600, 0.8, volume);
  playTone(ctx, now, 1200, 0.6, volume * 0.4);
  playTone(ctx, now, 1800, 0.4, volume * 0.2);
  // Higher dong
  playTone(ctx, now + 0.4, 800, 0.8, volume);
  playTone(ctx, now + 0.4, 1600, 0.6, volume * 0.4);
  playTone(ctx, now + 0.4, 2400, 0.4, volume * 0.2);
};

// Sound 5: Digital Ping — modern short notification
const playDigitalPing = (volume) => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  playTone(ctx, now, 1400, 0.12, volume * 0.8, 'sine');
  playTone(ctx, now + 0.08, 1800, 0.15, volume, 'sine');
  playTone(ctx, now + 0.08, 3600, 0.1, volume * 0.3, 'sine');
};

const SOUND_PLAYERS = {
  classic: playClassicBell,
  gentle: playGentleChime,
  alert: playAlertBuzz,
  kitchen: playKitchenBell,
  digital: playDigitalPing,
};

// Play notification sound by type
const playNotificationSound = (soundEnabled = true, volume = 0.5, soundType = 'classic') => {
  if (!soundEnabled) return;

  try {
    const player = SOUND_PLAYERS[soundType] || SOUND_PLAYERS.classic;
    player(Math.max(0.01, Math.min(1, volume)));
  } catch (e) {
    console.error('Failed to play notification sound:', e);
  }
};

// Vibrate device (for mobile)
const vibrateDevice = (enabled = true) => {
  if (!enabled || !navigator.vibrate) return;
  navigator.vibrate([200, 100, 200, 100, 300]);
};

// Show browser notification (works even when tab is in background)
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
      silent: false,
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
  soundType: 'classic',
  vibrationEnabled: true,
  browserNotificationsEnabled: true,
  backgroundAlertsEnabled: true,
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

    const state = get();

    // Play sound (works even in background tabs for most browsers)
    if (state.soundEnabled) {
      playNotificationSound(true, state.soundVolume, state.soundType);
    }

    if (state.vibrationEnabled) {
      vibrateDevice(true);
    }

    // Browser notification — shows in system tray even when tab is in background
    if (state.browserNotificationsEnabled && state.permissionGranted) {
      const isBackground = document.hidden || !document.hasFocus();
      showBrowserNotification(notification.title, notification.body, {
        onClick: notification.onClick,
        // Keep notification visible longer when in background
        requireInteraction: isBackground && state.backgroundAlertsEnabled,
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

  // Set sound type
  setSoundType: (type) => {
    set({ soundType: type });
    localStorage.setItem('notification-sound-type', JSON.stringify(type));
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

  // Toggle background alerts
  setBackgroundAlertsEnabled: (enabled) => {
    set({ backgroundAlertsEnabled: enabled });
    localStorage.setItem('background-alerts-enabled', JSON.stringify(enabled));
  },

  // Set permission status
  setPermissionGranted: (granted) => {
    set({ permissionGranted: granted });
  },

  // Initialize from localStorage
  initialize: async () => {
    const soundEnabled = localStorage.getItem('notification-sound-enabled');
    const soundVolume = localStorage.getItem('notification-sound-volume');
    const soundType = localStorage.getItem('notification-sound-type');
    const vibrationEnabled = localStorage.getItem('notification-vibration-enabled');
    const browserEnabled = localStorage.getItem('browser-notifications-enabled');
    const backgroundAlerts = localStorage.getItem('background-alerts-enabled');

    set({
      soundEnabled: soundEnabled !== null ? JSON.parse(soundEnabled) : true,
      soundVolume: soundVolume !== null ? JSON.parse(soundVolume) : 0.5,
      soundType: soundType !== null ? JSON.parse(soundType) : 'classic',
      vibrationEnabled: vibrationEnabled !== null ? JSON.parse(vibrationEnabled) : true,
      browserNotificationsEnabled: browserEnabled !== null ? JSON.parse(browserEnabled) : true,
      backgroundAlertsEnabled: backgroundAlerts !== null ? JSON.parse(backgroundAlerts) : true,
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

  // Test notification with current settings
  testNotification: () => {
    const state = get();
    playNotificationSound(state.soundEnabled, state.soundVolume, state.soundType);
    if (state.vibrationEnabled) {
      vibrateDevice(true);
    }
    if (state.browserNotificationsEnabled && state.permissionGranted) {
      showBrowserNotification('Test de notification', 'Nouvelle commande de test !');
    }
  },

  // Preview a specific sound type (for settings picker)
  previewSound: (type) => {
    const state = get();
    playNotificationSound(true, state.soundVolume, type);
  },
}));

export { SOUND_TYPES, playNotificationSound, showBrowserNotification, requestNotificationPermission, vibrateDevice };
export default useNotificationStore;
