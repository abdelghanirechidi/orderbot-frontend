import { useState, useRef, useEffect } from 'react';
import { Bell, User, Moon, Sun, X, BellOff, BellRing } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import useAuthStore from '../../stores/authStore';
import useOrdersStore from '../../stores/ordersStore';
import useThemeStore from '../../stores/themeStore';
import useNotificationStore from '../../stores/notificationStore';
import { formatRelativeTime, formatPrice } from '../../utils/formatters';
import OrderDetails from '../orders/OrderDetails';
import CancelOrderModal from '../orders/CancelOrderModal';
import * as ordersApi from '../../api/orders';
import { cn } from '../../utils/cn';

const Header = ({ title }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Get avatar data (base64) from user state
  const avatarData = user?.avatarData || null;
  const { theme, toggleTheme, initTheme } = useThemeStore();
  const orders = useOrdersStore((state) => state.orders);
  const newOrders = orders.filter((o) => o.status === 'NEW');
  const newOrdersCount = newOrders.length;

  // Dismissed notifications (stored locally to hide without changing order status)
  const [dismissedNotifications, setDismissedNotifications] = useState(() => {
    const saved = localStorage.getItem('dismissed-notifications');
    return saved ? JSON.parse(saved) : [];
  });

  // Filter out dismissed notifications
  const visibleNewOrders = newOrders.filter(o => !dismissedNotifications.includes(o.id));
  const visibleNewOrdersCount = visibleNewOrders.length;

  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelModal, setCancelModal] = useState({ open: false, orderId: null });
  const notifRef = useRef(null);
  const { updateOrder } = useOrdersStore();

  // Notification store
  const {
    permissionGranted,
    browserNotificationsEnabled,
    soundEnabled,
    requestPermission,
    setBrowserNotificationsEnabled,
    setSoundEnabled,
    initialize: initNotifications,
    testNotification,
  } = useNotificationStore();

  // Initialize theme and notifications on mount
  useEffect(() => {
    initTheme();
    initNotifications();
  }, [initTheme, initNotifications]);

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (order) => {
    setShowNotifications(false);
    setSelectedOrder(order);
  };

  const handleCloseOrderDetails = () => {
    setSelectedOrder(null);
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const updatedOrder = await ordersApi.updateOrderStatus(orderId, newStatus);
      updateOrder(orderId, updatedOrder);
      setSelectedOrder(null);
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleCancelClick = (orderId) => {
    setCancelModal({ open: true, orderId });
    setSelectedOrder(null);
  };

  const handleCancelConfirm = async (reason) => {
    try {
      const cancelledOrder = await ordersApi.cancelOrder(cancelModal.orderId, reason || '');
      updateOrder(cancelModal.orderId, cancelledOrder);
      setCancelModal({ open: false, orderId: null });
    } catch (error) {
      console.error('Failed to cancel order:', error);
    }
  };

  const handleEnableNotifications = async () => {
    const granted = await requestPermission();
    if (granted) {
      setBrowserNotificationsEnabled(true);
      testNotification();
    }
  };

  // Dismiss a notification (hide it without changing order status)
  const handleDismissNotification = (e, orderId) => {
    e.stopPropagation(); // Prevent opening order details
    const newDismissed = [...dismissedNotifications, orderId];
    setDismissedNotifications(newDismissed);
    localStorage.setItem('dismissed-notifications', JSON.stringify(newDismissed));
  };

  // Clear all dismissed notifications (reset)
  const handleClearAllDismissed = () => {
    setDismissedNotifications([]);
    localStorage.removeItem('dismissed-notifications');
  };

  // Dismiss ALL visible notifications at once
  const handleDismissAllNotifications = () => {
    const allVisibleIds = visibleNewOrders.map(o => o.id);
    const newDismissed = [...new Set([...dismissedNotifications, ...allVisibleIds])];
    setDismissedNotifications(newDismissed);
    localStorage.setItem('dismissed-notifications', JSON.stringify(newDismissed));
  };

  // Check if browser notifications need to be enabled
  const needsNotificationPermission = 'Notification' in window && Notification.permission === 'default';
  const notificationsBlocked = 'Notification' in window && Notification.permission === 'denied';

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between h-14 sm:h-16 px-3 sm:px-4 glass border-b border-border/50 lg:px-8">
        {/* Page title */}
        <h1 className="text-lg sm:text-xl font-semibold font-display lg:text-2xl tracking-tight truncate max-w-[150px] sm:max-w-none">{title}</h1>

        {/* Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="relative p-2.5 text-muted-foreground hover:text-foreground bg-muted/30 hover:bg-muted/50 rounded-xl transition-all duration-300 group"
            title={theme === 'dark' ? t('notifications.lightMode') : t('notifications.darkMode')}
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 transition-transform duration-300 group-hover:rotate-45" />
            ) : (
              <Moon className="w-5 h-5 transition-transform duration-300 group-hover:-rotate-12" />
            )}
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2.5 text-muted-foreground hover:text-foreground bg-muted/30 hover:bg-muted/50 rounded-xl transition-all duration-300"
            >
              <Bell className="w-5 h-5" />
              {visibleNewOrdersCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[20px] h-5 px-1 text-[10px] font-bold bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-full shadow-lg shadow-red-500/30">
                  {visibleNewOrdersCount > 9 ? '9+' : visibleNewOrdersCount}
                  <span className="absolute inset-0 rounded-full bg-red-500/50 animate-ping" />
                </span>
              )}
            </button>

            {/* Notifications dropdown - Premium glass design - Mobile optimized */}
            {showNotifications && (
              <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-[4.5rem] sm:top-auto sm:mt-2 w-auto sm:w-80 bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-50 animate-in-scale max-h-[70vh] sm:max-h-[80vh]">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-primary" />
                    <span className="font-semibold">{t('notifications.title')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {visibleNewOrders.length > 0 && (
                      <button
                        onClick={handleDismissAllNotifications}
                        className="px-2 py-1 text-[10px] font-medium text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        {t('notifications.clearAll', 'Tout effacer')}
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="p-1.5 hover:bg-muted/50 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Notification permission banner */}
                {needsNotificationPermission && (
                  <div className="px-4 py-3 bg-amber-500/10 border-b border-border">
                    <div className="flex items-start gap-3">
                      <BellOff className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                          {t('notifications.notificationsDisabled')}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {t('notifications.enableNotificationsMessage')}
                        </p>
                        <button
                          onClick={handleEnableNotifications}
                          className="mt-2 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium rounded-lg transition-colors"
                        >
                          {t('notifications.enableNotifications')}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {notificationsBlocked && (
                  <div className="px-4 py-3 bg-red-500/10 border-b border-border">
                    <div className="flex items-start gap-3">
                      <BellOff className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-red-700 dark:text-red-400">
                          {t('notifications.notificationsBlocked')}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {t('notifications.notificationsBlockedMessage')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Settings row */}
                {permissionGranted && (
                  <div className="px-4 py-2 border-b border-border flex items-center justify-between bg-muted/10">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={cn(
                          'p-1.5 rounded-lg transition-colors',
                          soundEnabled ? 'bg-primary/10 text-primary' : 'bg-muted/50 text-muted-foreground'
                        )}
                        title={soundEnabled ? t('notifications.disableSound') : t('notifications.enableSound')}
                      >
                        {soundEnabled ? <BellRing className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                      </button>
                      <span className="text-xs text-muted-foreground">
                        {soundEnabled ? t('notifications.soundEnabled') : t('notifications.soundDisabled')}
                      </span>
                    </div>
                    <button
                      onClick={testNotification}
                      className="text-xs text-primary hover:underline"
                    >
                      {t('notifications.test')}
                    </button>
                  </div>
                )}

                <div className="max-h-80 overflow-y-auto scrollbar-thin">
                  {visibleNewOrders.length === 0 ? (
                    <div className="px-4 py-10 text-center text-muted-foreground">
                      <Bell className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                      <p className="text-sm">{t('notifications.noNewOrders')}</p>
                    </div>
                  ) : (
                    visibleNewOrders.slice(0, 5).map((order, index) => (
                      <div
                        key={order.id}
                        className="relative group w-full px-4 py-3 text-left hover:bg-muted/30 border-b border-border/30 last:border-0 transition-all duration-200"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <button
                          onClick={() => handleNotificationClick(order)}
                          className="w-full text-left"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 bg-blue-500 rounded-full pulse-live" />
                                <p className="font-medium text-sm truncate">{order.orderNumber}</p>
                                {order.customerCode && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-orange-500/20 text-orange-500 rounded">
                                    #{order.customerCode}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                {order.customerName || t('notifications.customer')}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-bold text-sm text-primary">
                                {formatPrice(order.total)}
                              </p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {formatRelativeTime(order.createdAt)}
                              </p>
                            </div>
                          </div>
                        </button>
                        {/* Dismiss button */}
                        <button
                          onClick={(e) => handleDismissNotification(e, order.id)}
                          className="absolute top-2 right-2 p-1.5 bg-muted/50 hover:bg-red-500/20 hover:text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                          title={t('notifications.hideNotification')}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                {visibleNewOrders.length > 5 && (
                  <div className="px-4 py-3 border-t border-border/30 bg-muted/20">
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/app/dashboard');
                      }}
                      className="w-full py-2 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                    >
                      {t('notifications.viewAll')} →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User - clickable to go to profile */}
          <button
            onClick={() => navigate('/app/profile')}
            className="flex items-center gap-3 ml-1 px-2 py-1.5 rounded-xl hover:bg-muted/30 transition-all duration-300 group"
          >
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium group-hover:text-foreground transition-colors">{user?.firstName || t('notifications.admin')}</p>
              <p className="text-[10px] text-muted-foreground">{user?.email}</p>
            </div>
            <div className="relative">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-primary via-primary to-orange-400 text-primary-foreground rounded-xl shadow-lg shadow-primary/25 overflow-hidden transition-transform duration-300 group-hover:scale-105">
                {avatarData ? (
                  <img src={avatarData} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5" />
                )}
              </div>
              {/* Online indicator */}
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-background" />
            </div>
          </button>
        </div>

        {/* Order details modal */}
        <OrderDetails
          order={selectedOrder}
          open={!!selectedOrder}
          onClose={handleCloseOrderDetails}
          onStatusChange={handleStatusChange}
          onCancel={handleCancelClick}
        />
      </header>

      {/* Cancel order modal - same as in DashboardPage */}
      <CancelOrderModal
        open={cancelModal.open}
        onClose={() => setCancelModal({ open: false, orderId: null })}
        onConfirm={handleCancelConfirm}
      />
    </>
  );
};

export default Header;
