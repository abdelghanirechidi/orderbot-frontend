import { ClipboardList } from 'lucide-react';
import OrderCard from './OrderCard';
import EmptyState from '../common/EmptyState';
import LoadingSpinner from '../common/LoadingSpinner';
import useOrdersStore from '../../stores/ordersStore';

const OrderList = ({ orders, loading, onStatusChange, onViewDetails, onUndoStatus }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Aucune commande"
        description="Les nouvelles commandes apparaitront ici en temps reel."
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {orders.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          onStatusChange={onStatusChange}
          onViewDetails={onViewDetails}
          onUndoStatus={onUndoStatus}
        />
      ))}
    </div>
  );
};

export default OrderList;
