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
        label: 'Accepter',
        shortLabel: 'Accepter',
        icon: CheckCircle2,
        color: 'bg-green-600 hover:bg-green-700 text-white shadow-green-600/25',
      },
      ACCEPTED: {
        label: 'Preparer',
        shortLabel: 'Prep.',
        icon: ChefHat,
        color: 'bg-orange-600 hover:bg-orange-700 text-white shadow-orange-600/25',
      },
      PREPARING: {
        label: 'Pret',
        shortLabel: 'Pret',
        icon: Package,
        color: 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/25',
      },
      READY: {
        label: order.deliveryType === 'DELIVERY' ? 'En livraison' : 'Livre',
        shortLabel: order.deliveryType === 'DELIVERY' ? 'Livrer' : 'Livre',
        icon: order.deliveryType === 'DELIVERY' ? Truck : CheckCircle2,
        color: order.deliveryType === 'DELIVERY'
          ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/25'
          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25',
      },
      DELIVERING: {
        label: 'Livre',
        shortLabel: 'Livre',
        icon: CheckCircle2,
        color: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25',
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
      'overflow-hidden group transition-all duration-200 h-full flex flex-col relative',
      'bg-card border-border',
      isNew && 'ring-2 ring-primary/30 shadow-lg shadow-primary/10',
      isReady && 'ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-500/20',
      isPreparing && 'ring-2 ring-blue-500/30',
      isChanging && 'opacity-70 pointer-events-none'
    )}>
      {/* Ready Badge - Prominent indicator */}
      {isReady && (
        <div className="absolute -top-1 -right-1 z-10">
          <div className="flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-black rounded-full shadow-lg shadow-emerald-500/40 animate-pulse">
            <CheckCircle2 className="w-3.5 h-3.5" />
            PRÊT
          </div>
        </div>
      )}
      {/* Preparing indicator */}
      {isPreparing && (
        <div className="absolute -top-1 -right-1 z-10">
          <div className="flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-xs font-bold rounded-full shadow-lg shadow-blue-500/30">
            <ChefHat className="w-3.5 h-3.5" />
            En cours
          </div>
        </div>
      )}
      <CardContent className="p-3 sm:p-4 flex flex-col flex-1">
        {/* Header - Compact layout */}
        <div className="flex items-center justify-between gap-2 mb-2">
          {/* Left: Code + Order number */}
          <div className="flex items-center gap-2 min-w-0">
            {order.customerCode && (
              <span className="inline-flex items-center justify-center px-2.5 py-0.5 text-base font-black bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg shadow-sm">
                #{order.customerCode}
              </span>
            )}
            <span className="text-xs text-muted-foreground font-medium truncate">
              {order.orderNumber}
            </span>
          </div>
          {/* Right: Total + Timer */}
          <div className="flex items-center gap-2 shrink-0">
            <OrderTimer createdAt={order.createdAt} status={order.status} compact />
            <span className="text-base font-bold text-primary">
              {formatPrice(order.total)}
            </span>
          </div>
        </div>

        {/* Status row - Compact badges with better light mode visibility */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          <StatusBadge status={order.status} size="sm" />
          <span className={cn(
            'inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold rounded border',
            isDelivery
              ? 'bg-sky-500 text-white border-sky-600 dark:bg-sky-600 dark:border-sky-500'
              : 'bg-fuchsia-500 text-white border-fuchsia-600 dark:bg-fuchsia-600 dark:border-fuchsia-500'
          )}>
            {isDelivery ? <Bike className="w-3 h-3" /> : <ShoppingBag className="w-3 h-3" />}
            {isDelivery ? 'Livraison' : 'Emporter'}
          </span>
          <span className={cn(
            'inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold rounded border',
            order.isPaid
              ? 'bg-emerald-500 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500'
              : 'bg-red-500 text-white border-red-600 dark:bg-red-600 dark:border-red-500'
          )}>
            {order.isPaid ? 'Payé' : 'Non payé'}
          </span>
        </div>

        {/* Customer info - Compact */}
        <div className="mb-3 p-2.5 bg-muted/40 dark:bg-muted/20 rounded-lg">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary shrink-0" />
            <p className="font-semibold text-sm text-foreground truncate flex-1">
              {order.customerName || 'Client'}
            </p>
            {order.customerPhone && (
              <a
                href={`tel:${order.customerPhone}`}
                className="p-1.5 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors shrink-0"
                title={formatPhone(order.customerPhone)}
              >
                <Phone className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          {order.deliveryAddress && (
            <div className="flex items-start gap-2 mt-1.5 text-xs text-muted-foreground">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span className="line-clamp-2">{order.deliveryAddress}</span>
            </div>
          )}
        </div>

        {/* Items preview - Compact */}
        <div className="space-y-1 mb-3 flex-1 text-xs">
          {order.items?.slice(0, 3).map((item, idx) => (
            <div key={idx}>
              <div className="flex justify-between gap-2 text-muted-foreground">
                <span className="truncate">
                  <span className="font-semibold text-foreground">{item.quantity}x</span>{' '}
                  {item.menuItem?.name || 'Article'}
                </span>
                <span className="font-medium text-foreground shrink-0">
                  {formatPrice(item.total)}
                </span>
              </div>
              {item.notes && (
                <p className="text-[10px] text-orange-600 dark:text-orange-400 ml-4 truncate">
                  → {item.notes}
                </p>
              )}
            </div>
          ))}
          {order.items?.length > 3 && (
            <button
              onClick={() => onViewDetails?.(order)}
              className="text-xs text-primary hover:underline font-medium"
            >
              +{order.items.length - 3} autres...
            </button>
          )}
        </div>

        {/* Actions - always at bottom */}
        <div className="flex items-center gap-2 pt-3 border-t border-border mt-auto">
          {/* Undo button - only show if not NEW status */}
          {canUndo && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleUndo}
              disabled={isChanging}
              className="h-10 w-10 p-0 rounded-xl shrink-0"
              title="Revenir au statut precedent"
            >
              <Undo2 className="w-4 h-4" />
            </Button>
          )}

          {/* Main action button */}
          {showAction && actionConfig && (
            isBlockedByPayment ? (
              <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Paiement requis</span>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleStatusChange}
                disabled={isChanging}
                className={cn(
                  'flex-1 rounded-xl h-10 font-semibold shadow-lg transition-all active:scale-95',
                  actionConfig.color
                )}
              >
                <actionConfig.icon className="w-4 h-4 mr-2" />
                {isChanging ? 'Chargement...' : actionConfig.label}
              </Button>
            )
          )}

          {/* Details button */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => onViewDetails?.(order)}
            className="rounded-xl h-10 px-3"
          >
            Details
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderCard;
