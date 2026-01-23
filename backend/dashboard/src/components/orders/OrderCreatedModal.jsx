import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Check, Printer } from 'lucide-react';

const OrderCreatedModal = ({ open, onClose, order }) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="sr-only">Commande créée</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center text-center py-6">
          {/* Success icon */}
          <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-500/20 flex items-center justify-center mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Commande créée avec succès !
          </h3>

          {/* Customer code - BIG and prominent */}
          <div className="my-6 p-6 rounded-xl bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/30 dark:to-orange-800/20 border-2 border-orange-200 dark:border-orange-700">
            <p className="text-sm font-medium text-orange-800 dark:text-orange-300 mb-2">
              Code client
            </p>
            <div className="text-6xl font-black text-orange-600 dark:text-orange-400 tracking-wider">
              #{order.customerCode}
            </div>
          </div>

          {/* Order details */}
          <div className="w-full space-y-2 text-sm text-muted-foreground mb-6">
            <div className="flex justify-between">
              <span>Client :</span>
              <span className="font-medium text-foreground">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>N° commande :</span>
              <span className="font-mono text-xs text-foreground">{order.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Total :</span>
              <span className="font-semibold text-foreground">{order.total}€</span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground max-w-xs mb-4">
            Notez le <strong>code client #{order.customerCode}</strong> sur le ticket et donnez-le au client
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={handlePrint}
            className="flex-1"
          >
            <Printer className="w-4 h-4 mr-2" />
            Imprimer
          </Button>
          <Button
            onClick={onClose}
            className="flex-1 bg-orange-500 hover:bg-orange-600"
          >
            OK
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderCreatedModal;
