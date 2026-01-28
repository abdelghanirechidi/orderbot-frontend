import { useRef, useState } from 'react';
import { MapPin, Phone, Clock, Copy, PhoneCall, FileText, Download, CreditCard, Banknote, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import StatusBadge from './StatusBadge';
import OrderInvoice from './OrderInvoice';
import { formatPrice, formatDate, formatPhone } from '../../utils/formatters';
import useSettingsStore from '../../stores/settingsStore';
import { cn } from '../../utils/cn';

const OrderDetails = ({ order, open, onClose, onStatusChange, onCancel, onPaymentChange }) => {
  const invoiceRef = useRef();
  const { settings } = useSettingsStore();

  if (!order) return null;

  const copyAddress = () => {
    if (order.deliveryAddress) {
      navigator.clipboard.writeText(order.deliveryAddress);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const invoiceHtml = invoiceRef.current.innerHTML;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Facture ${order.orderNumber}</title>
          <style>
            body {
              margin: 0;
              padding: 20px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            }
            @media print {
              body { margin: 0; padding: 10mm; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          ${invoiceHtml}
          <script>
            window.onload = () => {
              window.print();
              window.onafterprint = () => window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownload = async () => {
    try {
      // Use html2canvas if available, otherwise fallback to print
      if (typeof window !== 'undefined' && window.html2canvas) {
        const element = invoiceRef.current;
        const canvas = await window.html2canvas(element, {
          scale: 2,
          backgroundColor: '#ffffff',
        });

        const link = document.createElement('a');
        link.download = `facture-${order.orderNumber}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } else {
        // Fallback: just print
        handlePrint();
      }
    } catch (error) {
      console.error('Failed to download invoice:', error);
      // Fallback to print
      handlePrint();
    }
  };

  const getNextStatus = (currentStatus) => {
    const transitions = {
      NEW: 'ACCEPTED',
      ACCEPTED: 'PREPARING',
      PREPARING: 'READY',
      READY: order.deliveryType === 'DELIVERY' ? 'DELIVERING' : 'DELIVERED',
      DELIVERING: 'DELIVERED',
    };
    return transitions[currentStatus];
  };

  const nextStatus = getNextStatus(order.status);
  const canChange = nextStatus && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
  const canCancel = order.status !== 'DELIVERED' && order.status !== 'CANCELLED';

  // Block final validation (DELIVERED) if not paid
  const isBlockedByPayment = !order.isPaid && (nextStatus === 'DELIVERED');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[85vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <span className="text-sm sm:text-base">{order.orderNumber}</span>
            {order.customerCode && (
              <span className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 font-bold text-base sm:text-lg">
                #{order.customerCode}
              </span>
            )}
            <StatusBadge status={order.status} />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6">
          {/* Customer info */}
          <div className="space-y-2 sm:space-y-3">
            <h3 className="font-semibold text-sm sm:text-base">Client</h3>
            <div className="space-y-2">
              <p className="font-medium">{order.customerName || 'Client'}</p>
              {order.deliveryAddress && (
                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground" />
                  <span className="flex-1">{order.deliveryAddress}</span>
                  <button
                    onClick={copyAddress}
                    className="p-1 hover:bg-accent rounded"
                    title="Copier l'adresse"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              )}
              {order.customerPhone && (
                <a
                  href={`tel:${order.customerPhone}`}
                  className="flex items-center gap-2 text-sm text-primary hover:underline"
                >
                  <Phone className="w-4 h-4" />
                  <span>{formatPhone(order.customerPhone)}</span>
                </a>
              )}
            </div>
          </div>

          {/* Order info */}
          <div className="space-y-3">
            <h3 className="font-semibold">Commande</h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>{formatDate(order.createdAt)}</span>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="text-muted-foreground">Type:</span>
              <span className="font-medium">
                {order.deliveryType === 'DELIVERY' ? 'Livraison' : order.deliveryType === 'DINE_IN' ? 'Sur place' : 'À emporter'}
              </span>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="text-muted-foreground">Paiement:</span>
              <span className="font-medium">
                {order.paymentMethod === 'CASH' ? 'Espèces' :
                 order.paymentMethod === 'CARD' ? 'Carte' : 'En ligne'}
              </span>
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            <h3 className="font-semibold">Articles</h3>
            <div className="space-y-2">
              {order.items?.map((item, idx) => (
                <div key={idx} className="py-2 border-b border-border last:border-0">
                  <div className="flex justify-between text-sm">
                    <div>
                      <span className="font-medium">{item.quantity}x</span>{' '}
                      <span>{item.menuItem?.name || 'Article'}</span>
                    </div>
                    <span className="font-medium">{formatPrice(item.total)}</span>
                  </div>
                  {item.notes && (
                    <p className="text-xs text-orange-600 dark:text-orange-400 mt-1 ml-5">
                      → {item.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          {order.notes && (
            <div className="space-y-2">
              <h3 className="font-semibold">Notes</h3>
              <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
                {order.notes}
              </p>
            </div>
          )}

          {/* Totals */}
          <div className="space-y-2 pt-4 border-t border-border">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Sous-total</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {parseFloat(order.deliveryFee) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Frais de livraison</span>
                <span>{formatPrice(order.deliveryFee)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">{formatPrice(order.total)}</span>
            </div>
          </div>

          {/* Payment Status Toggle */}
          <div className="pt-4 border-t border-border">
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl">
              <div className="flex items-center gap-3">
                {order.isPaid ? (
                  <div className="p-2 bg-emerald-500/20 rounded-lg">
                    <CreditCard className="w-5 h-5 text-emerald-500" />
                  </div>
                ) : (
                  <div className="p-2 bg-red-500/20 rounded-lg">
                    <Banknote className="w-5 h-5 text-red-500" />
                  </div>
                )}
                <div>
                  <p className="font-semibold">Statut de paiement</p>
                  <p className={cn(
                    'text-sm font-medium',
                    order.isPaid ? 'text-emerald-500' : 'text-red-500'
                  )}>
                    {order.isPaid ? 'Commande payée' : 'En attente de paiement'}
                  </p>
                </div>
              </div>
              <Switch
                checked={order.isPaid || false}
                onCheckedChange={(checked) => onPaymentChange?.(order.id, checked)}
                className="data-[state=checked]:bg-emerald-500"
              />
            </div>
          </div>

          {/* Invoice Actions */}
          <div className="flex gap-2 pt-3 sm:pt-4 border-t border-border">
            <Button
              variant="outline"
              onClick={handlePrint}
              className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
            >
              <FileText className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Imprimer facture</span>
              <span className="sm:hidden ml-1">Imprimer</span>
            </Button>
            <Button
              variant="outline"
              onClick={handleDownload}
              className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
            >
              <Download className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Télécharger</span>
              <span className="sm:hidden ml-1">PDF</span>
            </Button>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-3 sm:pt-4">
            {order.customerPhone && (
              <a
                href={`tel:${order.customerPhone}`}
                className="flex-1 min-w-[100px]"
              >
                <Button variant="outline" className="w-full h-9 sm:h-10 text-xs sm:text-sm">
                  <PhoneCall className="w-4 h-4 mr-1 sm:mr-2" />
                  Appeler
                </Button>
              </a>
            )}
            {canCancel && (
              <Button
                variant="destructive"
                onClick={() => onCancel?.(order.id)}
                className="h-9 sm:h-10 text-xs sm:text-sm"
              >
                Annuler
              </Button>
            )}
            {canChange && (
              isBlockedByPayment ? (
                <div className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-lg text-xs sm:text-sm font-medium flex-1">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Paiement requis pour terminer</span>
                  <span className="sm:hidden">Paiement requis</span>
                </div>
              ) : (
                <Button
                  onClick={() => onStatusChange?.(order.id, nextStatus)}
                  className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
                >
                  Valider
                </Button>
              )
            )}
          </div>
        </div>

        {/* Hidden invoice for printing/downloading */}
        <div className="hidden">
          <OrderInvoice ref={invoiceRef} order={order} restaurant={settings} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OrderDetails;
