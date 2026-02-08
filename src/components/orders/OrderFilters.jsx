import { useState, useEffect } from 'react';
import { Search, Package, Clock, CreditCard, Truck, ShoppingBag, Store, AlertCircle, Calendar, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import useOrdersStore from '../../stores/ordersStore';
import useSettingsStore from '../../stores/settingsStore';
import { cn } from '../../utils/cn';

const QuickFilter = ({ active, onClick, icon: Icon, label, variant = 'default' }) => {
  const variants = {
    default: active
      ? 'bg-primary text-primary-foreground shadow-md'
      : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
    warning: active
      ? 'bg-amber-500 text-white shadow-md'
      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20',
    delivery: active
      ? 'bg-sky-500 text-white shadow-md'
      : 'bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20',
    pickup: active
      ? 'bg-fuchsia-500 text-white shadow-md'
      : 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 hover:bg-fuchsia-500/20',
    dineIn: active
      ? 'bg-amber-500 text-white shadow-md'
      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20',
    paid: active
      ? 'bg-emerald-500 text-white shadow-md'
      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20',
    unpaid: active
      ? 'bg-red-500 text-white shadow-md'
      : 'bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20',
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
        variants[variant]
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  );
};

const OrderFilters = () => {
  const { t } = useTranslation();
  const { filters, setFilters } = useOrdersStore();
  const { settings } = useSettingsStore();
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [productSearchInput, setProductSearchInput] = useState(filters.productSearch || '');

  const statusOptions = [
    { value: 'all', label: t('orders.allStatuses') },
    { value: 'new', label: t('orders.status.new') },
    { value: 'accepted', label: t('orders.status.accepted') },
    { value: 'preparing', label: t('orders.status.preparing') },
    { value: 'ready', label: t('orders.status.ready') },
    { value: 'delivering', label: t('orders.status.delivering') },
    { value: 'delivered', label: t('orders.status.delivered') },
    { value: 'cancelled', label: t('orders.status.cancelled') },
  ];

  // Get delivery settings
  const deliveryEnabled = settings?.settings?.deliveryEnabled !== false;
  const pickupEnabled = settings?.settings?.pickupEnabled !== false;
  const dineInEnabled = settings?.settings?.dineInEnabled ?? true;

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        setFilters({ search: searchInput, page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, setFilters]);

  // Debounce product search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (productSearchInput !== filters.productSearch) {
        setFilters({ productSearch: productSearchInput, page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [productSearchInput, filters.productSearch, setFilters]);

  const toggleTimeFilter = (value) => {
    setFilters({
      timeFilter: filters.timeFilter === value ? 'all' : value,
      page: 1,
    });
  };

  const toggleDeliveryType = (value) => {
    setFilters({
      deliveryType: filters.deliveryType === value ? 'all' : value,
      page: 1,
    });
  };

  const togglePaymentStatus = (value) => {
    setFilters({
      paymentStatus: filters.paymentStatus === value ? 'all' : value,
      page: 1,
    });
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setProductSearchInput('');
    setFilters({
      status: 'all',
      search: '',
      productSearch: '',
      deliveryType: 'all',
      paymentStatus: 'all',
      timeFilter: 'all',
      page: 1,
    });
  };

  const hasActiveFilters =
    filters.status !== 'all' ||
    filters.search ||
    filters.productSearch ||
    filters.deliveryType !== 'all' ||
    filters.paymentStatus !== 'all' ||
    filters.timeFilter !== 'all';

  return (
    <div className="space-y-3 mb-6">
      {/* Search inputs row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* General search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t('orders.searchOrder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Product search */}
        <div className="relative flex-1 sm:max-w-[250px]">
          <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t('orders.searchProduct')}
            value={productSearchInput}
            onChange={(e) => setProductSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Status filter */}
        <select
          value={filters.status}
          onChange={(e) => setFilters({ status: e.target.value, page: 1 })}
          className="h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {/* Quick filters row */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground font-medium mr-1">{t('orders.quickFilters')}</span>

        {/* Time filters */}
        <QuickFilter
          active={filters.timeFilter === 'today'}
          onClick={() => toggleTimeFilter('today')}
          icon={Calendar}
          label={t('orders.today')}
          variant="default"
        />
        <QuickFilter
          active={filters.timeFilter === 'late'}
          onClick={() => toggleTimeFilter('late')}
          icon={AlertCircle}
          label={t('orders.late')}
          variant="warning"
        />

        {/* Delivery type filters - conditionnés par les settings */}
        {(deliveryEnabled || pickupEnabled || dineInEnabled) && (
          <>
            <span className="w-px h-5 bg-border mx-1" />

            {deliveryEnabled && (
              <QuickFilter
                active={filters.deliveryType === 'DELIVERY'}
                onClick={() => toggleDeliveryType('DELIVERY')}
                icon={Truck}
                label={t('orders.delivery')}
                variant="delivery"
              />
            )}
            {pickupEnabled && (
              <QuickFilter
                active={filters.deliveryType === 'PICKUP'}
                onClick={() => toggleDeliveryType('PICKUP')}
                icon={ShoppingBag}
                label={t('orders.pickup')}
                variant="pickup"
              />
            )}
            {dineInEnabled && (
              <QuickFilter
                active={filters.deliveryType === 'DINE_IN'}
                onClick={() => toggleDeliveryType('DINE_IN')}
                icon={Store}
                label={t('orders.dineIn')}
                variant="dineIn"
              />
            )}

            <span className="w-px h-5 bg-border mx-1" />
          </>
        )}

        {/* Payment status filters */}
        <QuickFilter
          active={filters.paymentStatus === 'paid'}
          onClick={() => togglePaymentStatus('paid')}
          icon={CreditCard}
          label={t('orders.paid')}
          variant="paid"
        />
        <QuickFilter
          active={filters.paymentStatus === 'unpaid'}
          onClick={() => togglePaymentStatus('unpaid')}
          icon={CreditCard}
          label={t('orders.unpaid')}
          variant="unpaid"
        />

        {/* Clear filters */}
        {hasActiveFilters && (
          <>
            <span className="w-px h-5 bg-border mx-1" />
            <button
              onClick={clearAllFilters}
              className="flex items-center gap-1 px-2 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              {t('orders.clearFilters')}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default OrderFilters;
