import { useMemo, useState, useEffect } from 'react';
import { Clock, ChefHat, Package, Truck, CheckCircle2, GripVertical, Store, ShoppingBag } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatPrice } from '../../utils/formatters';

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

// Item de commande dans la queue
const OrderQueueItem = ({ order, onClick, onDragStart, onDragEnd, isDragging }) => {
  const elapsedMinutes = useMemo(() => {
    return (Date.now() - new Date(order.createdAt).getTime()) / 60000;
  }, [order.createdAt]);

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
      draggable
      onDragStart={(e) => onDragStart?.(e, order)}
      onDragEnd={onDragEnd}
      onClick={() => onClick?.(order)}
      className={cn(
        'w-full text-left p-2 sm:p-3 rounded-lg border-l-4 transition-all cursor-grab active:cursor-grabbing',
        'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700',
        'hover:shadow-md hover:scale-[1.01] active:scale-[0.99]',
        getBorderColor(),
        isDragging && 'opacity-50 shadow-lg scale-105'
      )}
    >
      {/* Ligne 1: Code client + Timer */}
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

// Validation de transition entre statuts (bidirectionnel autorisé)
const isValidTransition = (fromStatus, toStatus) => {
  const fromIndex = STATUS_ORDER.indexOf(fromStatus);
  const toIndex = STATUS_ORDER.indexOf(toStatus);

  // Autoriser une transition d'un pas en avant ou en arrière
  return Math.abs(toIndex - fromIndex) === 1;
};

// Colonne de la queue
const OrderQueueColumn = ({ stage, orders, onOrderClick, onStatusChange, draggedOrder, onDragStart, onDragEnd }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const IconComponent = stage.icon;
  const colors = colorSchemes[stage.color];

  // Vérifier si le drop est valide pour cette colonne
  const canDrop = draggedOrder && isValidTransition(draggedOrder.status, stage.status);

  const handleDragOver = (e) => {
    if (canDrop) {
      e.preventDefault();
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);

    if (!canDrop) return;

    const orderId = e.dataTransfer.getData('orderId');
    if (orderId) {
      onStatusChange?.(orderId, stage.status);
    }
  };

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
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex-1 rounded-b-xl border border-t-0 p-1.5 sm:p-2 space-y-1.5 sm:space-y-2',
          'min-h-[120px] sm:min-h-[200px] max-h-[300px] sm:max-h-[500px] overflow-y-auto scrollbar-thin',
          colors.body,
          colors.bodyDark,
          isDragOver && canDrop && `ring-2 ring-inset ${colors.dropZone}`,
          draggedOrder && !canDrop && 'opacity-50'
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
              onDragStart={(e, ord) => {
                e.dataTransfer.setData('orderId', ord.id);
                e.dataTransfer.setData('fromStatus', ord.status);
                onDragStart?.(ord);
              }}
              onDragEnd={onDragEnd}
            />
          ))
        )}
      </div>
    </div>
  );
};

const OrderQueue = ({ orders = [], onOrderClick, onStatusChange }) => {
  const [draggedOrder, setDraggedOrder] = useState(null);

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
    return orders.filter(
      (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
    ).length;
  }, [orders]);

  // Gérer le drag start global
  const handleDragStart = (order) => {
    setDraggedOrder(order);
  };

  // Gérer le drag end global
  const handleDragEnd = () => {
    setDraggedOrder(null);
  };

  // Wrapper pour le changement de statut avec validation
  const handleStatusChange = (orderId, newStatus) => {
    const order = orders.find(o => o.id === orderId);
    if (order && isValidTransition(order.status, newStatus)) {
      onStatusChange?.(orderId, newStatus);
    }
  };

  return (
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
            onStatusChange={handleStatusChange}
            draggedOrder={draggedOrder}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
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
  );
};

export default OrderQueue;
