import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../stores/authStore';
import useOrdersStore from '../../stores/ordersStore';
import useNotificationStore from '../../stores/notificationStore';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

const RealtimeProvider = ({ children }) => {
  const navigate = useNavigate();
  const { token, isAuthenticated } = useAuthStore();
  const { addOrder, updateOrder } = useOrdersStore();
  const { addNotification, initialize: initNotifications } = useNotificationStore();
  const socketRef = useRef(null);
  const connectedRef = useRef(false);

  // Initialize notifications on mount
  useEffect(() => {
    initNotifications();
  }, [initNotifications]);

  // Socket connection
  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    // Prevent duplicate connections
    if (socketRef.current?.connected) {
      return;
    }

    // SECURITY: Token is now in httpOnly cookie, socket.io receives it automatically
    const socket = io(WS_URL, {
      auth: { token: 'cookie' }, // Placeholder - real token sent via cookie
      withCredentials: true, // Include httpOnly cookie
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[RealtimeProvider] Socket connected');
      connectedRef.current = true;
    });

    socket.on('disconnect', (reason) => {
      console.log('[RealtimeProvider] Socket disconnected:', reason);
      connectedRef.current = false;
    });

    socket.on('connect_error', (error) => {
      console.error('[RealtimeProvider] Socket connection error:', error);
      connectedRef.current = false;
    });

    // New order event
    socket.on('new_order', (order) => {
      console.log('[RealtimeProvider] New order received:', order);

      // Add to orders store
      addOrder(order);

      // Create notification
      addNotification({
        type: 'new_order',
        title: 'Nouvelle commande !',
        body: `Commande ${order.orderNumber} - ${order.customerName || 'Client'} - ${order.total}`,
        orderId: order.id,
        order,
        onClick: () => navigate('/dashboard')
      });
    });

    // Order updated event
    socket.on('order_updated', (order) => {
      console.log('[RealtimeProvider] Order updated:', order);
      updateOrder(order.id, order);
    });

    // Order cancelled event
    socket.on('order_cancelled', (data) => {
      console.log('[RealtimeProvider] Order cancelled:', data);
      const { orderId, orderNumber, customerCode, customerName, reason } = data;

      // Update order status (this updates the summary counters)
      useOrdersStore.getState().updateOrderStatus(orderId, 'CANCELLED');

      // Show notification for cancelled order
      addNotification({
        type: 'order_cancelled',
        title: 'Commande annulée',
        body: `#${customerCode || orderNumber?.slice(-6) || '---'} - ${customerName || 'Client'}${reason ? ` (${reason})` : ''}`,
        orderId,
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      connectedRef.current = false;
    };
  }, [isAuthenticated, token, addOrder, updateOrder, addNotification, navigate]);

  return children;
};

export default RealtimeProvider;
