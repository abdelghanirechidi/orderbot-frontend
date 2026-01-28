import { useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import useAuthStore from '../stores/authStore';
import useOrdersStore from '../stores/ordersStore';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';
const HEARTBEAT_INTERVAL = 30000; // 30 seconds

const useRealtime = () => {
  const { token, isAuthenticated } = useAuthStore();
  const [connected, setConnected] = useState(false);
  const [adminOnline, setAdminOnline] = useState(false);
  const socketRef = useRef(null);
  const heartbeatRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    // Create socket connection
    // SECURITY: Token is now in httpOnly cookie, socket.io receives it automatically
    const socket = io(WS_URL, {
      auth: { token: 'cookie' }, // Placeholder - real token sent via cookie
      withCredentials: true, // Include httpOnly cookie
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected');
      setConnected(true);

      // Check admin status immediately on connect
      socket.emit('check_admin_status');

      // Start heartbeat to keep online status alive in Redis
      heartbeatRef.current = setInterval(() => {
        socket.emit('heartbeat');
      }, HEARTBEAT_INTERVAL);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setConnected(false);

      // Stop heartbeat
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnected(false);
    });

    // Admin online status updates
    socket.on('admin_online_status', ({ isOnline }) => {
      console.log('Admin online status:', isOnline);
      setAdminOnline(isOnline);
    });

    // Order events - use getState() to access store functions directly
    // This avoids re-creating socket listeners when store functions change
    socket.on('new_order', (order) => {
      console.log('New order received:', order);
      useOrdersStore.getState().addOrder(order);
      playNotificationSound();
      showBrowserNotification('Nouvelle commande', `Commande ${order.orderNumber} - ${order.customerName}`);
    });

    socket.on('order_updated', (order) => {
      console.log('Order updated:', order);
      useOrdersStore.getState().updateOrder(order.id, order);
    });

    socket.on('order_cancelled', (data) => {
      console.log('Order cancelled:', data);
      const { orderId, customerCode, orderNumber, customerName, reason } = data;

      // Use updateOrderStatus to properly update summary counters
      useOrdersStore.getState().updateOrderStatus(orderId, 'CANCELLED');

      // Play sound and show notification
      playNotificationSound();
      showBrowserNotification(
        'Commande annulée',
        `#${customerCode || orderNumber?.slice(-6) || '---'} - ${customerName || 'Client'}${reason ? ` (${reason})` : ''}`
      );
    });

    return () => {
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token]); // Only depend on auth state, not store functions

  // Function to check admin status on demand
  const checkAdminStatus = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('check_admin_status');
    }
  }, []);

  return {
    socket: socketRef.current,
    connected,
    adminOnline,
    checkAdminStatus,
  };
};

// Notification helpers
const playNotificationSound = () => {
  try {
    const audio = new Audio('/sounds/notification.mp3');
    audio.volume = 0.5;
    audio.play().catch(() => {
      // Ignore autoplay errors
    });
  } catch (e) {
    console.error('Failed to play notification sound:', e);
  }
};

const showBrowserNotification = (title, body) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/vite.svg' });
  }
};

export const requestNotificationPermission = async () => {
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission();
  }
};

export default useRealtime;
