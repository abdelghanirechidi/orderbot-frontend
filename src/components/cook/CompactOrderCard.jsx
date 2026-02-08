import { useState, memo, useRef, useEffect } from 'react';
import { useDraggable } from '@dnd-kit/core';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  AlertCircle,
  GripVertical,
  Truck,
  ShoppingBag,
  UtensilsCrossed,
  Play,
  Check,
  User,
  MessageSquare,
} from 'lucide-react';

// Delivery config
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

  if (diffMins < 1) return "0'";
  if (diffMins < 60) return `${diffMins}'`;

  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return `${hours}h${mins > 0 ? `${mins}` : ''}`;
};

// Get urgency level
export const getUrgency = (createdAt) => {
  const diffMins = Math.floor((new Date() - new Date(createdAt)) / 60000);
  if (diffMins > 20) return 'critical';
  if (diffMins > 10) return 'warning';
  return 'normal';
};

// Status action config
const STATUS_ACTIONS = {
  NEW: { nextStatus: 'PREPARING', label: 'GO', icon: Play, color: 'bg-amber-500 hover:bg-amber-400' },
  ACCEPTED: { nextStatus: 'PREPARING', label: 'GO', icon: Play, color: 'bg-amber-500 hover:bg-amber-400' },
  PREPARING: { nextStatus: 'READY', label: 'PRÊT', icon: Check, color: 'bg-sky-500 hover:bg-sky-400' },
  READY: { nextStatus: 'DELIVERING', label: 'LIVRER', icon: Truck, color: 'bg-emerald-500 hover:bg-emerald-400' },
};

const CompactOrderCard = memo(({ order, onStatusChange, isUpdating, isActivelyDragged, statusConfig }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const wasDraggedRef = useRef(false);
  const urgency = getUrgency(order.createdAt);
  const deliveryConfig = DELIVERY_CONFIG[order.deliveryType] || DELIVERY_CONFIG.PICKUP;
  const DeliveryIcon = deliveryConfig.icon;
  const action = STATUS_ACTIONS[order.status];

  const { attributes, listeners, setNodeRef } = useDraggable({
    id: order.id,
    data: { orderId: order.id, status: order.status },
  });

  // Track drag state to prevent click from toggling expand after a drag on PC
  useEffect(() => {
    if (isActivelyDragged) {
      wasDraggedRef.current = true;
    }
  }, [isActivelyDragged]);

  const handleHeaderClick = () => {
    if (wasDraggedRef.current) {
      wasDraggedRef.current = false;
      return;
    }
    setIsExpanded(!isExpanded);
  };

  // Do NOT apply transform here — DragOverlay handles the floating visual.
  const style = {
    opacity: isActivelyDragged ? 0.3 : 1,
    transition: 'opacity 150ms',
  };

  const orderNumber = order.customerCode
    ? `#${order.customerCode}`
    : `#${order.orderNumber?.slice(-3) || '???'}`;
  const customerName = order.customerName || order.customerPhone || 'Client';
  const itemCount = order.items?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`
        relative rounded-lg overflow-hidden
        bg-white dark:bg-zinc-900 border-2 transition-all duration-150
        ${urgency === 'critical'
          ? 'border-red-500/70 shadow-[0_0_15px_rgba(239,68,68,0.15)]'
          : urgency === 'warning'
            ? 'border-amber-500/50'
            : 'border-zinc-300/60 dark:border-zinc-700/60'
        }
        ${isActivelyDragged ? 'scale-95' : ''}
      `}
    >
      {/* Compact Header — the ENTIRE bar is the drag handle + click to expand */}
      <div
        {...listeners}
        className={`
          flex items-center gap-2 px-2.5 py-2 select-none
          cursor-grab active:cursor-grabbing touch-none
        `}
        onClick={handleHeaderClick}
      >
        {/* Drag grip icon */}
        <GripVertical size={16} className="text-zinc-400 dark:text-zinc-500 shrink-0" />

        {/* Order number + Customer name */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <span className="font-mono font-black text-sm text-zinc-900 dark:text-white tracking-tight shrink-0">
            {orderNumber}
          </span>
          <span className="text-zinc-400 dark:text-zinc-500 text-[10px] shrink-0">·</span>
          <span className="text-zinc-500 dark:text-zinc-400 text-xs font-medium truncate">
            {customerName}
          </span>
        </div>

        {/* Right side: item count, delivery, time */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Item count */}
          <span className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500">
            {itemCount}×
          </span>

          {/* Delivery type icon */}
          <DeliveryIcon size={12} className={deliveryConfig.color} />

          {/* Time elapsed */}
          <div className="flex items-center gap-0.5">
            <Clock size={10} className={
              urgency === 'critical' ? 'text-red-400' :
              urgency === 'warning' ? 'text-amber-400' : 'text-zinc-400 dark:text-zinc-600'
            } />
            <span className={`text-[11px] font-bold tabular-nums ${
              urgency === 'critical' ? 'text-red-400' :
              urgency === 'warning' ? 'text-amber-400' : 'text-zinc-400 dark:text-zinc-600'
            }`}>
              {formatTimeElapsed(order.createdAt)}
            </span>
          </div>

          {/* Critical pulse */}
          {urgency === 'critical' && (
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          )}

          {/* Expand chevron */}
          <div className="text-zinc-400 dark:text-zinc-600">
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </div>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-zinc-200 dark:border-zinc-800 px-3 pb-2.5 pt-2 space-y-2">
          {/* Items list */}
          <div className="space-y-1">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className={`
                  w-6 h-6 rounded text-[11px] font-black flex items-center justify-center shrink-0
                  ${statusConfig?.bgLight || 'bg-zinc-100 dark:bg-zinc-800'} ${statusConfig?.textColor || 'text-zinc-500 dark:text-zinc-400'}
                `}>
                  {item.quantity}×
                </span>
                <div className="flex-1 min-w-0">
                  <span className="text-zinc-900 dark:text-white text-xs font-semibold leading-tight line-clamp-1">
                    {item.menuItem?.name || item.name || 'Article'}
                  </span>
                  {item.notes && (
                    <div className="flex items-center gap-1 text-amber-400 text-[10px] mt-0.5">
                      <AlertCircle size={9} />
                      <span className="truncate">{item.notes}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Order notes */}
          {order.notes && (
            <div className="px-2 py-1.5 bg-amber-500/5 border border-amber-500/20 rounded">
              <div className="flex items-center gap-1 text-amber-400 text-[10px] font-bold mb-0.5">
                <MessageSquare size={9} />
                <span>NOTE</span>
              </div>
              <p className="text-amber-600/80 dark:text-amber-200/80 text-[11px] leading-snug line-clamp-2">{order.notes}</p>
            </div>
          )}

          {/* Customer info */}
          <div className="flex items-center gap-1.5 text-zinc-400 dark:text-zinc-500 text-[10px]">
            <User size={10} />
            <span className="truncate font-medium">
              {order.customerName || order.customerPhone || 'Client'}
            </span>
            {order.customerPhone && order.customerName && (
              <span className="text-zinc-400 dark:text-zinc-600">{order.customerPhone}</span>
            )}
          </div>

          {/* Action button */}
          {action && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange(order.id, action.nextStatus);
              }}
              disabled={isUpdating}
              className={`
                w-full py-2.5 rounded-lg ${action.color}
                flex items-center justify-center gap-2
                text-white font-black text-xs uppercase tracking-widest
                active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed
                transition-all duration-100
              `}
            >
              {isUpdating ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <action.icon size={14} strokeWidth={3} />
                  {action.label}
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
});

CompactOrderCard.displayName = 'CompactOrderCard';

// Overlay version for DragOverlay (no hooks)
export const CompactOrderCardOverlay = ({ order, statusConfig }) => {
  const urgency = getUrgency(order.createdAt);
  const deliveryConfig = DELIVERY_CONFIG[order.deliveryType] || DELIVERY_CONFIG.PICKUP;
  const DeliveryIcon = deliveryConfig.icon;
  const itemCount = order.items?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0;
  const orderNumber = order.customerCode
    ? `#${order.customerCode}`
    : `#${order.orderNumber?.slice(-3) || '???'}`;
  const customerName = order.customerName || 'Client';

  return (
    <div className={`
      rounded-lg bg-white dark:bg-zinc-900 border-2 shadow-2xl ring-2 ring-zinc-900/20 dark:ring-white/20 min-w-[200px]
      ${urgency === 'critical' ? 'border-red-500/70' : urgency === 'warning' ? 'border-amber-500/50' : 'border-zinc-300 dark:border-zinc-600'}
    `}>
      <div className="flex items-center gap-2 px-2.5 py-2.5">
        <GripVertical size={16} className="text-zinc-400 dark:text-zinc-500" />
        <span className="font-mono font-black text-sm text-zinc-900 dark:text-white">{orderNumber}</span>
        <span className="text-zinc-400 dark:text-zinc-500 text-[10px]">·</span>
        <span className="text-zinc-500 dark:text-zinc-400 text-xs truncate">{customerName}</span>
        <div className="flex-1" />
        <span className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500">{itemCount}×</span>
      </div>
    </div>
  );
};

export default CompactOrderCard;
