import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ChefHat,
  X,
  Bell,
  BellOff,
  Clock,
  Truck,
  ShoppingBag,
  UtensilsCrossed,
  Play,
  Check,
  AlertCircle,
  User,
  MessageSquare,
  Undo2,
  GripVertical
} from 'lucide-react';
import { getOrders, updateOrderStatus } from '../api/orders';
import useOrdersStore from '../stores/ordersStore';
import useAuthStore from '../stores/authStore';
import { io } from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

// Status configurations
const STATUS_CONFIG = {
  NEW: {
    color: 'bg-amber-500',
    borderColor: 'border-amber-500',
    textColor: 'text-amber-500',
    bgLight: 'bg-amber-500/10',
    label: 'Nouvelles',
    nextStatus: 'PREPARING',
    nextLabel: 'Commencer',
    nextIcon: Play,
  },
  ACCEPTED: {
    color: 'bg-amber-500',
    borderColor: 'border-amber-500',
    textColor: 'text-amber-500',
    bgLight: 'bg-amber-500/10',
    label: 'Acceptées',
    nextStatus: 'PREPARING',
    nextLabel: 'Commencer',
    nextIcon: Play,
  },
  PREPARING: {
    color: 'bg-sky-500',
    borderColor: 'border-sky-500',
    textColor: 'text-sky-500',
    bgLight: 'bg-sky-500/10',
    label: 'En préparation',
    nextStatus: 'READY',
    nextLabel: 'Prêt',
    nextIcon: Check,
  },
  READY: {
    color: 'bg-emerald-500',
    borderColor: 'border-emerald-500',
    textColor: 'text-emerald-500',
    bgLight: 'bg-emerald-500/10',
    label: 'Prêtes',
    nextStatus: 'DELIVERING',
    nextLabel: 'Livrer',
    nextIcon: Truck,
  },
};

// Status mapping for drag targets
const COLUMN_STATUSES = {
  'column-new': 'NEW',
  'column-preparing': 'PREPARING',
  'column-ready': 'READY',
};

// Delivery type icons and labels
const DELIVERY_CONFIG = {
  DELIVERY: { icon: Truck, label: 'Livraison', color: 'text-blue-400' },
  PICKUP: { icon: ShoppingBag, label: 'À emporter', color: 'text-purple-400' },
  DINE_IN: { icon: UtensilsCrossed, label: 'Sur place', color: 'text-green-400' },
};

// Format time elapsed
const formatTimeElapsed = (createdAt) => {
  const now = new Date();
  const created = new Date(createdAt);
  const diffMs = now - created;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "À l'instant";
  if (diffMins < 60) return `${diffMins} min`;

  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return `${hours}h${mins > 0 ? ` ${mins}m` : ''}`;
};

// Get urgency level
const getUrgency = (createdAt) => {
  const diffMins = Math.floor((new Date() - new Date(createdAt)) / 60000);
  if (diffMins > 20) return 'critical';
  if (diffMins > 10) return 'warning';
  return 'normal';
};

// Order Card Component with drag support - Mobile optimized (drag disabled on mobile/tablet)
const OrderCard = ({ order, onStatusChange, isUpdating, onDragStart, onDragEnd, isDragging }) => {
  const statusConfig = STATUS_CONFIG[order.status] || STATUS_CONFIG.NEW;
  const deliveryConfig = DELIVERY_CONFIG[order.deliveryType] || DELIVERY_CONFIG.PICKUP;
  const DeliveryIcon = deliveryConfig.icon;
  const NextIcon = statusConfig.nextIcon;
  const urgency = getUrgency(order.createdAt);
  const cardRef = useRef(null);

  // HTML5 Drag handling (desktop only)
  const handleDragStart = (e) => {
    e.dataTransfer.setData('orderId', order.id);
    e.dataTransfer.setData('orderStatus', order.status);
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(order.id, order.status);

    // Add visual feedback
    setTimeout(() => {
      if (cardRef.current) {
        cardRef.current.style.opacity = '0.5';
      }
    }, 0);
  };

  const handleDragEnd = () => {
    if (cardRef.current) {
      cardRef.current.style.opacity = '1';
    }
    onDragEnd();
  };

  // Extract customer code
  const customerCode = order.customerCode ||
    order.orderNumber?.slice(-3) ||
    order.customerPhone?.slice(-3) ||
    '---';

  // Detect if device supports touch (mobile/tablet)
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  return (
    <div
      ref={cardRef}
      draggable={!isTouchDevice}
      onDragStart={!isTouchDevice ? handleDragStart : undefined}
      onDragEnd={!isTouchDevice ? handleDragEnd : undefined}
      className={`
        relative rounded-xl sm:rounded-2xl border-2 ${statusConfig.borderColor}
        bg-zinc-900/80 backdrop-blur-sm overflow-hidden
        transition-all duration-300 hover:shadow-2xl
        ${urgency === 'critical' ? 'animate-pulse-subtle ring-2 ring-red-500/50' : ''}
        ${urgency === 'warning' ? 'ring-2 ring-amber-500/30' : ''}
        ${isDragging ? 'opacity-50 scale-95' : ''}
        ${!isTouchDevice ? 'cursor-grab active:cursor-grabbing hover:scale-[1.02]' : ''}
      `}
    >
      {/* Drag Handle Indicator - Hidden on mobile */}
      <div className="absolute top-2 left-2 text-zinc-600 hidden sm:block">
        <GripVertical size={16} />
      </div>

      {/* Header - Compact on mobile */}
      <div className={`${statusConfig.color} px-2.5 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2`}>
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="text-lg sm:text-2xl font-black text-white tracking-tight shrink-0" title={`Commande #${order.orderNumber}`}>
            #{order.orderNumber?.slice(-6) || order.orderNumber}
          </span>
          <div className={`flex items-center gap-1 ${deliveryConfig.color} bg-black/20 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full`}>
            <DeliveryIcon size={14} className="sm:w-4 sm:h-4" />
            <span className="text-[10px] sm:text-xs font-semibold hidden sm:inline">{deliveryConfig.label}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="bg-black/30 px-3 sm:px-4 py-0.5 sm:py-1 rounded-full flex items-center gap-1.5">
            <Clock size={12} className="sm:w-3.5 sm:h-3.5 text-white/80" />
            <span className={`text-xs sm:text-sm font-bold ${
              urgency === 'critical' ? 'text-red-300' :
              urgency === 'warning' ? 'text-amber-300' : 'text-white'
            }`}>
              {formatTimeElapsed(order.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Customer Code Badge - Inline on mobile, absolute on desktop */}
      <div className="sm:absolute sm:top-16 sm:right-4 px-2.5 sm:px-0 pt-2 sm:pt-0">
        <div className="bg-zinc-800 border border-zinc-700 rounded-lg sm:rounded-xl px-3 sm:px-4 py-1.5 sm:py-2 text-center inline-block sm:block">
          <div className="text-[10px] sm:text-xs text-zinc-500 uppercase tracking-wider">Code</div>
          <div className="text-xl sm:text-3xl font-black text-white tracking-widest">{customerCode}</div>
        </div>
      </div>

      {/* Items List - More compact on mobile */}
      <div className="p-2.5 sm:p-4 space-y-1.5 sm:space-y-2 min-h-[100px] sm:min-h-[180px]">
        {order.items?.map((item, idx) => (
          <div key={idx} className="flex items-start gap-2 sm:gap-3 group">
            <div className={`
              w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl ${statusConfig.bgLight} ${statusConfig.textColor}
              flex items-center justify-center font-black text-sm sm:text-lg shrink-0
              group-hover:scale-110 transition-transform
            `}>
              {item.quantity}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white font-semibold text-sm sm:text-lg leading-tight truncate">
                {item.menuItem?.name || item.name || 'Article'}
              </div>
              {item.notes && (
                <div className="text-amber-400 text-xs sm:text-sm mt-0.5 flex items-center gap-1">
                  <AlertCircle size={10} className="sm:w-3 sm:h-3" />
                  <span className="truncate">{item.notes}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Order Notes - Compact on mobile */}
        {order.notes && (
          <div className="mt-2 sm:mt-4 p-2 sm:p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg sm:rounded-xl">
            <div className="flex items-center gap-1.5 sm:gap-2 text-amber-400 text-xs sm:text-sm font-semibold mb-0.5 sm:mb-1">
              <MessageSquare size={12} className="sm:w-3.5 sm:h-3.5" />
              Note
            </div>
            <p className="text-amber-200 text-xs sm:text-sm line-clamp-2">{order.notes}</p>
          </div>
        )}
      </div>

      {/* Customer Info - Compact on mobile */}
      <div className="px-2.5 sm:px-4 pb-2 sm:pb-3 flex items-center gap-1.5 sm:gap-2 text-zinc-500">
        <User size={12} className="sm:w-3.5 sm:h-3.5" />
        <span className="text-xs sm:text-sm truncate">
          {order.customerName || order.customerPhone || 'Client'}
        </span>
      </div>

      {/* Action Button - Touch-friendly on mobile */}
      {statusConfig.nextStatus && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onStatusChange(order.id, statusConfig.nextStatus);
          }}
          disabled={isUpdating}
          className={`
            w-full py-3 sm:py-4 ${statusConfig.color}
            flex items-center justify-center gap-2 sm:gap-3
            text-white font-bold text-base sm:text-xl uppercase tracking-wide
            hover:brightness-110 active:brightness-90 active:scale-[0.98]
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-all duration-200 touch-target
          `}
        >
          {isUpdating ? (
            <div className="w-5 h-5 sm:w-6 sm:h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <NextIcon size={20} className="sm:w-6 sm:h-6" strokeWidth={2.5} />
              {statusConfig.nextLabel}
            </>
          )}
        </button>
      )}
    </div>
  );
};

// Column Component with drop support - Mobile optimized
const OrderColumn = ({ title, columnId, orders, config, onStatusChange, updatingOrders, onDragStart, onDragEnd, draggingOrderId, draggingOrderStatus, isMobileView }) => {
  const count = orders.length;
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);

    const orderId = e.dataTransfer.getData('orderId');
    const orderStatus = e.dataTransfer.getData('orderStatus');
    const targetStatus = COLUMN_STATUSES[columnId];

    if (orderId && targetStatus && orderStatus !== targetStatus) {
      onStatusChange(orderId, targetStatus);
    }
  };

  // Check if this column can receive the dragged order
  const canReceive = draggingOrderId && draggingOrderStatus !== COLUMN_STATUSES[columnId];

  return (
    <div
      className={`flex flex-col ${isMobileView ? 'h-full' : 'h-full min-w-[260px] lg:min-w-0 flex-1'}`}
      data-column-id={columnId}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Column Header - Hidden on mobile tab view (shown in tabs instead) */}
      {!isMobileView && (
        <div className={`
          flex items-center justify-between px-3 sm:px-4 py-2 sm:py-3 rounded-t-xl sm:rounded-t-2xl
          ${config.bgLight} border-b-2 ${config.borderColor}
        `}>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${config.color} animate-pulse`} />
            <h2 className={`text-base sm:text-xl font-bold ${config.textColor}`}>{title}</h2>
          </div>
          <div className={`
            ${config.color} text-white font-bold text-sm sm:text-lg
            w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center
          `}>
            {count}
          </div>
        </div>
      )}

      {/* Orders List / Drop Zone */}
      <div className={`
        flex-1 overflow-y-auto p-2 sm:p-3 space-y-2 sm:space-y-3
        ${isMobileView ? 'bg-transparent' : 'bg-zinc-950/50 rounded-b-xl sm:rounded-b-2xl'}
        transition-all duration-200
        ${isDragOver && canReceive ? 'ring-2 ring-white/50 bg-zinc-900/80' : ''}
      `}>
        {/* Drop indicator when dragging */}
        {isDragOver && canReceive && (
          <div className={`
            border-2 border-dashed ${config.borderColor} rounded-xl sm:rounded-2xl
            p-6 sm:p-8 text-center ${config.textColor} animate-pulse
          `}>
            <p className="font-semibold text-sm sm:text-base">Déposer ici</p>
          </div>
        )}

        {orders.length === 0 && !isDragOver ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-600 py-8 sm:py-12">
            <ChefHat size={36} className="sm:w-12 sm:h-12 mb-2 sm:mb-3 opacity-50" strokeWidth={1.5} />
            <p className="text-xs sm:text-sm">Aucune commande</p>
          </div>
        ) : (
          orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onStatusChange={onStatusChange}
              isUpdating={updatingOrders.has(order.id)}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              isDragging={draggingOrderId === order.id}
            />
          ))
        )}
      </div>
    </div>
  );
};

// Main Component
const CookModePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [updatingOrders, setUpdatingOrders] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [lastAction, setLastAction] = useState(null); // { orderId, previousStatus, orderNumber }
  const [draggingOrder, setDraggingOrder] = useState({ id: null, status: null });
  const [mobileTab, setMobileTab] = useState('new'); // 'new', 'preparing', 'ready'
  const audioRef = useRef(null);
  const socketRef = useRef(null);

  const { orders, setOrders, addOrder, updateOrderStatus: updateOrderInStore } = useOrdersStore();

  // Clock update
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Play notification sound
  const playNotificationSound = useCallback(() => {
    if (soundEnabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  }, [soundEnabled]);

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    try {
      const response = await getOrders({ limit: 100 });
      setOrders(response.orders || response || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  }, [setOrders]);

  // Socket connection
  useEffect(() => {
    // SECURITY: Token is now in httpOnly cookie, socket.io will receive it automatically
    // We use 'cookie' as a placeholder token since the real token is in the httpOnly cookie
    const { token } = useAuthStore.getState();
    if (!token) return;

    socketRef.current = io(WS_URL, {
      auth: { token: 'cookie' }, // Placeholder - real token sent via cookie
      withCredentials: true, // Include httpOnly cookie
      transports: ['websocket', 'polling'],
    });

    socketRef.current.on('connect', () => {
      console.log('Cook mode connected to socket');
    });

    socketRef.current.on('new_order', (order) => {
      addOrder(order);
      playNotificationSound();
    });

    socketRef.current.on('order_updated', (data) => {
      updateOrderInStore(data.orderId, { status: data.status });
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [addOrder, updateOrderInStore, playNotificationSound]);

  // Initial fetch
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Handle status change with undo tracking
  const handleStatusChange = async (orderId, newStatus) => {
    // Find the order to get its current status
    const order = orders.find(o => o.id === orderId);
    if (!order) {
      toast.error(t('cookMode.orderNotFound'));
      return;
    }

    const previousStatus = order.status;

    setUpdatingOrders((prev) => new Set(prev).add(orderId));

    try {
      await updateOrderStatus(orderId, newStatus);
      updateOrderInStore(orderId, { status: newStatus });

      // Track this action for undo
      setLastAction({
        orderId,
        previousStatus,
        orderNumber: order.orderNumber,
        newStatus
      });

      // Show success feedback
      toast.success(t('cookMode.orderUpdated'));
    } catch (error) {
      console.error('Failed to update order status:', error);
      toast.error(error.response?.data?.error || t('cookMode.updateError'));

      // Revert optimistic update if it was made
      updateOrderInStore(orderId, { status: previousStatus });
    } finally {
      setUpdatingOrders((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  // Undo last action
  const handleUndo = async () => {
    if (!lastAction) return;

    const { orderId, previousStatus } = lastAction;

    setUpdatingOrders((prev) => new Set(prev).add(orderId));

    try {
      await updateOrderStatus(orderId, previousStatus);
      updateOrderInStore(orderId, { status: previousStatus });
      setLastAction(null);
    } catch (error) {
      console.error('Failed to undo:', error);
    } finally {
      setUpdatingOrders((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  // Drag handlers
  const handleDragStart = (orderId, orderStatus) => {
    setDraggingOrder({ id: orderId, status: orderStatus });
  };

  const handleDragEnd = () => {
    setDraggingOrder({ id: null, status: null });
  };

  // Filter orders by status
  const newOrders = orders.filter((o) => ['NEW', 'ACCEPTED'].includes(o.status));
  const preparingOrders = orders.filter((o) => o.status === 'PREPARING');
  const readyOrders = orders.filter((o) => o.status === 'READY');

  // Sort by creation time (oldest first)
  const sortByTime = (a, b) => new Date(a.createdAt) - new Date(b.createdAt);
  newOrders.sort(sortByTime);
  preparingOrders.sort(sortByTime);
  readyOrders.sort(sortByTime);

  // Get restaurant name from localStorage
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const restaurantName = user.restaurant?.name || 'Restaurant';

  return (
    <div className="fixed inset-0 bg-zinc-950 text-white overflow-hidden flex flex-col">
      {/* Toast Notifications */}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#18181b',
            color: '#fff',
            border: '1px solid #27272a',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />

      {/* Notification Sound */}
      <audio ref={audioRef} preload="auto">
        <source src="/sounds/notification.mp3" type="audio/mpeg" />
        <source src="/sounds/notification.wav" type="audio/wav" />
      </audio>

      {/* Header - Compact on mobile */}
      <header className="bg-zinc-900/90 backdrop-blur-md border-b border-zinc-800 px-2 sm:px-4 lg:px-6 py-2 sm:py-3 lg:py-4 shrink-0">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Logo & Restaurant */}
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0">
              <ChefHat size={20} className="text-white sm:w-6 sm:h-6 lg:w-7 lg:h-7" />
            </div>
            <div className="min-w-0 hidden sm:block">
              <h1 className="text-sm sm:text-base lg:text-xl font-bold text-white truncate">{restaurantName}</h1>
              <p className="text-zinc-500 text-xs sm:text-sm hidden lg:block">{t('cookMode.title')}</p>
            </div>
          </div>

          {/* Center: Clock + Undo */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Undo Button - appears when there's a last action */}
            {lastAction && (
              <button
                onClick={handleUndo}
                disabled={updatingOrders.has(lastAction.orderId)}
                className="
                  flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl
                  bg-red-500/20 text-red-400 hover:bg-red-500/30
                  border border-red-500/30 font-semibold text-sm sm:text-base
                  transition-all duration-200 animate-in fade-in touch-target
                  disabled:opacity-50
                "
              >
                <Undo2 size={16} className="sm:w-[18px] sm:h-[18px]" />
                <span className="hidden lg:inline">{t('cookMode.undo')}</span>
                <span className="text-xs opacity-75">#{lastAction.orderNumber}</span>
              </button>
            )}

            {/* Clock - Compact on mobile, full on desktop */}
            <div className="text-center">
              <div className="text-lg sm:text-2xl lg:text-4xl font-black tracking-tight text-white tabular-nums">
                {currentTime.toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
              <div className="text-zinc-500 text-[10px] sm:text-xs lg:text-sm hidden sm:block">
                {currentTime.toLocaleDateString('fr-FR', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short'
                })}
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3 shrink-0">
            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`
                w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-lg sm:rounded-xl flex items-center justify-center
                transition-all duration-200 touch-target
                ${soundEnabled
                  ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                  : 'bg-zinc-800 text-zinc-500 hover:bg-zinc-700'
                }
              `}
              title={soundEnabled ? t('cookMode.soundEnabled') : t('cookMode.soundDisabled')}
            >
              {soundEnabled ? <Bell size={18} className="sm:w-5 sm:h-5 lg:w-6 lg:h-6" /> : <BellOff size={18} className="sm:w-5 sm:h-5 lg:w-6 lg:h-6" />}
            </button>

            {/* Exit Button */}
            <button
              onClick={() => navigate('/app/dashboard')}
              className="
                h-9 sm:h-10 lg:h-12 px-2.5 sm:px-3 lg:px-5 rounded-lg sm:rounded-xl bg-zinc-800 hover:bg-zinc-700
                flex items-center gap-1.5 sm:gap-2 text-zinc-400 hover:text-white
                transition-all duration-200 touch-target
              "
            >
              <X size={16} className="sm:w-[18px] sm:h-[18px] lg:w-5 lg:h-5" />
              <span className="font-semibold hidden sm:inline text-sm lg:text-base">{t('cookMode.exit')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tab Navigation */}
      <div className="md:hidden bg-zinc-900/80 border-b border-zinc-800 px-2 py-2 shrink-0">
        <div className="flex gap-1.5">
          {[
            { id: 'new', label: t('cookMode.newOrders'), config: STATUS_CONFIG.NEW, count: newOrders.length },
            { id: 'preparing', label: t('cookMode.inProgress'), config: STATUS_CONFIG.PREPARING, count: preparingOrders.length },
            { id: 'ready', label: t('cookMode.ready'), config: STATUS_CONFIG.READY, count: readyOrders.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMobileTab(tab.id)}
              className={`
                flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl
                font-semibold text-sm transition-all duration-200 touch-target
                ${mobileTab === tab.id
                  ? `${tab.config.color} text-white shadow-lg`
                  : 'bg-zinc-800/50 text-zinc-400 hover:bg-zinc-800'
                }
              `}
            >
              <span className="truncate">{tab.label}</span>
              <span className={`
                min-w-[24px] h-5 px-2 rounded-full text-xs font-bold
                flex items-center justify-center
                ${mobileTab === tab.id ? 'bg-white/20' : 'bg-zinc-700'}
              `}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content - Kanban Board */}
      <main className="flex-1 p-2 sm:p-4 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Mobile View - Single Column with Tabs */}
            <div className="md:hidden h-full">
              {mobileTab === 'new' && (
                <OrderColumn
                  title="Nouvelles"
                  columnId="column-new"
                  orders={newOrders}
                  config={STATUS_CONFIG.NEW}
                  onStatusChange={handleStatusChange}
                  updatingOrders={updatingOrders}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  draggingOrderId={draggingOrder.id}
                  draggingOrderStatus={draggingOrder.status}
                  isMobileView={true}
                />
              )}
              {mobileTab === 'preparing' && (
                <OrderColumn
                  title="En préparation"
                  columnId="column-preparing"
                  orders={preparingOrders}
                  config={STATUS_CONFIG.PREPARING}
                  onStatusChange={handleStatusChange}
                  updatingOrders={updatingOrders}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  draggingOrderId={draggingOrder.id}
                  draggingOrderStatus={draggingOrder.status}
                  isMobileView={true}
                />
              )}
              {mobileTab === 'ready' && (
                <OrderColumn
                  title="Prêtes"
                  columnId="column-ready"
                  orders={readyOrders}
                  config={STATUS_CONFIG.READY}
                  onStatusChange={handleStatusChange}
                  updatingOrders={updatingOrders}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  draggingOrderId={draggingOrder.id}
                  draggingOrderStatus={draggingOrder.status}
                  isMobileView={true}
                />
              )}
            </div>

            {/* Desktop/Tablet View - Horizontal scroll on tablet, grid on desktop */}
            <div className="hidden md:block h-full overflow-x-auto lg:overflow-x-visible">
              <div className="flex lg:grid lg:grid-cols-3 gap-3 sm:gap-4 h-full min-w-[780px] lg:min-w-0">
                <OrderColumn
                  title="Nouvelles"
                  columnId="column-new"
                  orders={newOrders}
                  config={STATUS_CONFIG.NEW}
                  onStatusChange={handleStatusChange}
                  updatingOrders={updatingOrders}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  draggingOrderId={draggingOrder.id}
                  draggingOrderStatus={draggingOrder.status}
                  isMobileView={false}
                />
                <OrderColumn
                  title="En préparation"
                  columnId="column-preparing"
                  orders={preparingOrders}
                  config={STATUS_CONFIG.PREPARING}
                  onStatusChange={handleStatusChange}
                  updatingOrders={updatingOrders}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  draggingOrderId={draggingOrder.id}
                  draggingOrderStatus={draggingOrder.status}
                  isMobileView={false}
                />
                <OrderColumn
                  title="Prêtes"
                  columnId="column-ready"
                  orders={readyOrders}
                  config={STATUS_CONFIG.READY}
                  onStatusChange={handleStatusChange}
                  updatingOrders={updatingOrders}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  draggingOrderId={draggingOrder.id}
                  draggingOrderStatus={draggingOrder.status}
                  isMobileView={false}
                />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Summary Footer - Hidden on mobile (info shown in tabs), visible on tablet+ */}
      <footer className="hidden md:block bg-zinc-900/90 backdrop-blur-md border-t border-zinc-800 px-3 sm:px-6 py-2 sm:py-3 shrink-0">
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:gap-8">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-500" />
            <span className="text-zinc-400 text-sm">{t('cookMode.newOrders')}:</span>
            <span className="text-white font-bold">{newOrders.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-sky-500" />
            <span className="text-zinc-400 text-sm">{t('cookMode.inProgress')}:</span>
            <span className="text-white font-bold">{preparingOrders.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-zinc-400 text-sm">{t('cookMode.ready')}:</span>
            <span className="text-white font-bold">{readyOrders.length}</span>
          </div>
          <div className="flex border-l border-zinc-700 pl-6 lg:pl-8 ml-2 lg:ml-4 items-center gap-2">
            <span className="text-zinc-400 text-sm">{t('cookMode.totalActive')}:</span>
            <span className="text-white font-bold">
              {newOrders.length + preparingOrders.length + readyOrders.length}
            </span>
          </div>
        </div>
      </footer>

      {/* Custom Styles */}
      <style>{`
        @keyframes pulse-subtle {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.85; }
        }
        .animate-pulse-subtle {
          animation: pulse-subtle 2s ease-in-out infinite;
        }

        /* Custom scrollbar */
        ::-webkit-scrollbar {
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
};

export default CookModePage;
