import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import useAuthStore from '../stores/authStore';
import useOrdersStore from '../stores/ordersStore';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

const useRealtime = () => {
  const { token, isAuthenticated } = useAuthStore();
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    // Create socket connection
    const socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected');
      setConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnected(false);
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

    socket.on('order_cancelled', ({ orderId }) => {
      console.log('Order cancelled:', orderId);
      useOrdersStore.getState().updateOrder(orderId, { status: 'CANCELLED' });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token]); // Only depend on auth state, not store functions

  return {
    socket: socketRef.current,
    connected,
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
