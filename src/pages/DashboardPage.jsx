import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
import OrderFilters from '../components/orders/OrderFilters';
import OrderList from '../components/orders/OrderList';
import OrderQueue from '../components/orders/OrderQueue';
import OrderDetails from '../components/orders/OrderDetails';
import CancelOrderModal from '../components/orders/CancelOrderModal';
import AddOrderModal from '../components/orders/AddOrderModal';
import OrderCreatedModal from '../components/orders/OrderCreatedModal';
import useOrdersStore from '../stores/ordersStore';
import * as ordersApi from '../api/orders';
import './DashboardPage.css';

// Status card component
const StatusCard = ({ icon: Icon, label, count, variant, isActive, onClick, pulse }) => {
  const cardClass = `status-card ${isActive ? `status-card--active status-card--${variant}` : ''}`;

  return (
    <button onClick={onClick} className={cardClass}>
      {pulse && count > 0 && (
        <span className="status-card__pulse">
          <span className="status-card__pulse-ring"></span>
          <span className="status-card__pulse-dot"></span>
        </span>
      )}
      <div className="status-card__icon">
        <Icon />
      </div>
      <div className="status-card__content">
        <p className="status-card__count">{count}</p>
        <p className="status-card__label">{label}</p>
      </div>
    </button>
  );
};

const DashboardPage = () => {
  const { t } = useTranslation();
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
    <div className="dashboard-page">
      {/* Command Bar - Status Overview */}
      <div className="command-bar">
        <div className="command-bar__container">
          {/* Status Cards */}
          <div className="status-cards-grid">
            <StatusCard
              icon={Zap}
              label={t('orders.status.new')}
              count={statusCounts.NEW}
              variant="new"
              isActive={statusFilter === 'NEW'}
              onClick={() => handleStatusFilterClick('NEW')}
              pulse={statusCounts.NEW > 0}
            />
            <StatusCard
              icon={ChefHat}
              label={t('orders.inCourse')}
              count={statusCounts.PREPARING}
              variant="preparing"
              isActive={statusFilter === 'PREPARING'}
              onClick={() => handleStatusFilterClick('PREPARING')}
            />
            <StatusCard
              icon={Package}
              label={t('orders.ready')}
              count={statusCounts.READY}
              variant="ready"
              isActive={statusFilter === 'READY'}
              onClick={() => handleStatusFilterClick('READY')}
            />
            <StatusCard
              icon={Truck}
              label={t('orders.status.delivering')}
              count={statusCounts.DELIVERING}
              variant="delivering"
              isActive={statusFilter === 'DELIVERING'}
              onClick={() => handleStatusFilterClick('DELIVERING')}
            />
          </div>

          {/* Divider */}
          <div className="command-bar__divider" />

          {/* Quick Actions */}
          <div className="command-bar__actions">
            {/* Cook Mode Button */}
            <button
              onClick={() => navigate('/cook-mode')}
              className="cook-mode-button"
            >
              <ChefHat />
              <span>{t('dashboard.cookMode')}</span>
            </button>

            {/* Refresh Button */}
            <button
              onClick={fetchOrders}
              disabled={isLoading}
              className="refresh-button"
            >
              <RefreshCw className={isLoading ? 'spinning' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* View Controls */}
      <div className="view-controls-section">
        {/* Left: Title & Active Filter */}
        <div className="page-title-section">
          <div className="page-title-wrapper">
            <Activity className="page-title-icon" />
            <h2 className="page-title">
              {statusFilter ? (
                <>
                  {statusFilter === 'NEW' && t('dashboard.newOrders')}
                  {statusFilter === 'PREPARING' && t('dashboard.preparing')}
                  {statusFilter === 'READY' && t('dashboard.readyToServe')}
                  {statusFilter === 'DELIVERING' && t('dashboard.delivering')}
                </>
              ) : (
                <>
                  {statusCounts.total} {statusCounts.total > 1 ? t('dashboard.activeOrdersPlural') : t('dashboard.activeOrderSingular')}
                </>
              )}
            </h2>
          </div>
          {statusFilter && (
            <button
              onClick={() => setStatusFilter(null)}
              className="clear-filter-button"
            >
              {t('dashboard.viewAll')}
            </button>
          )}
        </div>

        {/* Right: View Mode Toggle */}
        <div className="view-mode-controls">
          <button
            onClick={() => setViewMode('list')}
            className={`view-mode-button ${viewMode === 'list' ? 'view-mode-button--active' : ''}`}
          >
            <LayoutGrid />
            <span className="view-mode-label">{t('dashboard.list')}</span>
          </button>
          <button
            onClick={() => setViewMode('queue')}
            className={`view-mode-button ${viewMode === 'queue' ? 'view-mode-button--active' : ''}`}
          >
            <Columns3 />
            <span className="view-mode-label">{t('dashboard.kanban')}</span>
          </button>
          <button
            onClick={() => setViewMode('archives')}
            className={`view-mode-button ${viewMode === 'archives' ? 'view-mode-button--active' : ''}`}
          >
            <Archive />
            <span className="view-mode-label">{t('messaging.archives')}</span>
          </button>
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
            ['NEW', 'ACCEPTED', 'PREPARING', 'READY'].includes(o.status)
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

      {/* Floating pagination */}
      {viewMode === 'list' && paginatedData.totalPages > 1 && (
        <div className="floating-pagination">
          <div className="pagination-container">
            <button
              onClick={() => handlePageChange(Math.max(1, paginatedData.currentPage - 1))}
              disabled={paginatedData.currentPage === 1}
              className="pagination-button pagination-button--prev"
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
                  className={`pagination-button ${pageNum === paginatedData.currentPage ? 'pagination-button--active' : ''}`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => handlePageChange(Math.min(paginatedData.totalPages, paginatedData.currentPage + 1))}
              disabled={paginatedData.currentPage === paginatedData.totalPages}
              className="pagination-button pagination-button--next"
            >
              ›
            </button>
          </div>
        </div>
      )}

      {/* Floating add button */}
      <button
        onClick={() => setAddOrderModal(true)}
        className="floating-add-button"
        title={t('dashboard.addManualOrder')}
      >
        <Plus strokeWidth={2.5} />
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
