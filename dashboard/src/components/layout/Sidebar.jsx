import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList,
  UtensilsCrossed,
  BarChart3,
  Settings,
  LogOut,
  ChefHat,
  Sparkles,
  Crown,
  Zap,
  MessageCircle,
  Package,
} from 'lucide-react';
import useAuthStore from '../../stores/authStore';
import useOrdersStore from '../../stores/ordersStore';
import useSubscriptionStore from '../../stores/subscriptionStore';
import useMessagingStore from '../../stores/messagingStore';
import { cn } from '../../utils/cn';

// Format badge count - max "9+"
const formatBadgeCount = (count) => {
  if (count <= 0) return null;
  if (count > 9) return '9+';
  return count.toString();
};

const Sidebar = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { restaurant, logout, user } = useAuthStore();

  const navigation = [
    { name: t('nav.orders'), href: '/app/dashboard', icon: ClipboardList },
    { name: t('nav.menu'), href: '/app/menu', icon: UtensilsCrossed },
    { name: t('nav.stats'), href: '/app/stats', icon: BarChart3 },
    { name: 'Stock', href: '/app/stock', icon: Package, badge: 'BETA' },
    { name: t('nav.settings'), href: '/app/settings', icon: Settings },
    { name: 'Support', href: '/app/messaging', icon: MessageCircle },
  ];
  const newOrdersCount = useOrdersStore((state) => state.getNewOrdersCount());
  const { unreadCount: unreadMessagesCount, fetchUnreadCount } = useMessagingStore();
  const showEmailAlert = user && !user.emailVerified;
  const { getPlanCode, getPlanName } = useSubscriptionStore();

  // Fetch unread messages count on mount and periodically
  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // Every 30s
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const planCode = getPlanCode();
  const planName = getPlanName();

  const planConfig = {
    BASIC: {
      icon: Zap,
      gradient: 'from-gray-500/10 via-slate-500/10 to-gray-500/10',
      border: 'border-gray-500/20',
      iconColor: 'text-gray-400',
      label: 'Plan Basique',
      description: 'Fonctionnalités essentielles',
    },
    PRO: {
      icon: Sparkles,
      gradient: 'from-orange-500/10 via-yellow-500/10 to-orange-500/10',
      border: 'border-orange-500/20',
      iconColor: 'text-yellow-400',
      label: 'Plan Pro',
      description: 'Commandes WhatsApp incluses',
    },
    ULTRA: {
      icon: Crown,
      gradient: 'from-purple-500/10 via-pink-500/10 to-purple-500/10',
      border: 'border-purple-500/20',
      iconColor: 'text-purple-400',
      label: 'Plan Ultra',
      description: 'Toutes les fonctionnalités',
    },
  };

  const currentPlan = planConfig[planCode] || planConfig.BASIC;

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-sidebar border-r border-sidebar-border">
      {/* Subtle gradient overlay - theme aware */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent dark:from-white/[0.02] light:from-black/[0.01] pointer-events-none" />

      {/* Logo */}
      <div className="relative flex items-center gap-3 h-16 px-6 border-b border-sidebar-border">
        <div className="relative">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 via-orange-400 to-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/25">
            <ChefHat className="w-5 h-5 text-white" />
          </div>
          {/* Glow effect */}
          <div className="absolute inset-0 bg-orange-500/20 rounded-xl blur-xl -z-10" />
        </div>
        <div>
          <span className="text-xl font-bold font-display gradient-text">OrderBot</span>
          <p className="text-[10px] text-muted-foreground -mt-0.5">Dashboard Pro</p>
        </div>
      </div>

      {/* Restaurant name */}
      <div className="relative px-6 py-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-emerald-500 rounded-full pulse-live" />
          <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-widest">En ligne</p>
        </div>
        <p className="font-semibold text-foreground truncate mt-1.5">{restaurant?.name || 'Mon Restaurant'}</p>
      </div>

      {/* Navigation */}
      <nav className="relative flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href;
          const Icon = item.icon;
          const showOrdersBadge = item.href === '/app/dashboard' && newOrdersCount > 0;
          const showMessagesBadge = item.href === '/app/messaging' && unreadMessagesCount > 0;
          const showSettingsAlert = item.href === '/app/settings' && showEmailAlert;
          const rawBadgeCount = showOrdersBadge ? newOrdersCount : showMessagesBadge ? unreadMessagesCount : 0;
          const badgeText = formatBadgeCount(rawBadgeCount);

          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                'group relative flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-300',
                isActive
                  ? 'bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              )}
            >
              {/* Active indicator bar */}
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary-foreground rounded-r-full" />
              )}

              <div className="relative">
                <Icon className={cn(
                  'w-5 h-5 transition-all duration-300',
                  isActive ? 'text-primary-foreground' : 'group-hover:text-primary group-hover:scale-110'
                )} />
                {showSettingsAlert && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-500 rounded-full border-2 border-sidebar" />
                )}
              </div>
              <span className="flex-1">{item.name}</span>

              {/* BETA badge */}
              {item.badge && (
                <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[10px] font-bold rounded border border-primary/20">
                  {item.badge}
                </span>
              )}

              {/* Notification badges */}
              {badgeText && !item.badge && (
                <span className={cn(
                  'relative flex items-center justify-center min-w-[22px] h-[22px] px-1.5 text-xs font-bold text-white rounded-full shadow-lg',
                  showMessagesBadge
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500 shadow-blue-500/30'
                    : 'bg-gradient-to-r from-red-500 to-rose-500 shadow-red-500/30'
                )}>
                  {badgeText}
                  {/* Pulse ring */}
                  <span className={cn(
                    'absolute inset-0 rounded-full animate-ping',
                    showMessagesBadge ? 'bg-blue-500/50' : 'bg-red-500/50'
                  )} />
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Plan badge */}
      <div className={cn(
        'relative mx-3 mb-3 p-3 rounded-xl bg-gradient-to-r border',
        currentPlan.gradient,
        currentPlan.border
      )}>
        <div className="flex items-center gap-2 mb-1">
          <currentPlan.icon className={cn('w-4 h-4', currentPlan.iconColor)} />
          <span className="text-xs font-semibold text-foreground">{currentPlan.label}</span>
        </div>
        <p className="text-[11px] text-muted-foreground">{currentPlan.description}</p>
      </div>

      {/* Logout */}
      <div className="relative p-3 border-t border-sidebar-border">
        <button
          onClick={logout}
          className="group flex items-center gap-3 w-full px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-red-500/10 hover:text-red-400 rounded-xl transition-all duration-300"
        >
          <LogOut className="w-5 h-5 transition-all duration-300 group-hover:scale-110 group-hover:-translate-x-0.5" />
          <span>{t('common.logout')}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
