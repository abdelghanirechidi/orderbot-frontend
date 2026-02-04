import { useState } from 'react';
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
        label: 'Accepter la commande',
        shortLabel: 'Accepter',
        icon: CheckCircle2,
        gradient: 'from-emerald-600 via-emerald-500 to-teal-500',
        shadow: 'shadow-emerald-500/30',
      },
      ACCEPTED: {
        label: 'Commencer la préparation',
        shortLabel: 'Préparer',
        icon: ChefHat,
        gradient: 'from-orange-600 via-orange-500 to-amber-500',
        shadow: 'shadow-orange-500/30',
      },
      PREPARING: {
        label: 'Marquer comme prêt',
        shortLabel: 'Prêt',
        icon: Package,
        gradient: 'from-blue-600 via-blue-500 to-cyan-500',
        shadow: 'shadow-blue-500/30',
      },
      READY: {
        label: order.deliveryType === 'DELIVERY' ? 'Démarrer la livraison' : 'Finaliser',
        shortLabel: order.deliveryType === 'DELIVERY' ? 'Livrer' : 'Finaliser',
        icon: order.deliveryType === 'DELIVERY' ? Truck : CheckCircle2,
        gradient: order.deliveryType === 'DELIVERY'
          ? 'from-purple-600 via-purple-500 to-fuchsia-500'
          : 'from-emerald-600 via-emerald-500 to-teal-500',
        shadow: order.deliveryType === 'DELIVERY' ? 'shadow-purple-500/30' : 'shadow-emerald-500/30',
      },
      DELIVERING: {
        label: 'Commande livrée',
        shortLabel: 'Livrée',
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
      'group relative overflow-hidden transition-all duration-300 h-full flex flex-col border-0',
      'bg-gradient-to-br from-card/95 to-card shadow-lg hover:shadow-xl',
      isNew && 'ring-2 ring-amber-400/40 shadow-amber-500/20 animate-pulse-slow',
      isReady && 'ring-2 ring-emerald-400/40 shadow-emerald-500/20',
      isPreparing && 'ring-2 ring-blue-400/30 shadow-blue-500/15',
      isChanging && 'opacity-60 pointer-events-none scale-98'
    )}>
      {/* Decorative gradient overlay */}
      <div className={cn(
        'absolute inset-0 opacity-5 pointer-events-none',
        isNew && 'bg-gradient-to-br from-amber-500 to-orange-500',
        isReady && 'bg-gradient-to-br from-emerald-500 to-teal-500',
        isPreparing && 'bg-gradient-to-br from-blue-500 to-cyan-500',
        !isNew && !isReady && !isPreparing && 'bg-gradient-to-br from-primary to-orange-400'
      )} />

      {/* Status corner badge */}
      <div className="absolute top-2 right-2 z-20">
        {isNew && (
          <div className="relative">
            <div className="absolute inset-0 blur-md bg-gradient-to-r from-amber-500 to-orange-500 opacity-60 animate-pulse" />
            <div className="relative flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[11px] font-black rounded-full shadow-lg tracking-wide">
              <Clock className="w-3 h-3 animate-spin-slow" />
              NOUVEAU
            </div>
          </div>
        )}
        {isReady && (
          <div className="relative">
            <div className="absolute inset-0 blur-md bg-gradient-to-r from-emerald-500 to-teal-500 opacity-60 animate-pulse" />
            <div className="relative flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[11px] font-black rounded-full shadow-lg tracking-wide">
              <CheckCircle2 className="w-3 h-3" />
              PRÊT
            </div>
          </div>
        )}
        {isPreparing && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-blue-500 to-cyan-500 text-white text-[11px] font-bold rounded-full shadow-lg tracking-wide">
            <ChefHat className="w-3 h-3" />
            EN COURS
          </div>
        )}
      </div>

      <CardContent className="relative p-3.5 flex flex-col flex-1 gap-3">
        {/* Header: Order number + Code + Price */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            {/* Customer code - large and prominent */}
            {order.customerCode && (
              <div className="inline-flex w-fit">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-primary via-orange-500 to-amber-500 text-white rounded-lg shadow-lg shadow-primary/25">
                  <UtensilsCrossed className="w-4 h-4" />
                  <span className="text-lg font-black tracking-tight">#{order.customerCode}</span>
                </span>
              </div>
            )}
            {/* Order number - subtle */}
            <span className="text-[11px] text-muted-foreground/70 font-medium tracking-wide uppercase">
              {order.orderNumber}
            </span>
          </div>

          {/* Price + Timer */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span className="text-2xl font-black bg-gradient-to-r from-primary to-orange-500 bg-clip-text text-transparent">
              {formatPrice(order.total)}
            </span>
            <OrderTimer createdAt={order.createdAt} status={order.status} compact />
          </div>
        </div>

        {/* Status row - refined badges */}
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} size="sm" />

          {/* Delivery type */}
          <div className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg tracking-wide',
            'transition-all duration-200',
            isDelivery
              ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm shadow-sky-500/20'
              : 'bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white shadow-sm shadow-fuchsia-500/20'
          )}>
            {isDelivery ? <Bike className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
            {isDelivery ? 'LIVRAISON' : 'EMPORTER'}
          </div>

          {/* Payment status */}
          <div className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-lg tracking-wide',
            'transition-all duration-200',
            order.isPaid
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/20'
              : 'bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-sm shadow-red-500/20 animate-pulse-slow'
          )}>
            <CreditCard className="w-3.5 h-3.5" />
            {order.isPaid ? 'PAYÉ' : 'NON PAYÉ'}
          </div>
        </div>

        {/* Customer info - refined card */}
        <div className="relative p-3.5 bg-gradient-to-br from-muted/60 to-muted/40 backdrop-blur-sm rounded-xl border border-border/40">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-orange-500/20 flex items-center justify-center">
              <User className="w-4.5 h-4.5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm text-foreground truncate">
                {order.customerName || 'Client'}
              </p>
            </div>
            {order.customerPhone && (
              <a
                href={`tel:${order.customerPhone}`}
                className="flex-shrink-0 w-9 h-9 rounded-full bg-primary/15 hover:bg-primary/25 flex items-center justify-center transition-all duration-200 hover:scale-110"
                title={formatPhone(order.customerPhone)}
              >
                <Phone className="w-4 h-4 text-primary" />
              </a>
            )}
          </div>

          {order.deliveryAddress && (
            <div className="flex items-start gap-2.5 text-xs text-muted-foreground pt-2 border-t border-border/30">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary/60" />
              <span className="line-clamp-2 leading-relaxed">{order.deliveryAddress}</span>
            </div>
          )}
        </div>

        {/* Items list - clean typography */}
        <div className="space-y-2 flex-1">
          {order.items?.slice(0, 3).map((item, idx) => (
            <div key={idx} className="group/item">
              <div className="flex justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="inline-flex items-center justify-center min-w-[24px] h-5 px-1.5 bg-primary/15 text-primary text-xs font-black rounded">
                      {item.quantity}×
                    </span>
                    <span className="text-sm font-medium text-foreground truncate">
                      {item.menuItem?.name || 'Article'}
                    </span>
                  </div>
                  {item.notes && (
                    <p className="text-xs text-orange-600 dark:text-orange-400 mt-1 ml-8 line-clamp-1 italic">
                      → {item.notes}
                    </p>
                  )}
                </div>
                <span className="text-sm font-bold text-foreground shrink-0 tabular-nums">
                  {formatPrice(item.total)}
                </span>
              </div>
            </div>
          ))}

          {order.items?.length > 3 && (
            <button
              onClick={() => onViewDetails?.(order)}
              className="text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>+{order.items.length - 3} autres articles</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Actions footer - elevated design */}
        <div className="flex items-center gap-2 pt-4 border-t border-border/50 mt-auto">
          {/* Undo button */}
          {canUndo && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleUndo}
              disabled={isChanging}
              className="h-11 w-11 p-0 rounded-xl hover:bg-muted/60 border border-border/40 shrink-0 transition-all hover:scale-105"
              title="Revenir au statut précédent"
            >
              <Undo2 className="w-4.5 h-4.5" />
            </Button>
          )}

          {/* Main action button */}
          {showAction && actionConfig && (
            isBlockedByPayment ? (
              <div className="flex-1 flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30 border border-red-200/50 dark:border-red-800/50 text-red-700 dark:text-red-400 rounded-xl text-xs font-bold">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span>Paiement requis pour finaliser</span>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleStatusChange}
                disabled={isChanging}
                className={cn(
                  'flex-1 h-11 rounded-xl font-bold tracking-wide text-sm',
                  'bg-gradient-to-r text-white shadow-lg',
                  'transition-all duration-200 hover:scale-[1.02] active:scale-98',
                  'disabled:opacity-50 disabled:hover:scale-100',
                  actionConfig.gradient,
                  actionConfig.shadow
                )}
              >
                <actionConfig.icon className="w-4.5 h-4.5 mr-2" />
                <span className="hidden sm:inline">{isChanging ? 'Chargement...' : actionConfig.label}</span>
                <span className="sm:hidden">{isChanging ? '...' : actionConfig.shortLabel}</span>
              </Button>
            )
          )}

          {/* Details button */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => onViewDetails?.(order)}
            className="h-11 px-4 rounded-xl font-semibold border-border/40 hover:bg-muted/60 transition-all hover:scale-105"
          >
            <span className="hidden sm:inline">Détails</span>
            <ChevronRight className="w-4.5 h-4.5 sm:ml-1" />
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
