import { AlertTriangle, Trash2, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { cn } from '../../utils/cn';

const ConfirmModal = ({
  open,
  onClose,
  onConfirm,
  title = 'Confirmer',
  message = 'Êtes-vous sûr de vouloir continuer ?',
  confirmText = 'Confirmer',
  cancelText = 'Annuler',
  variant = 'danger', // 'danger' | 'warning' | 'default'
  loading = false,
}) => {
  const handleConfirm = () => {
    onConfirm?.();
    if (!loading) {
      onClose?.();
    }
  };

  const iconMap = {
    danger: Trash2,
    warning: AlertTriangle,
    default: AlertTriangle,
  };

  const Icon = iconMap[variant];

  const colorMap = {
    danger: {
      icon: 'text-red-500',
      bg: 'bg-red-100 dark:bg-red-500/20',
      button: 'bg-red-500 hover:bg-red-600 text-white',
    },
    warning: {
      icon: 'text-amber-500',
      bg: 'bg-amber-100 dark:bg-amber-500/20',
      button: 'bg-amber-500 hover:bg-amber-600 text-white',
    },
    default: {
      icon: 'text-primary',
      bg: 'bg-primary/10',
      button: 'bg-primary hover:bg-primary/90 text-primary-foreground',
    },
  };

  const colors = colorMap[variant];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="sr-only">{title}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center text-center py-4">
          {/* Icon */}
          <div className={cn('w-16 h-16 rounded-full flex items-center justify-center mb-4', colors.bg)}>
            <Icon className={cn('w-8 h-8', colors.icon)} />
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {title}
          </h3>

          {/* Message */}
          <p className="text-sm text-muted-foreground max-w-xs">
            {message}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-2">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
            disabled={loading}
          >
            {cancelText}
          </Button>
          <Button
            onClick={handleConfirm}
            className={cn('flex-1', colors.button)}
            disabled={loading}
          >
            {loading ? 'Chargement...' : confirmText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmModal;
