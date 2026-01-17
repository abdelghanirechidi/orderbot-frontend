import { Link, useLocation } from 'react-router-dom';
import {
  ClipboardList,
  UtensilsCrossed,
  BarChart3,
  Settings,
  MessageCircle,
} from 'lucide-react';
import useOrdersStore from '../../stores/ordersStore';
import { cn } from '../../utils/cn';

const navigation = [
  { name: 'Commandes', href: '/app/dashboard', icon: ClipboardList },
  { name: 'Menu', href: '/app/menu', icon: UtensilsCrossed },
  { name: 'Stats', href: '/app/stats', icon: BarChart3 },
  { name: 'Support', href: '/app/messaging', icon: MessageCircle },
  { name: 'Config', href: '/app/settings', icon: Settings },
];

const MobileNav = () => {
  const location = useLocation();
  const newOrdersCount = useOrdersStore((state) => state.getNewOrdersCount());

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-card border-t border-border lg:hidden">
      <div className="flex items-center justify-around h-16">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href;
          const Icon = item.icon;
          const showBadge = item.href === '/app/dashboard' && newOrdersCount > 0;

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
                {showBadge && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 text-[10px] font-bold bg-destructive text-destructive-foreground rounded-full">
                    {newOrdersCount}
                  </span>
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
