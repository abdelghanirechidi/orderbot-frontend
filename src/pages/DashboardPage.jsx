import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  LayoutGrid,
  Columns3,
  Plus,
  Archive,
  ChefHat,
  Zap,
  Package,
  Truck,
  Activity,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import OrderFilters from '../components/orders/OrderFilters';
import OrderList from '../components/orders/OrderList';
import OrderQueue from '../components/orders/OrderQueue';
import OrderDetails from '../components/orders/OrderDetails';
import CancelOrderModal from '../components/orders/CancelOrderModal';
import AddOrderModal from '../components/orders/AddOrderModal';
import OrderCreatedModal from '../components/orders/OrderCreatedModal';
import useOrdersStore from '../stores/ordersStore';
import * as ordersApi from '../api/orders';
import { cn } from '../utils/cn';
import './DashboardPage.css';

// Status card component for the command bar
const StatusCard = ({ icon: Icon, label, count, color, isActive, onClick, pulse }) => (
  <button
    onClick={onClick}
    className={cn(
      'relative flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-2 sm:py-3 rounded-xl sm:rounded-2xl transition-all duration-300',
      'border backdrop-blur-sm touch-target',
      isActive
        ? `${color} border-transparent shadow-lg`
        : 'bg-card/50 border-border/50 hover:bg-card/80 hover:border-border',
      'group'
    )}
  >
    {pulse && count > 0 && (
      <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 sm:h-4 sm:w-4">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-3.5 w-3.5 sm:h-4 sm:w-4 bg-amber-500" />
      </span>
    )}
    <div className={cn(
      'p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-colors',
      isActive ? 'bg-white/20' : 'bg-muted group-hover:bg-muted/80'
    )}>
      <Icon className={cn('w-4 h-4 sm:w-5 sm:h-5', isActive ? 'text-white' : 'text-muted-foreground')} />
    </div>
    <div className="text-left min-w-0">
      <p className={cn(
        'text-xl sm:text-2xl font-black tracking-tight leading-none',
        isActive ? 'text-white' : 'text-foreground'
      )}>
        {count}
      </p>
      <p className={cn(
        'text-[10px] sm:text-xs font-medium mt-0.5 truncate',
        isActive ? 'text-white/80' : 'text-muted-foreground'
      )}>
        {label}
      </p>
    </div>
  </button>
);

const DashboardPage = () => {
  const navigate = useNavigate();
  const {
    orders,
    summary,
    isLoading,
    setOrders,
    setSummary,
    setPagination,
    setLoading,
    updateOrderStatus,
    setFilters,
    getPaginatedOrders,
    addOrder,
  } = useOrdersStore();

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelModal, setCancelModal] = useState({ open: false, orderId: null });
  const [addOrderModal, setAddOrderModal] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [statusFilter, setStatusFilter] = useState(null);

  // Calculate status counts
  const statusCounts = useMemo(() => {
    const counts = {
      NEW: 0,
      PREPARING: 0,
      READY: 0,
      DELIVERING: 0,
      DELIVERED: 0,
      total: 0,
    };
    orders.forEach(o => {
      if (o.status === 'NEW' || o.status === 'ACCEPTED') counts.NEW++;
      else if (o.status === 'PREPARING') counts.PREPARING++;
      else if (o.status === 'READY') counts.READY++;
      else if (o.status === 'DELIVERING') counts.DELIVERING++;
      else if (o.status === 'DELIVERED' && !o.isPaid) counts.DELIVERED++;
      if (!['DELIVERED', 'CANCELLED'].includes(o.status) || !o.isPaid) counts.total++;
    });
    return counts;
  }, [orders]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await ordersApi.getOrders();
      setOrders(data.orders);
      setSummary(data.summary);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await ordersApi.updateOrderStatus(orderId, newStatus);
      updateOrderStatus(orderId, newStatus);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (error) {
      console.error('Failed to update order status:', error);
    }
  };

  const handleCancelClick = (orderId) => {
    setCancelModal({ open: true, orderId });
    setSelectedOrder(null);
  };

  const handleCancelConfirm = async (reason) => {
    try {
      await ordersApi.cancelOrder(cancelModal.orderId, reason || '');
      updateOrderStatus(cancelModal.orderId, 'CANCELLED');
      setCancelModal({ open: false, orderId: null });
    } catch (error) {
      console.error('Failed to cancel order:', error);
    }
  };

  const handleUndoStatus = async (orderId, previousStatus) => {
    try {
      await ordersApi.updateOrderStatus(orderId, previousStatus);
      updateOrderStatus(orderId, previousStatus);
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: previousStatus });
      }
    } catch (error) {
      console.error('Failed to undo order status:', error);
    }
  };

  const handleAddOrder = async (orderData) => {
    try {
      const newOrder = await ordersApi.createOrder(orderData);
      addOrder(newOrder);
      setAddOrderModal(false);
      setCreatedOrder(newOrder);
    } catch (error) {
      console.error('Failed to create order:', error);
      throw error;
    }
  };

  const handlePaymentChange = async (orderId, isPaid) => {
    try {
      await ordersApi.updatePaymentStatus(orderId, isPaid);
      const orderIndex = orders.findIndex(o => o.id === orderId);
      if (orderIndex !== -1) {
        const newOrders = [...orders];
        newOrders[orderIndex] = { ...newOrders[orderIndex], isPaid };
        setOrders(newOrders);
      }
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, isPaid });
      }
    } catch (error) {
      console.error('Failed to update payment status:', error);
    }
  };

  const handlePageChange = (page) => {
    setFilters({ page });
  };

  const handleStatusFilterClick = (status) => {
    setStatusFilter(statusFilter === status ? null : status);
  };

  // Get filtered and paginated orders
  const paginatedData = getPaginatedOrders();

  // Apply status filter
  const filteredOrders = useMemo(() => {
    let filtered = paginatedData.orders.filter(o =>
      !((['DELIVERED', 'CANCELLED'].includes(o.status)) && o.isPaid === true)
    );

    if (statusFilter) {
      if (statusFilter === 'NEW') {
        filtered = filtered.filter(o => o.status === 'NEW' || o.status === 'ACCEPTED');
      } else {
        filtered = filtered.filter(o => o.status === statusFilter);
      }
    }

    return filtered;
  }, [paginatedData.orders, statusFilter]);

  return (
    <div className="pb-32 sm:pb-24 lg:pb-6 relative min-h-[calc(100vh-4rem)]">
      {/* Command Bar - Status Overview */}
      <div className="mb-4 sm:mb-6 p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900/5 to-slate-800/5 dark:from-slate-800/50 dark:to-slate-900/50 border border-border/50 backdrop-blur-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 sm:gap-4">
          {/* Status Cards */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-3">
            <StatusCard
              icon={Zap}
              label="Nouvelles"
              count={statusCounts.NEW}
              color="bg-gradient-to-br from-amber-500 to-orange-600"
              isActive={statusFilter === 'NEW'}
              onClick={() => handleStatusFilterClick('NEW')}
              pulse={statusCounts.NEW > 0}
            />
            <StatusCard
              icon={ChefHat}
              label="En cours"
              count={statusCounts.PREPARING}
              color="bg-gradient-to-br from-blue-500 to-indigo-600"
              isActive={statusFilter === 'PREPARING'}
              onClick={() => handleStatusFilterClick('PREPARING')}
            />
            <StatusCard
              icon={Package}
              label="Prêtes"
              count={statusCounts.READY}
              color="bg-gradient-to-br from-emerald-500 to-teal-600"
              isActive={statusFilter === 'READY'}
              onClick={() => handleStatusFilterClick('READY')}
            />
            <StatusCard
              icon={Truck}
              label="Livraison"
              count={statusCounts.DELIVERING}
              color="bg-gradient-to-br from-purple-500 to-pink-600"
              isActive={statusFilter === 'DELIVERING'}
              onClick={() => handleStatusFilterClick('DELIVERING')}
            />
          </div>

          {/* Divider */}
          <div className="hidden lg:block w-px h-16 bg-border/50" />

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            {/* Cook Mode - Prominent */}
            <Button
              onClick={() => navigate('/cook-mode')}
              className={cn(
                'flex-1 sm:flex-none h-10 sm:h-12 px-3 sm:px-5 rounded-xl sm:rounded-2xl font-bold text-white shadow-lg',
                'bg-gradient-to-r from-amber-500 via-orange-500 to-red-500',
                'hover:from-amber-600 hover:via-orange-600 hover:to-red-600',
                'hover:shadow-xl hover:shadow-orange-500/25',
                'transition-all duration-300 hover:scale-105 active:scale-95'
              )}
            >
              <ChefHat className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2" />
              <span className="text-sm sm:text-base">Cuisine</span>
            </Button>

            {/* Refresh */}
            <Button
              variant="outline"
              size="icon"
              onClick={fetchOrders}
              disabled={isLoading}
              className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl border-border/50 shrink-0"
            >
              <RefreshCw className={cn('w-4 h-4 sm:w-5 sm:h-5', isLoading && 'animate-spin')} />
            </Button>
          </div>
        </div>
      </div>

      {/* View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        {/* Left: Title & Active Filter */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">
              {statusFilter ? (
                <>
                  {statusFilter === 'NEW' && 'Nouvelles commandes'}
                  {statusFilter === 'PREPARING' && 'En préparation'}
                  {statusFilter === 'READY' && 'Prêtes à servir'}
                  {statusFilter === 'DELIVERING' && 'En livraison'}
                </>
              ) : (
                <>
                  {statusCounts.total} commande{statusCounts.total > 1 ? 's' : ''} active{statusCounts.total > 1 ? 's' : ''}
                </>
              )}
            </h2>
          </div>
          {statusFilter && (
            <button
              onClick={() => setStatusFilter(null)}
              className="text-xs text-muted-foreground hover:text-foreground underline"
            >
              Voir tout
            </button>
          )}
        </div>

        {/* Right: View Mode Toggle */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-muted/50 border border-border/50">
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Liste</span>
            </button>
            <button
              onClick={() => setViewMode('queue')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                viewMode === 'queue'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Columns3 className="w-4 h-4" />
              <span className="hidden sm:inline">Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('archives')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all',
                viewMode === 'archives'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Archive className="w-4 h-4" />
              <span className="hidden sm:inline">Archives</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters - only show in list mode */}
      {viewMode === 'list' && <OrderFilters />}

      {/* Orders view */}
      {viewMode === 'list' ? (
        <OrderList
          orders={filteredOrders}
          loading={isLoading}
          onStatusChange={handleStatusChange}
          onViewDetails={setSelectedOrder}
          onUndoStatus={handleUndoStatus}
        />
      ) : viewMode === 'queue' ? (
        <OrderQueue
          orders={orders.filter(o =>
            !['DELIVERED', 'CANCELLED'].includes(o.status)
          )}
          onOrderClick={setSelectedOrder}
          onStatusChange={handleStatusChange}
        />
      ) : (
        <OrderList
          orders={orders.filter(o =>
            ['DELIVERED', 'CANCELLED'].includes(o.status) && o.isPaid === true
          )}
          loading={isLoading}
          onStatusChange={handleStatusChange}
          onViewDetails={setSelectedOrder}
          onUndoStatus={handleUndoStatus}
        />
      )}

      {/* Floating pagination - glassmorphism style */}
      {viewMode === 'list' && paginatedData.totalPages > 1 && (
        <div className="fixed bottom-20 sm:bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40">
          <div className="flex items-center gap-1 px-4 py-2.5 rounded-2xl bg-background/80 backdrop-blur-xl border border-border/50 shadow-2xl">
            <button
              onClick={() => handlePageChange(Math.max(1, paginatedData.currentPage - 1))}
              disabled={paginatedData.currentPage === 1}
              className={cn(
                'w-9 h-9 flex items-center justify-center rounded-xl text-sm font-semibold transition-all',
                paginatedData.currentPage === 1
                  ? 'text-muted-foreground/30 cursor-not-allowed'
                  : 'text-foreground hover:bg-muted active:scale-95'
              )}
            >
              ‹
            </button>

            {Array.from({ length: Math.min(5, paginatedData.totalPages) }, (_, i) => {
              let pageNum;
              if (paginatedData.totalPages <= 5) {
                pageNum = i + 1;
              } else if (paginatedData.currentPage <= 3) {
                pageNum = i + 1;
              } else if (paginatedData.currentPage >= paginatedData.totalPages - 2) {
                pageNum = paginatedData.totalPages - 4 + i;
              } else {
                pageNum = paginatedData.currentPage - 2 + i;
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={cn(
                    'w-9 h-9 flex items-center justify-center rounded-xl text-sm font-bold transition-all active:scale-95',
                    pageNum === paginatedData.currentPage
                      ? 'bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                      : 'text-foreground hover:bg-muted'
                  )}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => handlePageChange(Math.min(paginatedData.totalPages, paginatedData.currentPage + 1))}
              disabled={paginatedData.currentPage === paginatedData.totalPages}
              className={cn(
                'w-9 h-9 flex items-center justify-center rounded-xl text-sm font-semibold transition-all',
                paginatedData.currentPage === paginatedData.totalPages
                  ? 'text-muted-foreground/30 cursor-not-allowed'
                  : 'text-foreground hover:bg-muted active:scale-95'
              )}
            >
              ›
            </button>
          </div>
        </div>
      )}

      {/* Floating add button */}
      <button
        onClick={() => setAddOrderModal(true)}
        className={cn(
          'fixed bottom-20 sm:bottom-24 lg:bottom-6 right-4 sm:right-6 z-50',
          'flex items-center justify-center',
          'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl',
          'bg-gradient-to-br from-orange-500 to-amber-600',
          'hover:from-orange-600 hover:to-amber-700',
          'text-white shadow-xl shadow-orange-500/30',
          'transition-all duration-300',
          'hover:shadow-2xl hover:shadow-orange-500/40 hover:scale-105',
          'active:scale-95'
        )}
        title="Ajouter une commande manuelle"
      >
        <Plus className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.5} />
      </button>

      {/* Modals */}
      <OrderDetails
        order={selectedOrder}
        open={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleStatusChange}
        onCancel={handleCancelClick}
        onPaymentChange={handlePaymentChange}
      />

      <CancelOrderModal
        open={cancelModal.open}
        onClose={() => setCancelModal({ open: false, orderId: null })}
        onConfirm={handleCancelConfirm}
      />

      <AddOrderModal
        open={addOrderModal}
        onClose={() => setAddOrderModal(false)}
        onSubmit={handleAddOrder}
      />

      <OrderCreatedModal
        open={!!createdOrder}
        onClose={() => setCreatedOrder(null)}
        order={createdOrder}
      />
    </div>
  );
};

export default DashboardPage;
