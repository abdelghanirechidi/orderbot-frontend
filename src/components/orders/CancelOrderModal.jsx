import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { Button } from '../ui/button';

const CancelOrderModal = ({ open, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm(reason);
      setReason('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setReason('');
    onClose();
  };

  const quickReasons = [
    'Client injoignable',
    'Rupture de stock',
    'Demande du client',
    'Adresse incorrecte',
  ];

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-destructive/10">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>Annuler la commande</DialogTitle>
              <DialogDescription>
                Cette action est irreversible
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Quick reasons */}
          <div className="flex flex-wrap gap-2">
            {quickReasons.map((quickReason) => (
              <button
                key={quickReason}
                type="button"
                onClick={() => setReason(quickReason)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                  reason === quickReason
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-muted/50 border-border hover:bg-muted'
                }`}
              >
                {quickReason}
              </button>
            ))}
          </div>

          {/* Reason textarea */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Raison de l'annulation (optionnel)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Entrez la raison de l'annulation..."
              className="w-full min-h-[100px] p-3 text-base rounded-xl border border-border bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              style={{ fontSize: '16px' }} // Prevents zoom on iOS
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3">
          <Button
            variant="outline"
            onClick={handleClose}
            className="flex-1 h-11 rounded-xl"
            disabled={isSubmitting}
          >
            Retour
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            className="flex-1 h-11 rounded-xl"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Annulation...' : 'Confirmer l\'annulation'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CancelOrderModal;
