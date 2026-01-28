import { TrendingUp, TrendingDown, ShoppingBag, Euro, ShoppingCart, XCircle, ArrowUpRight } from 'lucide-react';
import { formatPrice, formatPercentage } from '../../utils/formatters';
import useStatsWidgetStore from '../../stores/statsWidgetStore';
import { cn } from '../../utils/cn';

/**
 * Premium Stats Cards with modern dark theme design
 * Inspired by the screenshot with vivid colors on dark backgrounds
 */
const StatsCards = ({ overview }) => {
  const { getEnabledStatsCards } = useStatsWidgetStore();
  const enabledCards = getEnabledStatsCards();

  if (!overview) return null;

  const cardsConfig = {
    orders: {
      id: 'orders',
      title: 'Commandes',
      value: overview.totalOrders || 0,
      trend: overview.trends?.orders,
      icon: ShoppingBag,
      color: 'orange',
      gradient: 'from-orange-500 to-orange-600',
      glowColor: 'rgba(249, 115, 22, 0.15)',
      iconBg: 'bg-orange-500/10',
      iconColor: 'text-orange-500',
    },
    revenue: {
      id: 'revenue',
      title: 'Chiffre d\'affaires',
      value: formatPrice(overview.revenue || 0),
      trend: overview.trends?.revenue,
      icon: Euro,
      color: 'yellow',
      gradient: 'from-yellow-400 to-amber-500',
      glowColor: 'rgba(251, 191, 36, 0.15)',
      iconBg: 'bg-yellow-500/10',
      iconColor: 'text-yellow-500',
    },
    avgOrderValue: {
      id: 'avgOrderValue',
      title: 'Panier moyen',
      value: formatPrice(overview.avgOrderValue || 0),
      trend: overview.trends?.avgOrderValue,
      icon: ShoppingCart,
      color: 'white',
      gradient: 'from-zinc-100 to-zinc-200',
      glowColor: 'rgba(255, 255, 255, 0.08)',
      iconBg: 'bg-white/10',
      iconColor: 'text-white',
    },
    cancellationRate: {
      id: 'cancellationRate',
      title: 'Taux annulation',
      value: formatPercentage(overview.cancellationRate || 0),
      trend: null,
      icon: XCircle,
      color: 'red',
      gradient: 'from-red-500 to-rose-600',
      glowColor: 'rgba(239, 68, 68, 0.15)',
      iconBg: 'bg-red-500/10',
      iconColor: 'text-red-500',
      invertTrend: true,
    },
  };

  // Get cards in the order defined by enabledCards
  const cards = enabledCards
    .filter(ec => cardsConfig[ec.id])
    .map(ec => cardsConfig[ec.id]);

  return (
    <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        const trendValue = parseFloat(card.trend) || 0;
        const isPositive = card.invertTrend ? trendValue <= 0 : trendValue >= 0;
        const TrendIcon = trendValue >= 0 ? TrendingUp : TrendingDown;

        return (
          <div
            key={index}
            className="group relative overflow-hidden rounded-xl sm:rounded-2xl card-premium animate-in"
            style={{
              animationDelay: `${index * 100}ms`,
            }}
          >
            {/* Subtle glow effect on hover */}
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: `radial-gradient(circle at 50% 0%, ${card.glowColor} 0%, transparent 70%)`,
              }}
            />

            {/* Card content */}
            <div className="relative p-3 sm:p-5">
              {/* Header row */}
              <div className="flex items-start justify-between mb-2 sm:mb-4">
                <div className={cn('p-2 sm:p-2.5 rounded-lg sm:rounded-xl', card.iconBg)}>
                  <Icon className={cn('w-4 h-4 sm:w-5 sm:h-5', card.iconColor)} />
                </div>
                <button className="hidden sm:flex w-8 h-8 rounded-full bg-muted/30 hover:bg-muted/50 items-center justify-center transition-all opacity-0 group-hover:opacity-100 -translate-y-2 group-hover:translate-y-0">
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {/* Value */}
              <div className="mb-0.5 sm:mb-1">
                <p className="stat-number text-xl sm:text-3xl">{card.value}</p>
              </div>

              {/* Title */}
              <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">{card.title}</p>

              {/* Trend indicator */}
              {card.trend !== undefined && (
                <div className="flex items-center gap-1.5 sm:gap-2 mt-2 sm:mt-4 pt-2 sm:pt-3 border-t border-border/50">
                  <div className={cn(
                    'flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-semibold transition-colors',
                    isPositive
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-red-500/10 text-red-400'
                  )}>
                    <TrendIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span>{formatPercentage(Math.abs(trendValue))}</span>
                  </div>
                  <span className="text-[10px] sm:text-xs text-muted-foreground hidden sm:inline">
                    vs precedent
                  </span>
                </div>
              )}
            </div>

            {/* Decorative corner gradient */}
            <div
              className="absolute -bottom-10 -right-10 w-32 h-32 rounded-full opacity-5 group-hover:opacity-10 transition-opacity duration-500"
              style={{
                background: `radial-gradient(circle, ${card.color === 'white' ? '#fff' : `var(--color-${card.color === 'yellow' ? 'accent' : card.color === 'orange' ? 'primary' : 'destructive'})`} 0%, transparent 70%)`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

export default StatsCards;
