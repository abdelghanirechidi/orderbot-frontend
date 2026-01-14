import { Badge } from '../ui/badge';
import { cn } from '../../utils/cn';

const statusConfig = {
  NEW: {
    label: 'Nouvelle',
    className: 'bg-blue-500 text-white border-blue-600 shadow-blue-500/30 dark:bg-blue-500 dark:border-blue-400',
  },
  ACCEPTED: {
    label: 'Acceptée',
    className: 'bg-emerald-500 text-white border-emerald-600 shadow-emerald-500/30 dark:bg-emerald-500 dark:border-emerald-400',
  },
  PREPARING: {
    label: 'En préparation',
    className: 'bg-amber-500 text-white border-amber-600 shadow-amber-500/30 dark:bg-amber-400 dark:text-amber-950 dark:border-amber-300',
  },
  READY: {
    label: 'Prête',
    className: 'bg-violet-500 text-white border-violet-600 shadow-violet-500/30 dark:bg-violet-500 dark:border-violet-400',
  },
  DELIVERING: {
    label: 'En livraison',
    className: 'bg-orange-500 text-white border-orange-600 shadow-orange-500/30 dark:bg-orange-500 dark:border-orange-400',
  },
  DELIVERED: {
    label: 'Livrée',
    className: 'bg-slate-400 text-white border-slate-500 shadow-slate-400/30 dark:bg-slate-500 dark:border-slate-400',
  },
  CANCELLED: {
    label: 'Annulée',
    className: 'bg-red-500 text-white border-red-600 shadow-red-500/30 dark:bg-red-500 dark:border-red-400',
  },
};

const StatusBadge = ({ status, size = 'default' }) => {
  const config = statusConfig[status?.toUpperCase()] || statusConfig.NEW;

  return (
    <Badge
      className={cn(
        'font-bold border shadow-md',
        size === 'sm' && 'text-[10px] px-1.5 py-0',
        size === 'default' && 'text-[11px] px-2 py-0.5',
        config.className
      )}
    >
      {config.label}
    </Badge>
  );
};

export default StatusBadge;
