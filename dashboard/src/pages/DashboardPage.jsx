import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, LayoutGrid, Columns3, Plus, Archive, ChefHat } from 'lucide-react';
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

const DashboardPage = () => {
  const navigate = useNavigate();
  const {
    orders,
    summary,
    isLoading,
    filters,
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
  const [viewMode, setViewMode] = useState('list'); // 'list', 'queue', or 'archives'

  // Fetch orders on mount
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
      setCreatedOrder(newOrder); // Show success modal with customer code
    } catch (error) {
      console.error('Failed to create order:', error);
      throw error;
    }
  };

  const handlePaymentChange = async (orderId, isPaid) => {
    try {
      const updatedOrder = await ordersApi.updatePaymentStatus(orderId, isPaid);
      // Update in store
      const orderIndex = orders.findIndex(o => o.id === orderId);
      if (orderIndex !== -1) {
        const newOrders = [...orders];
        newOrders[orderIndex] = { ...newOrders[orderIndex], isPaid };
        setOrders(newOrders);
      }
      // Update selected order if it's the same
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

  // Get paginated orders
  const paginatedData = getPaginatedOrders();
  const newCount = summary.new || 0;

  return (
    <div className="pb-32 sm:pb-24 lg:pb-6 relative min-h-[calc(100vh-4rem)]">
      {/* Header - responsive */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <h2 className="text-sm sm:text-lg font-medium text-muted-foreground">
            {newCount > 0 && (
              <span className="text-primary font-bold">
                {newCount} nouvelle{newCount > 1 ? 's' : ''} commande{newCount > 1 ? 's' : ''}
              </span>
            )}
            {newCount === 0 && 'Aucune nouvelle commande'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {/* Cook Mode button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/cook-mode')}
            className="h-8 sm:h-9 text-xs sm:text-sm bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-0"
          >
            <ChefHat className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline ml-2">Mode Cuisinier</span>
          </Button>

          {/* View mode toggle */}
          <div className="flex items-center bg-muted rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Liste</span>
            </button>
            <button
              onClick={() => setViewMode('queue')}
              className={cn(
                'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all',
                viewMode === 'queue'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Columns3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">File</span>
            </button>
            <button
              onClick={() => setViewMode('archives')}
              className={cn(
                'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all',
                viewMode === 'archives'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Archive className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Archives</span>
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchOrders}
            disabled={isLoading}
            className="h-8 sm:h-9 text-xs sm:text-sm"
          >
            <RefreshCw className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4', isLoading && 'animate-spin')} />
            <span className="hidden sm:inline ml-2">Actualiser</span>
          </Button>
        </div>
      </div>

      {/* Filters - only show in list mode */}
      {viewMode === 'list' && <OrderFilters />}

      {/* Orders view */}
      {viewMode === 'list' ? (
        <OrderList
          orders={paginatedData.orders.filter(o =>
            // Exclude archived orders (delivered/cancelled AND paid)
            !((['DELIVERED', 'CANCELLED'].includes(o.status)) && o.isPaid === true)
          )}
          loading={isLoading}
          onStatusChange={handleStatusChange}
          onViewDetails={setSelectedOrder}
          onUndoStatus={handleUndoStatus}
        />
      ) : viewMode === 'queue' ? (
        <OrderQueue
          orders={orders.filter(o =>
            // Exclude archived orders (delivered/cancelled AND paid)
            !((['DELIVERED', 'CANCELLED'].includes(o.status)) && o.isPaid === true)
          )}
          onOrderClick={setSelectedOrder}
          onStatusChange={handleStatusChange}
        />
      ) : (
        // Archives view - show DELIVERED and CANCELLED orders that are PAID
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
          <div className="flex items-center gap-1 px-4 py-2.5 rounded-2xl bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
            <button
              onClick={() => handlePageChange(Math.max(1, paginatedData.currentPage - 1))}
              disabled={paginatedData.currentPage === 1}
              className={cn(
                'w-9 h-9 flex items-center justify-center rounded-xl text-sm font-semibold transition-all',
                paginatedData.currentPage === 1
                  ? 'text-slate-400/50 cursor-not-allowed'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/10 active:scale-95'
              )}
            >
              ‹
            </button>

            {/* Page numbers */}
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
                    'w-9 h-9 flex items-center justify-center rounded-xl text-sm font-semibold transition-all active:scale-95',
                    pageNum === paginatedData.currentPage
                      ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/10'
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
                  ? 'text-slate-400/50 cursor-not-allowed'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/10 active:scale-95'
              )}
            >
              ›
            </button>
          </div>
        </div>
      )}

      {/* Floating add button - above mobile nav */}
      <button
        onClick={() => setAddOrderModal(true)}
        className={cn(
          'fixed bottom-20 sm:bottom-24 lg:bottom-6 right-4 sm:right-6 z-50',
          'flex items-center justify-center',
          'w-12 h-12 sm:w-14 sm:h-14 rounded-full',
          'bg-orange-500 hover:bg-orange-600 active:scale-95',
          'text-white shadow-lg shadow-orange-500/30',
          'transition-all duration-200',
          'hover:shadow-xl hover:shadow-orange-500/40'
        )}
        title="Ajouter une commande manuelle"
      >
        <Plus className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      {/* Order details modal */}
      <OrderDetails
        order={selectedOrder}
        open={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleStatusChange}
        onCancel={handleCancelClick}
        onPaymentChange={handlePaymentChange}
      />

      {/* Cancel order modal */}
      <CancelOrderModal
        open={cancelModal.open}
        onClose={() => setCancelModal({ open: false, orderId: null })}
        onConfirm={handleCancelConfirm}
      />

      {/* Add order modal */}
      <AddOrderModal
        open={addOrderModal}
        onClose={() => setAddOrderModal(false)}
        onSubmit={handleAddOrder}
      />

      {/* Order created success modal */}
      <OrderCreatedModal
        open={!!createdOrder}
        onClose={() => setCreatedOrder(null)}
        order={createdOrder}
      />
    </div>
  );
};

export default DashboardPage;
