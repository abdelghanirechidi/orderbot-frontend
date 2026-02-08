import { useState, useMemo, memo } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Search, ChevronDown, Play, ChefHat, Zap } from 'lucide-react';
import CompactOrderCard, { getUrgency } from './CompactOrderCard';

const BATCH_SIZE = 6;

// Status mapping
const COLUMN_STATUSES = {
  'column-new': 'NEW',
  'column-preparing': 'PREPARING',
  'column-ready': 'READY',
};

const PaginatedColumn = memo(({
  title,
  columnId,
  orders,
  config,
  onStatusChange,
  updatingOrders,
  activeOrderId,
  isMobileView,
  onBatchAction,
  showBatchAction,
}) => {
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [searchQuery, setSearchQuery] = useState('');

  const targetStatus = COLUMN_STATUSES[columnId];

  const { setNodeRef, isOver } = useDroppable({
    id: columnId,
    data: { status: targetStatus },
  });

  // Priority sort: critical first, then warning, then by time (oldest first)
  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => {
      const urgA = getUrgency(a.createdAt);
      const urgB = getUrgency(b.createdAt);
      const urgencyRank = { critical: 0, warning: 1, normal: 2 };
      const rankDiff = urgencyRank[urgA] - urgencyRank[urgB];
      if (rankDiff !== 0) return rankDiff;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });
  }, [orders]);

  // Filter by search
  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return sortedOrders;
    const q = searchQuery.toLowerCase();
    return sortedOrders.filter(o =>
      o.orderNumber?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.customerCode?.toLowerCase().includes(q) ||
      o.customerPhone?.includes(q)
    );
  }, [sortedOrders, searchQuery]);

  const visibleOrders = filteredOrders.slice(0, visibleCount);
  const hasMore = visibleCount < filteredOrders.length;
  const remainingCount = filteredOrders.length - visibleCount;

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col ${isMobileView ? 'h-full' : 'h-full min-w-[260px] lg:min-w-0 flex-1'}`}
    >
      {/* Column Header — Hidden on mobile tab view */}
      {!isMobileView && (
        <div className={`
          flex items-center justify-between px-3 py-2.5 rounded-t-xl
          ${config.bgLight} border-b-2 ${config.borderColor}
        `}>
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-sm ${config.color}`} />
            <h2 className={`text-base font-black ${config.textColor} tracking-tight`}>{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {/* Batch action button */}
            {showBatchAction && orders.length > 0 && (
              <button
                onClick={() => onBatchAction?.()}
                className={`
                  flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider
                  ${config.color} text-white active:scale-95 transition-transform
                `}
                title="Tout démarrer"
              >
                <Zap size={10} strokeWidth={3} />
                <span className="hidden lg:inline">TOUT</span>
              </button>
            )}
            {/* Order count badge */}
            <div className={`
              ${config.color} text-white font-black text-sm
              w-8 h-8 rounded-lg flex items-center justify-center
            `}>
              {orders.length}
            </div>
          </div>
        </div>
      )}

      {/* Mobile batch action */}
      {isMobileView && showBatchAction && orders.length > 0 && (
        <div className="px-2 pb-2">
          <button
            onClick={() => onBatchAction?.()}
            className={`
              w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider
              ${config.color} text-white active:scale-[0.98] transition-transform
            `}
          >
            <Zap size={12} strokeWidth={3} />
            Tout démarrer ({Math.min(orders.length, 5)})
          </button>
        </div>
      )}

      {/* Search — only when there are enough orders */}
      {orders.length > 3 && (
        <div className={`px-2 py-1.5 ${isMobileView ? '' : 'bg-zinc-50/30 dark:bg-zinc-950/30'}`}>
          <div className="relative">
            <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(BATCH_SIZE); }}
              placeholder="#commande..."
              className="
                w-full pl-7 pr-2 py-1.5 text-xs
                bg-zinc-100/80 dark:bg-zinc-800/80 border border-zinc-300/50 dark:border-zinc-700/50 rounded-lg
                text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600
                focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600 focus:ring-1 focus:ring-zinc-400 dark:focus:ring-zinc-600
              "
            />
          </div>
        </div>
      )}

      {/* Orders list — paginated */}
      <div className={`
        flex-1 overflow-y-auto p-2 space-y-2
        ${isMobileView ? 'bg-transparent' : 'bg-zinc-50/30 dark:bg-zinc-950/30 rounded-b-xl'}
        transition-all duration-200
        ${isOver ? `ring-2 ring-inset ring-zinc-900/30 dark:ring-white/30 ${config.bgLight}` : ''}
      `}>
        {/* Drop zone indicator */}
        {isOver && (
          <div className={`
            border-2 border-dashed ${config.borderColor} rounded-xl
            p-4 text-center ${config.textColor} animate-pulse
          `}>
            <p className="font-bold text-sm">Déposer ici</p>
          </div>
        )}

        {visibleOrders.length === 0 && !isOver ? (
          <div className="flex flex-col items-center justify-center h-32 text-zinc-400 dark:text-zinc-600 py-8">
            <ChefHat size={28} className="mb-2 opacity-40" strokeWidth={1.5} />
            <p className="text-xs font-medium">
              {searchQuery ? 'Aucun résultat' : 'Aucune commande'}
            </p>
          </div>
        ) : (
          visibleOrders.map((order) => (
            <CompactOrderCard
              key={order.id}
              order={order}
              onStatusChange={onStatusChange}
              isUpdating={updatingOrders.has(order.id)}
              isActivelyDragged={activeOrderId === order.id}
              statusConfig={config}
            />
          ))
        )}

        {/* Load more button */}
        {hasMore && (
          <button
            onClick={() => setVisibleCount(prev => prev + BATCH_SIZE)}
            className={`
              w-full py-2.5 rounded-lg text-xs font-bold
              bg-zinc-200/60 dark:bg-zinc-800/60 border border-zinc-300/40 dark:border-zinc-700/40
              ${config.textColor} hover:bg-zinc-200 dark:hover:bg-zinc-800
              active:scale-[0.98] transition-all
              flex items-center justify-center gap-1.5
            `}
          >
            <ChevronDown size={14} />
            <span>+{Math.min(remainingCount, BATCH_SIZE)} de plus</span>
            <span className="text-zinc-400 dark:text-zinc-500 font-normal">({remainingCount} restantes)</span>
          </button>
        )}
      </div>
    </div>
  );
});

PaginatedColumn.displayName = 'PaginatedColumn';

export default PaginatedColumn;
