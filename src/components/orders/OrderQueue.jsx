import { useMemo, useState, useEffect } from 'react';
import { Clock, ChefHat, Package, Truck, CheckCircle2, GripVertical, Store, ShoppingBag } from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '../../utils/cn';
import { formatPrice } from '../../utils/formatters';
import toast from 'react-hot-toast';

// Ordre des statuts pour validation des transitions (bidirectionnel)
const STATUS_ORDER = ['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'DELIVERING'];

const QUEUE_STAGES = [
  { status: 'NEW', label: 'Nouvelles', icon: Clock, color: 'blue' },
  { status: 'ACCEPTED', label: 'Acceptées', icon: CheckCircle2, color: 'green' },
  { status: 'PREPARING', label: 'En préparation', icon: ChefHat, color: 'orange' },
  { status: 'READY', label: 'Prêtes', icon: Package, color: 'violet' },
  { status: 'DELIVERING', label: 'En livraison', icon: Truck, color: 'purple' },
];

// Couleurs pour light et dark mode
const colorSchemes = {
  blue: {
    header: 'bg-blue-500 text-white',
    headerDark: 'dark:bg-blue-600',
    body: 'bg-blue-50 border-blue-200',
    bodyDark: 'dark:bg-blue-950/50 dark:border-blue-800',
    dropZone: 'ring-blue-400 bg-blue-100 dark:bg-blue-900/50',
  },
  green: {
    header: 'bg-emerald-500 text-white',
    headerDark: 'dark:bg-emerald-600',
    body: 'bg-emerald-50 border-emerald-200',
    bodyDark: 'dark:bg-emerald-950/50 dark:border-emerald-800',
    dropZone: 'ring-emerald-400 bg-emerald-100 dark:bg-emerald-900/50',
  },
  orange: {
    header: 'bg-orange-500 text-white',
    headerDark: 'dark:bg-orange-600',
    body: 'bg-orange-50 border-orange-200',
    bodyDark: 'dark:bg-orange-950/50 dark:border-orange-800',
    dropZone: 'ring-orange-400 bg-orange-100 dark:bg-orange-900/50',
  },
  violet: {
    header: 'bg-violet-500 text-white',
    headerDark: 'dark:bg-violet-600',
    body: 'bg-violet-50 border-violet-200',
    bodyDark: 'dark:bg-violet-950/50 dark:border-violet-800',
    dropZone: 'ring-violet-400 bg-violet-100 dark:bg-violet-900/50',
  },
  purple: {
    header: 'bg-purple-500 text-white',
    headerDark: 'dark:bg-purple-600',
    body: 'bg-purple-50 border-purple-200',
    bodyDark: 'dark:bg-purple-950/50 dark:border-purple-800',
    dropZone: 'ring-purple-400 bg-purple-100 dark:bg-purple-900/50',
  },
};

// Timer en temps réel format hh:mm:ss avec couleur dynamique
const LiveTimer = ({ createdAt }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const startTime = new Date(createdAt).getTime();

    const updateElapsed = () => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [createdAt]);

  const hours = Math.floor(elapsed / 3600);
  const minutes = Math.floor((elapsed % 3600) / 60);
  const seconds = elapsed % 60;

  const formatTime = () => {
    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  };

  // Couleur basée sur le temps écoulé (sans texte stressant)
  const getTimerColor = () => {
    const mins = elapsed / 60;
    if (mins < 5) return 'text-emerald-600 dark:text-emerald-400';
    if (mins < 10) return 'text-amber-600 dark:text-amber-400';
    if (mins < 15) return 'text-orange-600 dark:text-orange-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <span className={cn('font-mono text-xs font-bold tabular-nums', getTimerColor())}>
      {formatTime()}
    </span>
  );
};

// Item de commande dans la queue - avec @dnd-kit
const OrderQueueItem = ({ order, onClick, isActivelyDragged }) => {
  const elapsedMinutes = useMemo(() => {
    return (Date.now() - new Date(order.createdAt).getTime()) / 60000;
  }, [order.createdAt]);

  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: order.id,
    data: { orderId: order.id, status: order.status },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isActivelyDragged ? 0.4 : 1,
    transition: transform ? undefined : 'opacity 200ms',
  };

  // Couleur de bordure basée sur le temps (sans mention "urgent")
  const getBorderColor = () => {
    if (elapsedMinutes < 5) return 'border-l-emerald-500';
    if (elapsedMinutes < 10) return 'border-l-amber-500';
    if (elapsedMinutes < 15) return 'border-l-orange-500';
    return 'border-l-red-500';
  };

  // Icône type de commande
  const DeliveryIcon = order.deliveryType === 'DELIVERY' ? Truck :
                       order.deliveryType === 'DINE_IN' ? Store : ShoppingBag;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onClick={() => onClick?.(order)}
      className={cn(
        'w-full text-left p-2 sm:p-3 rounded-lg border-l-4 transition-shadow',
        'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700',
        'hover:shadow-md',
        getBorderColor(),
      )}
    >
      {/* Ligne 1: Code client + Timer */}
      <div className="flex items-center gap-1 sm:gap-2 mb-1">
        <div {...listeners} className="cursor-grab active:cursor-grabbing touch-none">
          <GripVertical className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 flex-shrink-0" />
        </div>
        {order.customerCode ? (
          <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 font-bold text-sm sm:text-base">
            #{order.customerCode}
          </span>
        ) : (
          <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate max-w-[80px]">
            {order.orderNumber?.slice(-6) || '---'}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          <LiveTimer createdAt={order.createdAt} />
        </div>
      </div>

      {/* Ligne 2: Client */}
      <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 truncate pl-4 sm:pl-6">
        {order.customerName || 'Client'}
      </p>

      {/* Ligne 3: Infos */}
      <div className="flex items-center gap-1 mt-1 pl-4 sm:pl-6">
        <DeliveryIcon className="w-3 h-3 text-slate-400" />
        <span className="text-[10px] sm:text-xs font-semibold text-primary">
          {formatPrice(order.total || 0)}
        </span>
        {order.isPaid !== undefined && (
          <span className={cn(
            'ml-auto px-1.5 py-0.5 rounded text-[8px] sm:text-[10px] font-bold border',
            order.isPaid
              ? 'bg-emerald-500 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500'
              : 'bg-red-500 text-white border-red-600 dark:bg-red-600 dark:border-red-500'
          )}>
            {order.isPaid ? 'Payé' : 'Non payé'}
          </span>
        )}
      </div>
    </div>
  );
};

// Render-only version for DragOverlay (no hooks)
const OrderQueueItemOverlay = ({ order }) => {
  const elapsedMinutes = (Date.now() - new Date(order.createdAt).getTime()) / 60000;

  const getBorderColor = () => {
    if (elapsedMinutes < 5) return 'border-l-emerald-500';
    if (elapsedMinutes < 10) return 'border-l-amber-500';
    if (elapsedMinutes < 15) return 'border-l-orange-500';
    return 'border-l-red-500';
  };

  const DeliveryIcon = order.deliveryType === 'DELIVERY' ? Truck :
                       order.deliveryType === 'DINE_IN' ? Store : ShoppingBag;

  return (
    <div
      className={cn(
        'w-full text-left p-2 sm:p-3 rounded-lg border-l-4 shadow-2xl',
        'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700',
        'ring-2 ring-blue-400',
        getBorderColor(),
      )}
    >
      <div className="flex items-center gap-1 sm:gap-2 mb-1">
        <GripVertical className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 flex-shrink-0" />
        {order.customerCode ? (
          <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 font-bold text-sm sm:text-base">
            #{order.customerCode}
          </span>
        ) : (
          <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate max-w-[80px]">
            {order.orderNumber?.slice(-6) || '---'}
          </span>
        )}
      </div>
      <p className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 truncate pl-4 sm:pl-6">
        {order.customerName || 'Client'}
      </p>
      <div className="flex items-center gap-1 mt-1 pl-4 sm:pl-6">
        <DeliveryIcon className="w-3 h-3 text-slate-400" />
        <span className="text-[10px] sm:text-xs font-semibold text-primary">
          {formatPrice(order.total || 0)}
        </span>
      </div>
    </div>
  );
};

// Validation de transition entre statuts (bidirectionnel autorisé)
const isValidTransition = (fromStatus, toStatus) => {
  const fromIndex = STATUS_ORDER.indexOf(fromStatus);
  const toIndex = STATUS_ORDER.indexOf(toStatus);

  // Autoriser une transition d'un pas en avant ou en arrière
  return Math.abs(toIndex - fromIndex) === 1;
};

// Colonne de la queue - avec @dnd-kit useDroppable
const OrderQueueColumn = ({ stage, orders, onOrderClick, activeId, draggedOrderStatus }) => {
  const IconComponent = stage.icon;
  const colors = colorSchemes[stage.color];

  const canDrop = draggedOrderStatus && isValidTransition(draggedOrderStatus, stage.status);

  const { setNodeRef, isOver } = useDroppable({
    id: `queue-column-${stage.status}`,
    data: { status: stage.status },
  });

  return (
    <div className="flex flex-col min-w-0">
      {/* Header */}
      <div className={cn(
        'flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 rounded-t-xl',
        colors.header,
        colors.headerDark
      )}>
        <IconComponent className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
        <span className="font-semibold text-[10px] sm:text-sm truncate flex-1">{stage.label}</span>
        <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-white/20 flex-shrink-0">
          {orders.length}
        </span>
      </div>

      {/* Zone de drop */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 rounded-b-xl border border-t-0 p-1.5 sm:p-2 space-y-1.5 sm:space-y-2',
          'min-h-[120px] sm:min-h-[200px] max-h-[300px] sm:max-h-[500px] overflow-y-auto scrollbar-thin',
          colors.body,
          colors.bodyDark,
          isOver && canDrop && `ring-2 ring-inset ${colors.dropZone}`,
          activeId && !canDrop && 'opacity-50'
        )}
      >
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-[80px] sm:h-[100px] text-slate-500 dark:text-slate-400 text-[10px] sm:text-sm text-center px-2">
            Aucune commande
          </div>
        ) : (
          orders.map((order) => (
            <OrderQueueItem
              key={order.id}
              order={order}
              onClick={onOrderClick}
              isActivelyDragged={activeId === order.id}
            />
          ))
        )}
      </div>
    </div>
  );
};

const OrderQueue = ({ orders = [], onOrderClick, onStatusChange }) => {
  const [activeId, setActiveId] = useState(null);

  // Sensors: pointer for desktop, touch for mobile (long press 200ms)
  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 200, tolerance: 5 },
  });
  const sensors = useSensors(pointerSensor, touchSensor);

  // Grouper les commandes par statut
  const groupedOrders = useMemo(() => {
    const groups = {};
    QUEUE_STAGES.forEach((stage) => {
      groups[stage.status] = orders
        .filter((o) => o.status === stage.status)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    });
    return groups;
  }, [orders]);

  // Compter les commandes actives
  const activeCount = useMemo(() => {
    return orders.length;
  }, [orders]);

  // Find active order and its status for column validation
  const activeOrder = activeId ? orders.find(o => o.id === activeId) : null;
  const draggedOrderStatus = activeOrder?.status || null;

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const orderId = active.id;
    const order = orders.find(o => o.id === orderId);
    const targetStatus = over.data.current?.status;

    if (!order || !targetStatus || order.status === targetStatus) return;

    if (!isValidTransition(order.status, targetStatus)) {
      toast.error('Transition non autorisée — un pas à la fois');
      return;
    }

    onStatusChange?.(orderId, targetStatus);
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              File d'attente
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {activeCount} commande{activeCount > 1 ? 's' : ''} en cours
            </p>
          </div>
        </div>

        {/* Colonnes - grille responsive */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
          {QUEUE_STAGES.map((stage) => (
            <OrderQueueColumn
              key={stage.status}
              stage={stage}
              orders={groupedOrders[stage.status] || []}
              onOrderClick={onOrderClick}
              activeId={activeId}
              draggedOrderStatus={draggedOrderStatus}
            />
          ))}
        </div>

        {/* Légende */}
        <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-4 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-emerald-500" />
            &lt; 5 min
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-amber-500" />
            5-10 min
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-orange-500" />
            10-15 min
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-red-500" />
            &gt; 15 min
          </span>
        </div>
      </div>

      {/* DragOverlay - rendu fluide du ghost pendant le drag */}
      <DragOverlay dropAnimation={null}>
        {activeOrder ? (
          <OrderQueueItemOverlay order={activeOrder} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

export default OrderQueue;
