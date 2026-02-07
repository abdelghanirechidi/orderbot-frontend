import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, Trophy, TrendingUp, Calendar, ArrowUpRight, Sparkles, Clock, Flame, Settings2 } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import StatsCards from '../components/stats/StatsCards';
import GaugeScore from '../components/stats/GaugeScore';
import AllocationChart from '../components/stats/AllocationChart';
import InsightCard from '../components/stats/InsightCard';
import CustomizeWidgetsModal from '../components/stats/CustomizeWidgetsModal';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import useStats from '../hooks/useStats';
import useThemeStore from '../stores/themeStore';
import useStatsWidgetStore from '../stores/statsWidgetStore';
import { formatPrice, capitalize } from '../utils/formatters';
import { cn } from '../utils/cn';

const getPeriods = (t) => [
  { value: 'today', label: t('statistics.today'), icon: Clock },
  { value: 'week', label: t('statistics.thisWeek'), icon: Calendar },
  { value: 'month', label: t('statistics.thisMonth'), icon: Calendar },
];

// Medal colors for top 3 - Premium dark theme
const getMedalColors = (t) => ({
  1: {
    bg: 'bg-gradient-to-br from-yellow-400 via-amber-400 to-yellow-500',
    border: 'ring-1 ring-yellow-400/30',
    text: 'text-yellow-950',
    shadow: 'shadow-lg shadow-yellow-500/20',
    label: t('statistics.gold'),
    glow: 'rgba(251, 191, 36, 0.2)',
  },
  2: {
    bg: 'bg-gradient-to-br from-zinc-300 via-slate-300 to-zinc-400',
    border: 'ring-1 ring-zinc-400/30',
    text: 'text-zinc-950',
    shadow: 'shadow-lg shadow-zinc-400/20',
    label: t('statistics.silver'),
    glow: 'rgba(161, 161, 170, 0.2)',
  },
  3: {
    bg: 'bg-gradient-to-br from-orange-400 via-orange-500 to-amber-600',
    border: 'ring-1 ring-orange-400/30',
    text: 'text-orange-950',
    shadow: 'shadow-lg shadow-orange-500/20',
    label: t('statistics.bronze'),
    glow: 'rgba(249, 115, 22, 0.2)',
  },
});

const TopItemCard = ({ item, rank, t, medalColors }) => {
  const medal = medalColors[rank];
  const isTopThree = rank <= 3;

  return (
    <div
      className={cn(
        'group relative flex items-center gap-4 p-4 rounded-xl transition-all duration-300',
        'bg-muted/20 hover:bg-muted/40',
        isTopThree && medal.border
      )}
      style={{
        background: isTopThree
          ? `linear-gradient(135deg, ${medal.glow} 0%, transparent 50%)`
          : undefined,
      }}
    >
      {/* Rank badge */}
      <div
        className={cn(
          'flex items-center justify-center w-11 h-11 rounded-xl font-bold text-sm transition-transform group-hover:scale-105',
          isTopThree ? medal.bg : 'bg-muted/50',
          isTopThree ? medal.text : 'text-muted-foreground',
          isTopThree && medal.shadow
        )}
      >
        {rank}
      </div>

      {/* Item info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-semibold text-sm truncate">
            {capitalize(item.menuItem?.name || 'Article')}
          </h4>
          {isTopThree && (
            <Trophy className={cn(
              'w-3.5 h-3.5 transition-transform group-hover:scale-110',
              rank === 1 ? 'text-yellow-400' : rank === 2 ? 'text-zinc-400' : 'text-orange-400'
            )} />
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {item.quantitySold} {item.quantitySold > 1 ? t('statistics.soldPlural') : t('statistics.sold')}
        </p>
      </div>

      {/* Revenue */}
      <div className="text-right">
        <span className={cn(
          'font-bold text-sm',
          isTopThree ? 'gradient-text' : 'text-foreground'
        )}>
          {formatPrice(item.revenue)}
        </span>
        {isTopThree && (
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">
            {medal.label}
          </p>
        )}
      </div>
    </div>
  );
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="bg-card border border-border rounded-xl shadow-2xl p-3">
      <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="text-sm">
          <span className="font-bold text-primary">{formatPrice(entry.value)}</span>
        </p>
      ))}
    </div>
  );
};

// Format Y axis values to be more readable
const formatYAxisValue = (value) => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M€`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(0)}k€`;
  }
  return `${value}€`;
};

const StatsPage = () => {
  const { t } = useTranslation();
  const { period, setPeriod, overview, topItems, chartData, categoryData, trends, loading, error } = useStats('today');
  const theme = useThemeStore((state) => state.theme);
  const isLight = theme === 'light';
  const { widgets, getEnabledWidgets } = useStatsWidgetStore();
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);

  const periods = getPeriods(t);
  const medalColors = getMedalColors(t);

  // Get sorted and enabled widgets
  const enabledWidgets = getEnabledWidgets();

  // Theme-aware chart colors
  const chartColors = {
    primary: isLight ? '#c2410c' : '#f97316',
    grid: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)',
    tick: isLight ? '#64748b' : '#71717a',
    background: isLight ? '#ffffff' : '#09090b',
    gradient: {
      start: isLight ? 0.25 : 0.4,
      mid: isLight ? 0.08 : 0.1,
      end: 0,
    },
  };

  // Calculate performance score based on data
  const performanceScore = overview
    ? Math.min(100, Math.round((overview.totalOrders / 50) * 100 + (overview.revenue / 1000) * 20))
    : 72;

  // Use real category data or fallback
  const allocationData = categoryData.length > 0 ? categoryData : [];

  // Build trend message
  const trendMessage = trends?.message || t('statistics.noTrendData');
  const trendHighlight = trends?.orderTrend !== undefined
    ? `${trends.orderTrend > 0 ? t('statistics.increase') : t('statistics.decrease')} ${Math.abs(trends.orderTrend).toFixed(1)}%`
    : '';

  // Widget size config: 'full' | 'half' | 'third'
  const WIDGET_SIZES = {
    statsCards: 'full',
    revenueChart: 'full',
    topItems: 'half',
    ordersChart: 'half',
    categoryChart: 'third',
    performanceScore: 'third',
    trendsInsight: 'third',
  };

  const WIDGET_GRID_CLASS = {
    full: 'col-span-12',
    half: 'col-span-12 lg:col-span-6',
    third: 'col-span-12 md:col-span-6 lg:col-span-4',
  };

  // Widget rendering functions
  const renderWidget = (widgetId, index) => {
    const delay = `${(index + 1) * 100}ms`;
    const sizeClass = WIDGET_GRID_CLASS[WIDGET_SIZES[widgetId] || 'full'];

    switch (widgetId) {
      case 'statsCards':
        return <div key={widgetId} className={sizeClass}><StatsCards overview={overview} /></div>;

      case 'categoryChart':
        return (
          <div key={widgetId} className={sizeClass}>
            <div className="card-premium rounded-2xl p-6 animate-in h-full" style={{ animationDelay: delay }}>
              {allocationData.length > 0 ? (
                <AllocationChart
                  data={allocationData}
                  title={t('statistics.categoryPerformance')}
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
                  <BarChart3 className="w-12 h-12 mb-3 opacity-30" />
                  <p className="text-sm">{t('statistics.noCategoryData')}</p>
                  <p className="text-xs mt-1">{t('statistics.categoryDataWillAppear')}</p>
                </div>
              )}
            </div>
          </div>
        );

      case 'performanceScore':
        return (
          <div key={widgetId} className={sizeClass}>
            <div className="card-premium rounded-2xl p-6 animate-in h-full" style={{ animationDelay: delay }}>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">{t('statistics.performanceScore')}</h3>
                </div>
                <button className="w-8 h-8 rounded-full bg-muted/30 hover:bg-muted/50 flex items-center justify-center transition-colors">
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              <div className="flex items-center justify-center">
                <GaugeScore
                  value={performanceScore}
                  max={100}
                  size="md"
                  showArrow={false}
                />
              </div>
              <p className="text-center text-sm text-muted-foreground mt-2">
                {performanceScore >= 70 ? (
                  <span className="text-emerald-500 dark:text-emerald-400">{t('statistics.excellentPerformance')}</span>
                ) : performanceScore >= 40 ? (
                  <span className="text-yellow-500 dark:text-yellow-400">{t('statistics.stablePerformance')}</span>
                ) : (
                  <span className="text-red-500 dark:text-red-400">{t('statistics.attentionRequired')}</span>
                )}
              </p>
            </div>
          </div>
        );

      case 'trendsInsight':
        return (
          <div key={widgetId} className={sizeClass}>
            <div className="card-premium rounded-2xl p-6 animate-in h-full" style={{ animationDelay: delay }}>
              <InsightCard
                title={t('statistics.dailyTrends')}
                content={trendMessage}
                highlight={trendHighlight}
                sources={[
                  { id: 'orders', letter: 'O', bg: 'bg-orange-500', text: 'text-white' },
                  { id: 'revenue', letter: 'R', bg: 'bg-yellow-400', text: 'text-black' },
                  { id: 'items', letter: 'I', bg: 'bg-white dark:bg-slate-200', text: 'text-black' },
                  { id: 'time', letter: 'T', bg: 'bg-emerald-500', text: 'text-white' },
                ]}
              />
            </div>
          </div>
        );

      case 'revenueChart':
        return (
          <div key={widgetId} className={sizeClass}>
            <div className="card-premium rounded-2xl p-6 animate-in" style={{ animationDelay: delay }}>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-xl">
                    <TrendingUp className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t('statistics.revenue')}</h3>
                    <p className="text-xs text-muted-foreground">{t('statistics.revenueEvolution')}</p>
                  </div>
                </div>
                <button className="w-8 h-8 rounded-full bg-muted/30 hover:bg-muted/50 flex items-center justify-center transition-colors">
                  <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {chartData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                    <p className="text-sm">{t('statistics.noDataPeriod')}</p>
                  </div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenuePremium" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chartColors.primary} stopOpacity={chartColors.gradient.start}/>
                        <stop offset="50%" stopColor={chartColors.primary} stopOpacity={chartColors.gradient.mid}/>
                        <stop offset="100%" stopColor={chartColors.primary} stopOpacity={chartColors.gradient.end}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartColors.grid}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: chartColors.tick }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: chartColors.tick }}
                      tickFormatter={formatYAxisValue}
                      tickLine={false}
                      axisLine={false}
                      width={55}
                      domain={['auto', 'auto']}
                      allowDecimals={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke={chartColors.primary}
                      strokeWidth={2.5}
                      fill="url(#colorRevenuePremium)"
                      dot={false}
                      activeDot={{
                        r: 6,
                        fill: chartColors.primary,
                        stroke: chartColors.background,
                        strokeWidth: 3,
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        );

      case 'topItems':
        return (
          <div key={widgetId} className={sizeClass}>
            <div className="card-premium rounded-2xl p-6 animate-in h-full" style={{ animationDelay: delay }}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-500/10 rounded-xl">
                    <Trophy className="w-5 h-5 text-yellow-500 dark:text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t('statistics.topSales')}</h3>
                    <p className="text-xs text-muted-foreground">{t('statistics.bestSellingItems')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 px-2 py-1 bg-yellow-500/10 rounded-lg">
                  <Flame className="w-3 h-3 text-yellow-500 dark:text-yellow-400" />
                  <span className="text-xs font-medium text-yellow-500 dark:text-yellow-400">{t('statistics.hot')}</span>
                </div>
              </div>

              {topItems.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <Trophy className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                    <p className="text-sm">{t('statistics.noSalesPeriod')}</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 max-h-[280px] overflow-y-auto scrollbar-thin pr-1">
                  {topItems.slice(0, 8).map((item, index) => (
                    <TopItemCard
                      key={item.menuItem?.id || index}
                      item={item}
                      rank={index + 1}
                      t={t}
                      medalColors={medalColors}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case 'ordersChart':
        if (chartData.length === 0) return null;
        return (
          <div key={widgetId} className={sizeClass}>
            <div className="card-premium rounded-2xl p-6 animate-in h-full" style={{ animationDelay: delay }}>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 rounded-xl">
                    <BarChart3 className="w-5 h-5 text-blue-500 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{t('statistics.ordersCount')}</h3>
                    <p className="text-xs text-muted-foreground">{t('statistics.dailyVolume')}</p>
                  </div>
                </div>
              </div>

              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isLight ? '#d97706' : '#fbbf24'} stopOpacity={1}/>
                      <stop offset="100%" stopColor={chartColors.primary} stopOpacity={1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={chartColors.grid}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: chartColors.tick }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: chartColors.tick }}
                    tickLine={false}
                    axisLine={false}
                    width={35}
                    allowDecimals={false}
                    domain={[0, 'auto']}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="bg-card border border-border rounded-xl shadow-2xl p-3">
                          <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
                          <p className="text-sm">
                            <span className="font-bold text-primary">{payload[0].value}</span>
                            <span className="text-muted-foreground ml-1">{payload[0].value > 1 ? t('statistics.orders') : t('statistics.order')}</span>
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="orders"
                    fill="url(#barGradient)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={45}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-sm text-muted-foreground animate-pulse">{t('statistics.loadingStats')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={BarChart3}
        title={t('statistics.loadingError')}
        description={error}
      />
    );
  }

  return (
    <div className="pb-20 lg:pb-0 space-y-4 sm:space-y-6">
      {/* Period selector - Responsive design */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Period buttons - horizontal scroll on mobile */}
        <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-xl overflow-x-auto scrollbar-none -mx-3 px-3 sm:mx-0 sm:px-1">
          {periods.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={cn(
                'flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-300 whitespace-nowrap shrink-0',
                period === p.value
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              )}
            >
              <p.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">{p.label}</span>
              <span className="sm:hidden">{p.value === 'today' ? t('statistics.day') : p.value === 'week' ? t('statistics.week') : t('statistics.month')}</span>
            </button>
          ))}
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 justify-end">
          {/* Customize button */}
          <button
            onClick={() => setShowCustomizeModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-muted/30 hover:bg-muted/50 rounded-full transition-colors"
          >
            <Settings2 className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground hidden sm:inline">{t('statistics.customize')}</span>
          </button>

          {/* Live indicator */}
          <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 bg-emerald-500/10 rounded-full">
            <span className="w-2 h-2 bg-emerald-500 rounded-full pulse-live" />
            <span className="text-[10px] sm:text-xs font-medium text-emerald-500 dark:text-emerald-400">{t('statistics.live')}</span>
          </div>
        </div>
      </div>

      {/* Render widgets dynamically in responsive grid */}
      <div className="grid grid-cols-12 gap-4 sm:gap-6">
        {enabledWidgets.map((widget, index) => renderWidget(widget.id, index))}
      </div>

      {/* Customize widgets modal */}
      <CustomizeWidgetsModal
        open={showCustomizeModal}
        onClose={() => setShowCustomizeModal(false)}
      />
    </div>
  );
};

export default StatsPage;
