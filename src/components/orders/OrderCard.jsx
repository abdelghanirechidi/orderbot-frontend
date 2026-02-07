import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  Phone,
  ChevronRight,
  Bike,
  ShoppingBag,
  CheckCircle2,
  ChefHat,
  Package,
  Truck,
  Undo2,
  User,
  AlertCircle,
  Clock,
  CreditCard,
  UtensilsCrossed,
} from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import StatusBadge from './StatusBadge';
import OrderTimer from './OrderTimer';
import { formatPrice, formatPhone } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const OrderCard = ({ order, onStatusChange, onViewDetails, onUndoStatus }) => {
  const { t } = useTranslation();
  const [isChanging, setIsChanging] = useState(false);

  const getNextStatus = (currentStatus) => {
    const transitions = {
      NEW: 'ACCEPTED',
      ACCEPTED: 'PREPARING',
      PREPARING: 'READY',
      READY: order.deliveryType === 'DELIVERY' ? 'DELIVERING' : 'DELIVERED',
      DELIVERING: 'DELIVERED',
    };
    return transitions[currentStatus];
  };

  const getPreviousStatus = (currentStatus) => {
    const transitions = {
      ACCEPTED: 'NEW',
      PREPARING: 'ACCEPTED',
      READY: 'PREPARING',
      DELIVERING: 'READY',
    };
    return transitions[currentStatus];
  };

  const getActionConfig = (status) => {
    const configs = {
      NEW: {
        label: t('orders.actions.accept'),
        shortLabel: t('orders.actions.acceptShort'),
        icon: CheckCircle2,
        gradient: 'from-emerald-600 via-emerald-500 to-teal-500',
        shadow: 'shadow-emerald-500/30',
      },
      ACCEPTED: {
        label: t('orders.actions.prepare'),
        shortLabel: t('orders.actions.prepareShort'),
        icon: ChefHat,
        gradient: 'from-orange-600 via-orange-500 to-amber-500',
        shadow: 'shadow-orange-500/30',
      },
      PREPARING: {
        label: t('orders.actions.markReady'),
        shortLabel: t('orders.actions.markReadyShort'),
        icon: Package,
        gradient: 'from-blue-600 via-blue-500 to-cyan-500',
        shadow: 'shadow-blue-500/30',
      },
      READY: {
        label: order.deliveryType === 'DELIVERY' ? t('orders.actions.startDelivery') : t('orders.actions.finalize'),
        shortLabel: order.deliveryType === 'DELIVERY' ? t('orders.actions.deliver') : t('orders.actions.finalize'),
        icon: order.deliveryType === 'DELIVERY' ? Truck : CheckCircle2,
        gradient: order.deliveryType === 'DELIVERY'
          ? 'from-purple-600 via-purple-500 to-fuchsia-500'
          : 'from-emerald-600 via-emerald-500 to-teal-500',
        shadow: order.deliveryType === 'DELIVERY' ? 'shadow-purple-500/30' : 'shadow-emerald-500/30',
      },
      DELIVERING: {
        label: t('orders.actions.complete'),
        shortLabel: t('orders.actions.completeShort'),
        icon: CheckCircle2,
        gradient: 'from-emerald-600 via-emerald-500 to-teal-500',
        shadow: 'shadow-emerald-500/30',
      },
    };
    return configs[status];
  };

  const handleStatusChange = async () => {
    const nextStatus = getNextStatus(order.status);
    if (!nextStatus || !onStatusChange) return;

    setIsChanging(true);
    try {
      await onStatusChange(order.id, nextStatus);
    } catch (error) {
      console.error('Failed to change status:', error);
    } finally {
      setIsChanging(false);
    }
  };

  const handleUndo = async () => {
    const prevStatus = getPreviousStatus(order.status);
    if (!prevStatus || !onUndoStatus) return;

    setIsChanging(true);
    try {
      await onUndoStatus(order.id, prevStatus);
    } catch (error) {
      console.error('Failed to undo status:', error);
    } finally {
      setIsChanging(false);
    }
  };

  const nextStatus = getNextStatus(order.status);
  const previousStatus = getPreviousStatus(order.status);
  const actionConfig = getActionConfig(order.status);
  const showAction = nextStatus && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
  const canUndo = !!previousStatus && typeof onUndoStatus === 'function';
  const isNew = order.status === 'NEW';
  const isReady = order.status === 'READY';
  const isPreparing = order.status === 'PREPARING';
  const isDelivery = order.deliveryType === 'DELIVERY';

  // Block final validation (DELIVERED) if not paid
  const isBlockedByPayment = !order.isPaid && (nextStatus === 'DELIVERED');

  return (
    <Card className={cn(
      'group relative overflow-hidden transition-all duration-300 h-full flex flex-col',
      'bg-card shadow-md hover:shadow-lg border border-border/50',
      isChanging && 'opacity-60 pointer-events-none scale-98'
    )}>
      {/* Status bar at top - clean and visible */}
      {(isNew || isReady || isPreparing) && (
        <div className={cn(
          'flex items-center justify-center gap-1.5 px-3 py-2 text-white text-xs font-bold tracking-wide',
          isNew && 'bg-gradient-to-r from-amber-500 to-orange-500',
          isReady && 'bg-gradient-to-r from-emerald-500 to-teal-600',
          isPreparing && 'bg-gradient-to-r from-blue-500 to-cyan-600'
        )}>
          {isNew && (
            <>
              <Clock className="w-3.5 h-3.5 animate-spin-slow" />
              {t('orders.status.new').toUpperCase()}
            </>
          )}
          {isReady && (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('orders.status.ready').toUpperCase()}
            </>
          )}
          {isPreparing && (
            <>
              <ChefHat className="w-3.5 h-3.5" />
              {t('orders.status.preparing').toUpperCase()}
            </>
          )}
        </div>
      )}

      <CardContent className="relative p-3 flex flex-col flex-1 gap-2.5">
        {/* Header: Customer Code + Price - Clean and spaced */}
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-border/30">
          <div className="flex items-center gap-2">
            {/* Customer code - compact */}
            {order.customerCode && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary rounded-md">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                <span className="text-base font-black">#{order.customerCode}</span>
              </span>
            )}
            {/* Order number */}
            <span className="text-[10px] text-muted-foreground/60 font-medium uppercase" title={`Commande ${order.orderNumber}`}>
              {order.orderNumber?.slice(-6) || order.orderNumber}
            </span>
          </div>

          {/* Price - large and visible */}
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-xl font-black text-foreground">
              {formatPrice(order.total)}
            </span>
            <OrderTimer createdAt={order.createdAt} status={order.status} compact />
          </div>
        </div>

        {/* Info badges - clean and readable */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Delivery type */}
          <div className={cn(
            'inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold rounded-md border-2',
            isDelivery
              ? 'bg-blue-200/80 dark:bg-blue-950/30 border-blue-400 dark:border-blue-800 text-blue-900 dark:text-blue-300'
              : 'bg-purple-200/80 dark:bg-purple-950/30 border-purple-400 dark:border-purple-800 text-purple-900 dark:text-purple-300'
          )}>
            {isDelivery ? <Bike className="w-3 h-3" /> : <ShoppingBag className="w-3 h-3" />}
            {isDelivery ? t('orders.delivery') : t('orders.pickup')}
          </div>

          {/* Payment status */}
          <div className={cn(
            'inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold rounded-md border-2',
            order.isPaid
              ? 'bg-emerald-200/80 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300'
              : 'bg-red-200/80 dark:bg-red-950/30 border-red-400 dark:border-red-800 text-red-900 dark:text-red-300'
          )}>
            <CreditCard className="w-3 h-3" />
            {order.isPaid ? t('orders.paid') : t('orders.unpaid')}
          </div>
        </div>

        {/* Customer info - compact */}
        <div className="relative p-2.5 bg-muted/40 rounded-lg border border-border/30">
          <div className="flex items-center gap-2">
            <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-xs text-foreground truncate">
                {order.customerName || t('notifications.customer')}
              </p>
            </div>
            {order.customerPhone && (
              <a
                href={`tel:${order.customerPhone}`}
                className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-all"
                title={formatPhone(order.customerPhone)}
              >
                <Phone className="w-3 h-3 text-primary" />
              </a>
            )}
          </div>

          {order.deliveryAddress && (
            <div className="flex items-start gap-2 text-[10px] text-muted-foreground mt-2 pt-2 border-t border-border/20">
              <MapPin className="w-3 h-3 mt-0.5 shrink-0 text-primary/50" />
              <span className="line-clamp-1 leading-snug">{order.deliveryAddress}</span>
            </div>
          )}
        </div>

        {/* Items list - compact */}
        <div className="space-y-1.5 flex-1">
          {order.items?.slice(0, 3).map((item, idx) => (
            <div key={idx} className="flex justify-between items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <span className="inline-flex items-center justify-center min-w-[20px] h-4 px-1 bg-primary/10 text-primary text-[10px] font-bold rounded">
                  {item.quantity}×
                </span>
                <span className="font-medium text-foreground truncate">
                  {item.menuItem?.name || t('orders.items')}
                </span>
              </div>
              <span className="font-bold text-foreground shrink-0 tabular-nums">
                {formatPrice(item.total)}
              </span>
            </div>
          ))}

          {order.items?.length > 3 && (
            <button
              onClick={() => onViewDetails?.(order)}
              className="text-[10px] text-primary hover:text-primary/80 font-semibold flex items-center gap-0.5 mt-1"
            >
              +{order.items.length - 3} {t('orders.others')}
              <ChevronRight className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        {/* Actions footer - compact */}
        <div className="flex items-center gap-1.5 pt-2.5 border-t border-border/30 mt-auto">
          {/* Undo button */}
          {canUndo && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleUndo}
              disabled={isChanging}
              className="h-9 w-9 p-0 rounded-lg hover:bg-muted border border-border/30 shrink-0"
              title={t('orders.actions.undo')}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </Button>
          )}

          {/* Main action button */}
          {showAction && actionConfig && (
            isBlockedByPayment ? (
              <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 rounded-lg text-[10px] font-semibold">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t('orders.paymentRequired')}</span>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleStatusChange}
                disabled={isChanging}
                className={cn(
                  'flex-1 h-9 rounded-lg font-semibold text-xs',
                  'bg-gradient-to-r text-white shadow-sm',
                  'transition-all hover:scale-[1.01]',
                  'disabled:opacity-50',
                  actionConfig.gradient
                )}
              >
                <actionConfig.icon className="w-3.5 h-3.5 mr-1.5" />
                <span className="hidden sm:inline">{isChanging ? t('common.loading') : actionConfig.label}</span>
                <span className="sm:hidden">{isChanging ? '...' : actionConfig.shortLabel}</span>
              </Button>
            )
          )}

          {/* Details button */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => onViewDetails?.(order)}
            className="h-9 px-3 rounded-lg font-medium text-xs border-border/40 hover:bg-muted"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </CardContent>

      <style jsx>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.85; }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .animate-spin-slow {
          animation: spin-slow 3s linear infinite;
        }
        .scale-98 {
          transform: scale(0.98);
        }
      `}</style>
    </Card>
  );
};

export default OrderCard;
