import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  closestCenter,
  rectIntersection,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import {
  ChefHat,
  X,
  Bell,
  BellOff,
  Clock,
  Undo2,
  Sun,
  Moon,
} from 'lucide-react';
import { getOrders, updateOrderStatus } from '../api/orders';
import useOrdersStore from '../stores/ordersStore';
import useAuthStore from '../stores/authStore';
import useThemeStore from '../stores/themeStore';
import useNotificationStore, { playNotificationSound as playSound } from '../stores/notificationStore';
import { io } from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast';

import CookStatsBar from '../components/cook/CookStatsBar';
import PaginatedColumn from '../components/cook/PaginatedColumn';
import { CompactOrderCardOverlay, getUrgency } from '../components/cook/CompactOrderCard';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';

// Mobile floating drop target — appears when dragging on mobile
const MobileDropTarget = ({ columnId, label, config, count }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: columnId,
    data: { status: { 'column-new': 'NEW', 'column-preparing': 'PREPARING', 'column-ready': 'READY' }[columnId] },
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex-1 flex items-center justify-center gap-1.5 py-3 rounded-lg
        border-2 border-dashed transition-all duration-150
        ${isOver
          ? `${config.color} border-transparent text-white scale-105 shadow-lg`
          : `${config.borderColor} ${config.textColor} bg-zinc-100/50 dark:bg-zinc-900/50`
        }
      `}
    >
      <span className="font-bold text-xs">{label}</span>
      <span className="text-[10px] opacity-70">({count})</span>
    </div>
  );
};

// Status configurations
const STATUS_CONFIG = {
  NEW: {
    color: 'bg-amber-500',
    borderColor: 'border-amber-500',
    textColor: 'text-amber-500',
    bgLight: 'bg-amber-500/10',
    label: 'Nouvelles',
  },
  ACCEPTED: {
    color: 'bg-amber-500',
    borderColor: 'border-amber-500',
    textColor: 'text-amber-500',
    bgLight: 'bg-amber-500/10',
    label: 'Acceptées',
  },
  PREPARING: {
    color: 'bg-sky-500',
    borderColor: 'border-sky-500',
    textColor: 'text-sky-500',
    bgLight: 'bg-sky-500/10',
    label: 'En préparation',
  },
  READY: {
    color: 'bg-emerald-500',
    borderColor: 'border-emerald-500',
    textColor: 'text-emerald-500',
    bgLight: 'bg-emerald-500/10',
    label: 'Prêtes',
  },
};

// Column status mapping
const COLUMN_STATUSES = {
  'column-new': 'NEW',
  'column-preparing': 'PREPARING',
  'column-ready': 'READY',
};

const CookModePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useThemeStore();
  const { soundEnabled, setSoundEnabled, soundVolume, soundType } = useNotificationStore();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [updatingOrders, setUpdatingOrders] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [lastAction, setLastAction] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [mobileTab, setMobileTab] = useState('new');
  const socketRef = useRef(null);
  const newOrderCountRef = useRef(0); // Track new order arrivals for smart alerts

  const { orders, setOrders, addOrder, updateOrderStatus: updateOrderInStore } = useOrdersStore();

  // @dnd-kit sensors: PointerSensor handles mouse+pen on desktop, TouchSensor for mobile
  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 200, tolerance: 5 },
  });
  const sensors = useSensors(pointerSensor, touchSensor);

  // Clock update — every 30s is enough (cards have their own urgency calc)
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  // Play notification sound (uses persisted settings from notification store)
  const playNotificationSound = useCallback(() => {
    playSound(soundEnabled, soundVolume, soundType);
  }, [soundEnabled, soundVolume, soundType]);

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    try {
      const response = await getOrders({ limit: 200 });
      setOrders(response.orders || response || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setIsLoading(false);
    }
  }, [setOrders]);

  // Socket connection
  useEffect(() => {
    const { token } = useAuthStore.getState();
    if (!token) return;

    socketRef.current = io(WS_URL, {
      auth: { token: 'cookie' },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socketRef.current.on('connect', () => {
      console.log('Cook mode connected to socket');
    });

    socketRef.current.on('new_order', (order) => {
      addOrder(order);
      newOrderCountRef.current += 1;

      // Smart alerts: at high volume, only sound every 5th order
      const totalActive = useOrdersStore.getState().orders.filter(
        o => !['DELIVERED', 'CANCELLED'].includes(o.status)
      ).length;

      if (totalActive < 10) {
        playNotificationSound();
      } else if (newOrderCountRef.current % 5 === 0) {
        playNotificationSound();
      }
    });

    socketRef.current.on('order_updated', (data) => {
      updateOrderInStore(data.orderId, data.status);

      // Cancel active drag if the dragged order was updated externally
      if (activeId === data.orderId) {
        setActiveId(null);
        toast('Commande mise à jour par un autre utilisateur', { icon: '⚠️' });
      }
    });

    socketRef.current.on('order_cancelled', (data) => {
      updateOrderInStore(data.orderId, 'CANCELLED');
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [addOrder, updateOrderInStore, playNotificationSound, activeId]);

  // Initial fetch
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Handle status change with undo tracking
  const handleStatusChange = async (orderId, newStatus) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) {
      toast.error(t('cookMode.orderNotFound'));
      return;
    }

    const previousStatus = order.status;
    setUpdatingOrders((prev) => new Set(prev).add(orderId));

    // Optimistic update
    updateOrderInStore(orderId, newStatus);

    try {
      await updateOrderStatus(orderId, newStatus);

      setLastAction({
        orderId,
        previousStatus,
        orderNumber: order.orderNumber,
        newStatus,
      });

      toast.success(t('cookMode.orderUpdated'));
    } catch (error) {
      console.error('Failed to update order status:', error);
      toast.error(error.response?.data?.error || t('cookMode.updateError'));
      // Revert optimistic update
      updateOrderInStore(orderId, previousStatus);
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
      updateOrderInStore(orderId, previousStatus);
      setLastAction(null);
      toast.success('Action annulée');
    } catch (error) {
      console.error('Failed to undo:', error);
      toast.error('Impossible d\'annuler');
    } finally {
      setUpdatingOrders((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  // Batch action: start up to 5 NEW orders → PREPARING
  const handleBatchStart = async () => {
    const newOrds = orders
      .filter(o => ['NEW', 'ACCEPTED'].includes(o.status))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(0, 5);

    if (newOrds.length === 0) return;

    const ids = new Set(newOrds.map(o => o.id));
    setUpdatingOrders(prev => new Set([...prev, ...ids]));

    // Optimistic update all
    newOrds.forEach(o => updateOrderInStore(o.id, 'PREPARING'));

    const results = await Promise.allSettled(
      newOrds.map(o => updateOrderStatus(o.id, 'PREPARING'))
    );

    // Revert failures
    results.forEach((result, idx) => {
      if (result.status === 'rejected') {
        updateOrderInStore(newOrds[idx].id, newOrds[idx].status);
      }
    });

    setUpdatingOrders(prev => {
      const next = new Set(prev);
      ids.forEach(id => next.delete(id));
      return next;
    });

    const successCount = results.filter(r => r.status === 'fulfilled').length;
    if (successCount > 0) {
      toast.success(`${successCount} commande${successCount > 1 ? 's' : ''} démarrée${successCount > 1 ? 's' : ''}`);
    }
  };

  // @dnd-kit handlers
  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const orderId = active.id;
    const orderData = active.data.current;
    const targetStatus = over.data.current?.status || COLUMN_STATUSES[over.id];

    if (!targetStatus || orderData?.status === targetStatus) return;

    handleStatusChange(orderId, targetStatus);
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  // Filter orders by status
  const newOrders = useMemo(() =>
    orders.filter(o => ['NEW', 'ACCEPTED'].includes(o.status)),
    [orders]
  );
  const preparingOrders = useMemo(() =>
    orders.filter(o => o.status === 'PREPARING'),
    [orders]
  );
  const readyOrders = useMemo(() =>
    orders.filter(o => o.status === 'READY'),
    [orders]
  );

  // Critical order count (>15min and not READY/DELIVERED/CANCELLED)
  const criticalCount = useMemo(() => {
    return orders.filter(o => {
      if (['DELIVERED', 'CANCELLED', 'READY'].includes(o.status)) return false;
      return getUrgency(o.createdAt) === 'critical';
    }).length;
  }, [orders, currentTime]);

  // Active order for DragOverlay
  const activeOrder = activeId ? orders.find(o => o.id === activeId) : null;
  const activeOrderConfig = activeOrder ? (STATUS_CONFIG[activeOrder.status] || STATUS_CONFIG.NEW) : null;

  // Restaurant name
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const restaurantName = user.restaurant?.name || 'Restaurant';

  return (
    <div className="fixed inset-0 bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-white overflow-hidden flex flex-col">
      {/* Toast Notifications */}
      <Toaster
        position="bottom-center"
        containerStyle={{ bottom: lastAction ? '5rem' : '1.5rem' }}
        toastOptions={{
          duration: 2500,
          style: {
            background: theme === 'dark' ? '#18181b' : '#ffffff',
            color: theme === 'dark' ? '#fff' : '#18181b',
            border: theme === 'dark' ? '1px solid #27272a' : '1px solid #e4e4e7',
            fontSize: '13px',
            fontWeight: 600,
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />

      <DndContext
        sensors={sensors}
        collisionDetection={(args) => {
          // Use closestCenter anchored to actual pointer position (not the original card rect)
          // This ensures the target column is detected even across gaps between columns
          if (args.pointerCoordinates) {
            const { x, y } = args.pointerCoordinates;
            return closestCenter({
              ...args,
              collisionRect: { left: x, top: y, right: x + 1, bottom: y + 1, width: 1, height: 1 },
            });
          }
          return rectIntersection(args);
        }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        {/* Header — Compact, functional */}
        <header className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-2 sm:px-4 lg:px-6 py-2 sm:py-3 shrink-0">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Logo & Restaurant */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center shrink-0">
                <ChefHat size={20} className="text-white sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0 hidden sm:block">
                <h1 className="text-sm lg:text-base font-black text-zinc-900 dark:text-white truncate tracking-tight">{restaurantName}</h1>
                <p className="text-zinc-400 dark:text-zinc-500 text-[10px] lg:text-xs">{t('cookMode.title')}</p>
              </div>
            </div>

            {/* Center: Clock */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="text-center">
                <div className="text-lg sm:text-2xl lg:text-3xl font-black tracking-tight text-zinc-900 dark:text-white tabular-nums">
                  {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="text-zinc-400 dark:text-zinc-600 text-[9px] sm:text-[10px] hidden sm:block">
                  {currentTime.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                </div>
              </div>
            </div>

            {/* Right: Theme + Sound + Exit */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={toggleTheme}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-all duration-150 active:scale-95 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`
                  w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center
                  transition-all duration-150 active:scale-95
                  ${soundEnabled
                    ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/25'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-zinc-200 dark:border-zinc-700'
                  }
                `}
                title={soundEnabled ? t('cookMode.soundEnabled') : t('cookMode.soundDisabled')}
              >
                {soundEnabled ? <Bell size={18} /> : <BellOff size={18} />}
              </button>

              <button
                onClick={() => navigate('/app/dashboard')}
                className="
                  h-9 sm:h-10 px-2.5 sm:px-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700
                  flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white
                  transition-all duration-150 active:scale-95 border border-zinc-200 dark:border-zinc-700
                "
              >
                <X size={16} />
                <span className="font-bold hidden sm:inline text-xs">{t('cookMode.exit')}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Stats Bar */}
        <CookStatsBar
          newCount={newOrders.length}
          preparingCount={preparingOrders.length}
          readyCount={readyOrders.length}
          criticalCount={criticalCount}
        />

        {/* Mobile Tab Navigation — shows drop targets when dragging */}
        <div className="md:hidden bg-white/60 dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 px-2 py-2 shrink-0">
          {activeId ? (
            /* During drag: show drop targets for ALL columns */
            <div className="flex gap-1.5">
              <MobileDropTarget
                columnId="column-new"
                label={t('cookMode.newOrders')}
                config={STATUS_CONFIG.NEW}
                count={newOrders.length}
              />
              <MobileDropTarget
                columnId="column-preparing"
                label={t('cookMode.inProgress')}
                config={STATUS_CONFIG.PREPARING}
                count={preparingOrders.length}
              />
              <MobileDropTarget
                columnId="column-ready"
                label={t('cookMode.ready')}
                config={STATUS_CONFIG.READY}
                count={readyOrders.length}
              />
            </div>
          ) : (
            /* Normal state: tab navigation */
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
                    flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg
                    font-bold text-xs transition-all duration-150 active:scale-[0.97]
                    ${mobileTab === tab.id
                      ? `${tab.config.color} text-white shadow-lg`
                      : 'bg-zinc-200/50 dark:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400'
                    }
                  `}
                >
                  <span className="truncate">{tab.label}</span>
                  <span className={`
                    min-w-[20px] h-5 px-1.5 rounded text-[10px] font-black
                    flex items-center justify-center
                    ${mobileTab === tab.id ? 'bg-white/20' : 'bg-zinc-300 dark:bg-zinc-700'}
                  `}>
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Content — Kanban */}
        <main className="flex-1 p-2 sm:p-3 overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-12 h-12 border-3 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {/* Mobile View — Single column with tabs */}
              <div className="md:hidden h-full">
                {mobileTab === 'new' && (
                  <PaginatedColumn
                    title="Nouvelles"
                    columnId="column-new"
                    orders={newOrders}
                    config={STATUS_CONFIG.NEW}
                    onStatusChange={handleStatusChange}
                    updatingOrders={updatingOrders}
                    activeOrderId={activeId}
                    isMobileView={true}
                    onBatchAction={handleBatchStart}
                    showBatchAction={true}
                  />
                )}
                {mobileTab === 'preparing' && (
                  <PaginatedColumn
                    title="En préparation"
                    columnId="column-preparing"
                    orders={preparingOrders}
                    config={STATUS_CONFIG.PREPARING}
                    onStatusChange={handleStatusChange}
                    updatingOrders={updatingOrders}
                    activeOrderId={activeId}
                    isMobileView={true}
                    showBatchAction={false}
                  />
                )}
                {mobileTab === 'ready' && (
                  <PaginatedColumn
                    title="Prêtes"
                    columnId="column-ready"
                    orders={readyOrders}
                    config={STATUS_CONFIG.READY}
                    onStatusChange={handleStatusChange}
                    updatingOrders={updatingOrders}
                    activeOrderId={activeId}
                    isMobileView={true}
                    showBatchAction={false}
                  />
                )}
              </div>

              {/* Desktop/Tablet View */}
              <div className="hidden md:block h-full overflow-x-auto lg:overflow-x-visible">
                <div className="flex lg:grid lg:grid-cols-3 gap-2 sm:gap-3 h-full min-w-[780px] lg:min-w-0">
                  <PaginatedColumn
                    title="Nouvelles"
                    columnId="column-new"
                    orders={newOrders}
                    config={STATUS_CONFIG.NEW}
                    onStatusChange={handleStatusChange}
                    updatingOrders={updatingOrders}
                    activeOrderId={activeId}
                    isMobileView={false}
                    onBatchAction={handleBatchStart}
                    showBatchAction={true}
                  />
                  <PaginatedColumn
                    title="En préparation"
                    columnId="column-preparing"
                    orders={preparingOrders}
                    config={STATUS_CONFIG.PREPARING}
                    onStatusChange={handleStatusChange}
                    updatingOrders={updatingOrders}
                    activeOrderId={activeId}
                    isMobileView={false}
                    showBatchAction={false}
                  />
                  <PaginatedColumn
                    title="Prêtes"
                    columnId="column-ready"
                    orders={readyOrders}
                    config={STATUS_CONFIG.READY}
                    onStatusChange={handleStatusChange}
                    updatingOrders={updatingOrders}
                    activeOrderId={activeId}
                    isMobileView={false}
                    showBatchAction={false}
                  />
                </div>
              </div>
            </>
          )}
        </main>

        {/* DragOverlay — floating card during drag */}
        <DragOverlay dropAnimation={null}>
          {activeOrder ? (
            <CompactOrderCardOverlay
              order={activeOrder}
              statusConfig={activeOrderConfig}
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Floating undo overlay — bottom center */}
      {lastAction && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
          <button
            onClick={handleUndo}
            disabled={updatingOrders.has(lastAction.orderId)}
            className="
              flex items-center gap-2 px-4 py-3 rounded-xl
              bg-white/95 dark:bg-zinc-800/95 backdrop-blur-md text-zinc-900 dark:text-white
              border border-zinc-300/50 dark:border-zinc-600/50 shadow-2xl shadow-black/20 dark:shadow-black/60
              hover:bg-zinc-50 dark:hover:bg-zinc-700 active:scale-95 transition-all
              disabled:opacity-40
            "
          >
            <Undo2 size={16} className="text-red-400" />
            <span className="font-bold text-sm">{t('cookMode.undo')}</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">#{lastAction.orderNumber?.slice(-4)}</span>
          </button>
        </div>
      )}

      {/* Custom scrollbar */}
      <style>{`
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        .dark ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.08); border-radius: 3px; }
        .dark ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.15); }
        ::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.1); border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(0, 0, 0, 0.2); }
      `}</style>
    </div>
  );
};

export default CookModePage;
