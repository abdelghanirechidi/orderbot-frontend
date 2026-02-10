import { useState } from 'react';
import {
  CheckCircle, Clock, XCircle, AlertCircle, AlertTriangle,
  Activity, CreditCard, RefreshCw, Zap, Sparkles, Crown
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatPrice } from '../../utils/formatters';

const statusConfig = {
  ACTIVE: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Actif', icon: CheckCircle },
  PENDING: { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'En attente', icon: Clock },
  CANCELLED: { color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Annulé', icon: XCircle },
  EXPIRED: { color: 'bg-gray-500/10 text-gray-400 border-gray-500/20', label: 'Expiré', icon: AlertCircle },
  TRIAL: { color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', label: 'Essai', icon: Clock },
  PAST_DUE: { color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', label: 'Impayé', icon: AlertTriangle },
};

const planConfig = {
  BASIC: { icon: Zap, color: 'text-gray-400', bg: 'from-gray-500 to-gray-600' },
  PRO: { icon: Sparkles, color: 'text-yellow-400', bg: 'from-yellow-500 to-orange-500' },
  ULTRA: { icon: Crown, color: 'text-purple-400', bg: 'from-purple-500 to-pink-500' },
};

const SubscriptionRow = ({ subscription, onUpdateStatus, onUpdatePlan, plans }) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const plan = planConfig[subscription.plan?.code] || planConfig.BASIC;
  const PlanIcon = plan.icon;
  const status = statusConfig[subscription.status] || statusConfig.PENDING;
  const StatusIcon = status.icon;

  const trialDaysRemaining = subscription.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(subscription.trialEndsAt) - new Date()) / (1000 * 60 * 60 * 24)))
    : null;

  const handleStatusChange = async (newStatus) => {
    setIsUpdating(true);
    try {
      await onUpdateStatus(subscription.id, newStatus);
    } finally {
      setIsUpdating(false);
      setShowActions(false);
    }
  };

  const handlePlanChange = async (planCode) => {
    setIsUpdating(true);
    try {
      await onUpdatePlan(subscription.id, planCode);
    } finally {
      setIsUpdating(false);
      setShowActions(false);
    }
  };

  return (
    <div className="relative">
      <div className={cn(
        'flex items-center gap-2 sm:gap-3 p-2.5 sm:p-4 rounded-xl border transition-all',
        showActions ? 'bg-muted/50 border-primary/30' : 'hover:bg-muted/30 border-transparent hover:border-border/50'
      )}>
        <div className={cn('w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 shadow-lg', plan.bg)}>
          <PlanIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <p className="font-semibold truncate text-sm sm:text-base max-w-[120px] sm:max-w-none">{subscription.restaurant?.name || 'Restaurant'}</p>
            <span className={cn('inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-xs font-medium rounded-full border shrink-0', status.color)}>
              <StatusIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              {status.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1 flex-wrap">
            <span className={cn('inline-flex items-center gap-1 text-[10px] sm:text-xs font-medium', plan.color)}>
              <PlanIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              {subscription.plan?.name || 'Plan'}
            </span>
            <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">
              {formatPrice(subscription.plan?.price || 0)}/mois
            </span>
            {subscription.status === 'TRIAL' && trialDaysRemaining !== null && (
              <span className="text-[10px] sm:text-xs text-blue-400 font-medium shrink-0">
                &bull; {trialDaysRemaining}j
              </span>
            )}
            {subscription.stripeSubscriptionId && (
              <span className="text-[10px] text-muted-foreground shrink-0">&bull; Stripe ✓</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowActions(!showActions)}
            disabled={isUpdating}
            className={cn(
              'px-2.5 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-sm font-medium rounded-lg transition-all',
              showActions
                ? 'bg-primary text-primary-foreground'
                : 'bg-primary/10 text-primary hover:bg-primary/20',
              isUpdating && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isUpdating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : showActions ? (
              <span className="hidden sm:inline">Fermer</span>
            ) : (
              'Gérer'
            )}
          </button>
        </div>
      </div>

      {showActions && (
        <div className="mt-2 p-3 sm:p-4 bg-muted/30 border border-border/50 rounded-xl animate-in slide-in-from-top-2">
          <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <Activity className="w-3 h-3 shrink-0" />
                <span>Changer le statut</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(statusConfig).map(([key, config]) => {
                  const Icon = config.icon;
                  return (
                    <button
                      key={key}
                      onClick={() => handleStatusChange(key)}
                      disabled={subscription.status === key || isUpdating}
                      className={cn(
                        'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 text-[10px] sm:text-xs rounded-lg transition-all border',
                        subscription.status === key
                          ? cn(config.color, 'cursor-not-allowed')
                          : 'border-border/50 hover:bg-muted/50 hover:border-border'
                      )}
                    >
                      <Icon className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                      <span className="truncate">{config.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <CreditCard className="w-3 h-3 shrink-0" />
                <span>Changer le plan</span>
              </p>
              <div className="space-y-1.5">
                {plans?.map((p) => {
                  const PIcon = planConfig[p.code]?.icon || Zap;
                  const isCurrentPlan = subscription.plan?.code === p.code;
                  return (
                    <button
                      key={p.code}
                      onClick={() => handlePlanChange(p.code)}
                      disabled={isCurrentPlan || isUpdating}
                      className={cn(
                        'w-full flex items-center justify-between px-2.5 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs rounded-lg transition-all border',
                        isCurrentPlan
                          ? 'bg-primary/10 border-primary/30 cursor-not-allowed'
                          : 'border-border/50 hover:bg-muted/50 hover:border-border'
                      )}
                    >
                      <span className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                        <PIcon className={cn('w-3 h-3 sm:w-4 sm:h-4 shrink-0', planConfig[p.code]?.color)} />
                        <span className="font-medium truncate">{p.name}</span>
                      </span>
                      <span className="text-muted-foreground ml-2 shrink-0">{formatPrice(p.price)}/m</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground gap-2">
            <span className="truncate">ID: {subscription.id.slice(0, 8)}...</span>
            <span className="shrink-0">Créé le {new Date(subscription.createdAt || subscription.startDate).toLocaleDateString('fr-FR')}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionRow;
