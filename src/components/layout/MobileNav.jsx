import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList,
  UtensilsCrossed,
  BarChart3,
  Settings,
  MessageCircle,
} from 'lucide-react';
import useOrdersStore from '../../stores/ordersStore';
import useMessagingStore from '../../stores/messagingStore';
import useAuthStore from '../../stores/authStore';
import { cn } from '../../utils/cn';

// Format badge count - max "9+"
const formatBadgeCount = (count) => {
  if (count <= 0) return null;
  if (count > 9) return '9+';
  return count.toString();
};

const MobileNav = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { user } = useAuthStore();
  const newOrdersCount = useOrdersStore((state) => state.getNewOrdersCount());
  const { unreadCount: unreadMessagesCount, fetchUnreadCount } = useMessagingStore();
  const showEmailAlert = user && !user.emailVerified;

  const navigation = [
    { name: t('nav.orders'), href: '/app/dashboard', icon: ClipboardList },
    { name: t('nav.menu'), href: '/app/menu', icon: UtensilsCrossed },
    { name: t('nav.statistics'), href: '/app/stats', icon: BarChart3 },
    { name: t('nav.support'), href: '/app/messaging', icon: MessageCircle },
    { name: t('nav.settings'), href: '/app/settings', icon: Settings },
  ];

  // Fetch unread messages count on mount
  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // Every 30s
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-lg border-t border-border lg:hidden safe-area-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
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
                'relative flex flex-col items-center justify-center flex-1 h-full text-xs transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {badgeText && (
                  <span className={cn(
                    'absolute -top-1.5 -right-2 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white rounded-full',
                    showMessagesBadge ? 'bg-blue-500' : 'bg-destructive'
                  )}>
                    {badgeText}
                  </span>
                )}
                {showSettingsAlert && !badgeText && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-500 rounded-full" />
                )}
              </div>
              <span className="mt-1">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNav;
