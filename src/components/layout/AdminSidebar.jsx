import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  Store,
  CreditCard,
  MessageCircle,
  ShieldCheck,
  Activity,
  FileText,
  BookOpen,
  ChevronLeft,
  X,
  Wifi,
} from 'lucide-react';
import { useAdminVoiceCallContext } from '../providers/AdminVoiceCallProvider';
import { cn } from '../../utils/cn';

const navSections = [
  {
    label: 'PRINCIPAL',
    items: [
      { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/admin/restaurants', icon: Store, label: 'Restaurants' },
      { to: '/admin/subscriptions', icon: CreditCard, label: 'Abonnements' },
      { to: '/admin/messaging', icon: MessageCircle, label: 'Messages', hasBadge: true },
      { to: '/admin/admins', icon: ShieldCheck, label: 'Admins' },
    ],
  },
  {
    label: 'SYSTEME',
    items: [
      { to: '/admin/system', icon: Activity, label: 'Monitoring' },
      { to: '/admin/logs', icon: FileText, label: 'Logs' },
      { to: '/admin/docs', icon: BookOpen, label: 'Documentation' },
    ],
  },
];

const AdminSidebar = ({ collapsed, onToggle, mobileOpen, onMobileClose, unreadCount = 0 }) => {
  const location = useLocation();
  const voiceCallCtx = useAdminVoiceCallContext();
  const connectedAdmins = voiceCallCtx?.connectedAdmins || [];
  const onlineRestaurants = voiceCallCtx?.onlineRestaurants || [];

  // Close mobile sidebar on route change
  useEffect(() => {
    if (mobileOpen) {
      onMobileClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Close mobile sidebar on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && mobileOpen) {
        onMobileClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onMobileClose]);

  // Check if a nav item is active (exact or starts with for nested routes)
  const isItemActive = (to) => {
    // For /admin/dashboard, also match /admin exactly
    if (to === '/admin/dashboard') {
      return location.pathname === '/admin' || location.pathname === '/admin/dashboard';
    }
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo section */}
      <div
        className={cn(
          'flex items-center h-16 border-b border-[rgba(255,255,255,0.06)] px-4 shrink-0',
          collapsed ? 'justify-center' : 'gap-3'
        )}
      >
        <div className="w-9 h-9 bg-gradient-to-br from-[#f97316] to-[#fb923c] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.2)] shrink-0">
          <Shield className="w-[18px] h-[18px] text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <h1 className="text-[15px] font-bold tracking-tight text-[#fafafa] leading-tight truncate">
              SnackSapp
            </h1>
            <p className="text-[10px] font-medium uppercase tracking-[0.05em] text-[#71717a] leading-tight">
              Admin Panel
            </p>
          </div>
        )}
        {/* Collapse toggle - desktop only */}
        <button
          onClick={onToggle}
          className={cn(
            'hidden lg:flex items-center justify-center w-7 h-7 rounded-lg',
            'border border-[rgba(255,255,255,0.06)] bg-transparent',
            'text-[#71717a] hover:text-[#a1a1aa] hover:bg-[#1f1f23]',
            'transition-all duration-200 shrink-0',
            collapsed && 'absolute -right-3.5 top-5 bg-[#18181b] shadow-md z-10'
          )}
        >
          <ChevronLeft
            className={cn(
              'w-3.5 h-3.5 transition-transform duration-300',
              collapsed && 'rotate-180'
            )}
          />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-3 scrollbar-thin">
        {navSections.map((section) => (
          <div key={section.label} className="mb-5">
            {/* Section label */}
            {!collapsed && (
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#71717a]">
                {section.label}
              </p>
            )}
            {collapsed && <div className="mb-2 mx-auto w-6 border-t border-[rgba(255,255,255,0.06)]" />}

            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item.to);
                const showBadge = item.hasBadge && unreadCount > 0;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={() =>
                      cn(
                        'group relative flex items-center gap-3 rounded-xl transition-all duration-200',
                        collapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5',
                        active
                          ? 'bg-[#f97316] text-black font-semibold shadow-[0_2px_8px_rgba(249,115,22,0.3)]'
                          : 'text-[#71717a] hover:text-[#a1a1aa] hover:bg-[#1f1f23]'
                      )
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    <div className="relative shrink-0">
                      <Icon
                        className={cn(
                          'w-[18px] h-[18px] transition-all duration-200',
                          active
                            ? 'text-black'
                            : 'group-hover:text-[#f97316] group-hover:scale-110'
                        )}
                      />
                      {/* Unread badge on icon when collapsed */}
                      {showBadge && collapsed && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 flex items-center justify-center px-1 text-[9px] font-bold text-white bg-gradient-to-r from-red-500 to-rose-500 rounded-full shadow-lg shadow-red-500/30">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </div>

                    {!collapsed && (
                      <>
                        <span className="flex-1 text-[13px] font-medium truncate">
                          {item.label}
                        </span>

                        {/* Unread badge */}
                        {showBadge && (
                          <span
                            className={cn(
                              'relative min-w-[20px] h-5 flex items-center justify-center px-1.5 text-[10px] font-bold rounded-full',
                              active
                                ? 'bg-black/20 text-black'
                                : 'bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-lg shadow-red-500/30'
                            )}
                          >
                            {unreadCount > 9 ? '9+' : unreadCount}
                            {!active && (
                              <span className="absolute inset-0 rounded-full animate-ping bg-red-500/40" />
                            )}
                          </span>
                        )}
                      </>
                    )}

                    {/* Active indicator bar */}
                    {active && !collapsed && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-black/30 rounded-r-full" />
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom section - online indicator */}
      <div className="shrink-0 border-t border-[rgba(255,255,255,0.06)] p-3">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl bg-[rgba(34,197,94,0.06)] border border-[rgba(34,197,94,0.12)] transition-all duration-200',
            collapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
          )}
        >
          <div className="relative shrink-0">
            <Wifi className="w-4 h-4 text-[#22c55e]" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[#22c55e] rounded-full animate-pulse" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-[#22c55e] leading-tight">
                En ligne
              </p>
              <p className="text-[10px] text-[#71717a] leading-tight truncate">
                {connectedAdmins.length} admin{connectedAdmins.length !== 1 ? 's' : ''} &middot;{' '}
                {onlineRestaurants.length} resto{onlineRestaurants.length !== 1 ? 's' : ''}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-40',
          'bg-[#18181b] border-r border-[rgba(255,255,255,0.06)]',
          'transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]',
          collapsed ? 'lg:w-[72px]' : 'lg:w-[240px]'
        )}
        style={{
          boxShadow: '4px 0 24px -8px rgba(0,0,0,0.3)',
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          onClick={onMobileClose}
          style={{ animation: 'fadeIn 0.2s ease-out' }}
        />
      )}

      {/* Mobile sidebar drawer */}
      <aside
        className={cn(
          'lg:hidden fixed inset-y-0 left-0 z-50 w-[280px]',
          'bg-[#18181b] border-r border-[rgba(255,255,255,0.06)]',
          'shadow-[8px_0_32px_-8px_rgba(0,0,0,0.5)]',
          'transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Mobile close button */}
        <button
          onClick={onMobileClose}
          className="absolute top-4 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-lg bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] text-[#71717a] hover:text-[#fafafa] hover:bg-[#27272a] transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {sidebarContent}
      </aside>

      {/* Inline keyframes for mobile backdrop */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </>
  );
};

export default AdminSidebar;
