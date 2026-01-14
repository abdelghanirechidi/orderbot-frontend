import { forwardRef } from 'react';
import { formatPrice, formatDate } from '../../utils/formatters';

const OrderInvoice = forwardRef(({ order, restaurant }, ref) => {
  if (!order) return null;

  const invoiceDate = new Date(order.createdAt);
  const formattedDate = invoiceDate.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = invoiceDate.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div ref={ref} style={{
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      backgroundColor: '#ffffff',
      color: '#1a1a1a',
      padding: '40px',
      maxWidth: '800px',
      margin: '0 auto',
      fontSize: '14px',
      lineHeight: '1.5',
    }}>
      {/* Header with brand */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '40px',
        paddingBottom: '30px',
        borderBottom: '3px solid #f97316',
      }}>
        {/* Restaurant Info */}
        <div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: '800',
            color: '#f97316',
            margin: '0 0 8px 0',
            letterSpacing: '-0.5px',
          }}>
            {restaurant?.name || 'Restaurant'}
          </h1>
          {restaurant?.address && (
            <p style={{ margin: '4px 0', color: '#666' }}>{restaurant.address}</p>
          )}
          {restaurant?.phone && (
            <p style={{ margin: '4px 0', color: '#666' }}>Tel: {restaurant.phone}</p>
          )}
          {restaurant?.email && (
            <p style={{ margin: '4px 0', color: '#666' }}>{restaurant.email}</p>
          )}
        </div>

        {/* Invoice Title & Number */}
        <div style={{ textAlign: 'right' }}>
          <div style={{
            backgroundColor: '#f97316',
            color: '#fff',
            padding: '12px 24px',
            borderRadius: '8px',
            marginBottom: '12px',
          }}>
            <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '700' }}>FACTURE</h2>
          </div>
          <p style={{ margin: '4px 0', fontSize: '13px', color: '#666' }}>
            <strong>N°:</strong> {order.orderNumber}
          </p>
          <p style={{ margin: '4px 0', fontSize: '13px', color: '#666' }}>
            <strong>Date:</strong> {formattedDate}
          </p>
          <p style={{ margin: '4px 0', fontSize: '13px', color: '#666' }}>
            <strong>Heure:</strong> {formattedTime}
          </p>
        </div>
      </div>

      {/* Customer Code Banner */}
      {order.customerCode && (
        <div style={{
          backgroundColor: '#fff7ed',
          border: '2px dashed #f97316',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          marginBottom: '30px',
        }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#666', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Votre numero de retrait
          </p>
          <p style={{
            margin: 0,
            fontSize: '48px',
            fontWeight: '900',
            color: '#f97316',
            letterSpacing: '4px',
          }}>
            #{order.customerCode}
          </p>
          <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#888' }}>
            Presentez ce numero au retrait de votre commande
          </p>
        </div>
      )}

      {/* Two Column Layout for Client & Order Info */}
      <div style={{
        display: 'flex',
        gap: '40px',
        marginBottom: '30px',
      }}>
        {/* Client Info */}
        <div style={{
          flex: 1,
          backgroundColor: '#f8f9fa',
          padding: '20px',
          borderRadius: '8px',
          borderLeft: '4px solid #f97316',
        }}>
          <h3 style={{
            margin: '0 0 12px 0',
            fontSize: '12px',
            color: '#888',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}>
            Facture a
          </h3>
          <p style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '600', color: '#1a1a1a' }}>
            {order.customerName || 'Client'}
          </p>
          {order.customerPhone && (
            <p style={{ margin: '4px 0', color: '#666' }}>Tel: {order.customerPhone}</p>
          )}
          {order.deliveryAddress && (
            <p style={{ margin: '4px 0', color: '#666' }}>{order.deliveryAddress}</p>
          )}
        </div>

        {/* Order Details */}
        <div style={{
          flex: 1,
          backgroundColor: '#f8f9fa',
          padding: '20px',
          borderRadius: '8px',
        }}>
          <h3 style={{
            margin: '0 0 12px 0',
            fontSize: '12px',
            color: '#888',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}>
            Details de commande
          </h3>
          <table style={{ width: '100%', fontSize: '13px' }}>
            <tbody>
              <tr>
                <td style={{ padding: '4px 0', color: '#666' }}>Type:</td>
                <td style={{ padding: '4px 0', fontWeight: '500', textAlign: 'right' }}>
                  {order.deliveryType === 'DELIVERY' ? 'Livraison' : order.deliveryType === 'DINE_IN' ? 'Sur place' : 'A emporter'}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 0', color: '#666' }}>Paiement:</td>
                <td style={{ padding: '4px 0', fontWeight: '500', textAlign: 'right' }}>
                  {order.paymentMethod === 'CASH' ? 'Especes' : order.paymentMethod === 'CARD' ? 'Carte bancaire' : 'En ligne'}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 0', color: '#666' }}>Statut:</td>
                <td style={{
                  padding: '4px 0',
                  fontWeight: '600',
                  textAlign: 'right',
                  color: order.isPaid ? '#16a34a' : '#dc2626',
                }}>
                  {order.isPaid ? 'Paye' : 'A payer'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Items Table */}
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        marginBottom: '30px',
      }}>
        <thead>
          <tr style={{ backgroundColor: '#1a1a1a' }}>
            <th style={{
              padding: '14px 16px',
              textAlign: 'left',
              color: '#fff',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontWeight: '600',
            }}>
              Article
            </th>
            <th style={{
              padding: '14px 16px',
              textAlign: 'center',
              color: '#fff',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontWeight: '600',
              width: '80px',
            }}>
              Qte
            </th>
            <th style={{
              padding: '14px 16px',
              textAlign: 'right',
              color: '#fff',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontWeight: '600',
              width: '100px',
            }}>
              Prix unit.
            </th>
            <th style={{
              padding: '14px 16px',
              textAlign: 'right',
              color: '#fff',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontWeight: '600',
              width: '100px',
            }}>
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items?.map((item, idx) => (
            <tr key={idx} style={{
              backgroundColor: idx % 2 === 0 ? '#fff' : '#f8f9fa',
              borderBottom: '1px solid #e5e7eb',
            }}>
              <td style={{ padding: '14px 16px' }}>
                <p style={{ margin: 0, fontWeight: '500', color: '#1a1a1a' }}>
                  {item.menuItem?.name || 'Article'}
                </p>
                {item.notes && (
                  <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#888', fontStyle: 'italic' }}>
                    Note: {item.notes}
                  </p>
                )}
                {item.customization && (
                  <div style={{ marginTop: '4px', fontSize: '12px', color: '#888' }}>
                    {item.customization.ingredients?.length > 0 && (
                      <p style={{ margin: '2px 0' }}>Ingredients: {item.customization.ingredients.join(', ')}</p>
                    )}
                    {item.customization.sauces?.length > 0 && (
                      <p style={{ margin: '2px 0' }}>Sauces: {item.customization.sauces.join(', ')}</p>
                    )}
                  </div>
                )}
              </td>
              <td style={{ padding: '14px 16px', textAlign: 'center', color: '#1a1a1a' }}>
                {item.quantity}
              </td>
              <td style={{ padding: '14px 16px', textAlign: 'right', color: '#666' }}>
                {formatPrice(item.price || item.unitPrice)}
              </td>
              <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '600', color: '#1a1a1a' }}>
                {formatPrice(item.total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Notes */}
      {order.notes && (
        <div style={{
          backgroundColor: '#fef3c7',
          padding: '16px 20px',
          borderRadius: '8px',
          marginBottom: '30px',
          borderLeft: '4px solid #f59e0b',
        }}>
          <p style={{ margin: 0, fontSize: '12px', color: '#92400e', fontWeight: '600', textTransform: 'uppercase', marginBottom: '8px' }}>
            Notes speciales
          </p>
          <p style={{ margin: 0, color: '#78350f' }}>{order.notes}</p>
        </div>
      )}

      {/* Totals with TVA */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ width: '300px' }}>
          {/* Subtotal HT */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 0',
            borderBottom: '1px solid #e5e7eb',
          }}>
            <span style={{ color: '#666' }}>Sous-total HT</span>
            <span style={{ fontWeight: '500' }}>{formatPrice((order.subtotal || 0) / 1.10)}</span>
          </div>
          {/* TVA 10% */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 0',
            borderBottom: '1px solid #e5e7eb',
          }}>
            <span style={{ color: '#666' }}>TVA (10%)</span>
            <span style={{ fontWeight: '500' }}>{formatPrice((order.subtotal || 0) - (order.subtotal || 0) / 1.10)}</span>
          </div>
          {/* Subtotal TTC */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 0',
            borderBottom: '1px solid #e5e7eb',
          }}>
            <span style={{ color: '#666' }}>Sous-total TTC</span>
            <span style={{ fontWeight: '500' }}>{formatPrice(order.subtotal)}</span>
          </div>
          {parseFloat(order.deliveryFee) > 0 && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 0',
              borderBottom: '1px solid #e5e7eb',
            }}>
              <span style={{ color: '#666' }}>Frais de livraison</span>
              <span style={{ fontWeight: '500' }}>{formatPrice(order.deliveryFee)}</span>
            </div>
          )}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '16px 0',
            marginTop: '8px',
            backgroundColor: '#f97316',
            margin: '12px -16px 0 -16px',
            padding: '16px',
            borderRadius: '8px',
          }}>
            <span style={{ fontSize: '18px', fontWeight: '700', color: '#fff' }}>TOTAL TTC</span>
            <span style={{ fontSize: '24px', fontWeight: '800', color: '#fff' }}>
              {formatPrice(order.total)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        marginTop: '50px',
        paddingTop: '30px',
        borderTop: '2px solid #e5e7eb',
        textAlign: 'center',
      }}>
        <p style={{
          margin: '0 0 8px 0',
          fontSize: '16px',
          fontWeight: '600',
          color: '#1a1a1a',
        }}>
          Merci pour votre commande !
        </p>
        <p style={{ margin: '0', fontSize: '13px', color: '#888' }}>
          A bientot chez {restaurant?.name || 'nous'}
        </p>
        {order.status === 'DELIVERED' && (
          <p style={{
            margin: '16px 0 0 0',
            fontSize: '12px',
            color: '#16a34a',
            fontWeight: '500',
          }}>
            Commande livree le {formatDate(order.updatedAt)}
          </p>
        )}
        <div style={{
          marginTop: '20px',
          padding: '12px',
          backgroundColor: '#f8f9fa',
          borderRadius: '6px',
          fontSize: '11px',
          color: '#888',
        }}>
          <p style={{ margin: 0 }}>
            Document genere automatiquement - {new Date().toLocaleDateString('fr-FR')} a {new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    </div>
  );
});

OrderInvoice.displayName = 'OrderInvoice';

export default OrderInvoice;
