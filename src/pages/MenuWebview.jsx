import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import './MenuWebview.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace('/api', '');

export default function MenuWebview() {
  const { restaurantId } = useParams();
  const [searchParams] = useSearchParams();
  const phone = searchParams.get('phone');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [menuData, setMenuData] = useState(null);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [orderType, setOrderType] = useState('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');

  useEffect(() => {
    const metaTags = [
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
    ];

    metaTags.forEach(({ name, content }) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.content = content;
    });

    loadMenu();
  }, [restaurantId]);

  const loadMenu = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/menu/${restaurantId}/data`);
      setMenuData(response.data);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const addToCart = (item) => {
    const existingItem = cart.find(c => c.id === item.id);
    if (existingItem) {
      setCart(cart.map(c =>
        c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
      ));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity === 0) {
      setCart(cart.filter(c => c.id !== itemId));
    } else {
      setCart(cart.map(c =>
        c.id === itemId ? { ...c, quantity: newQuantity } : c
      ));
    }
  };

  const getTotalPrice = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryFee = orderType === 'delivery' ? (menuData?.restaurant?.deliveryFee || 0) : 0;
    return subtotal + deliveryFee;
  };

  const getSubtotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const createOrder = async () => {
    try {
      const orderData = {
        restaurantId,
        customerPhone: phone,
        customerName: customerName || 'Client Web',
        items: cart.map(item => ({
          menuItemId: item.id,
          quantity: item.quantity,
          price: item.price,
          name: item.name
        })),
        orderType,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress : null,
        totalAmount: getTotalPrice(),
        paymentMethod: 'cash',
      };

      const response = await axios.post(`${API_URL}/orders/create-from-webview`, orderData);

      setOrderNumber(response.data.order.orderNumber);
      setOrderSuccess(true);
      setShowCheckout(false);
      setCart([]);

    } catch (err) {
      alert('❌ Erreur: ' + (err.response?.data?.message || err.message));
    }
  };

  if (loading) {
    return (
      <div className="webview-loader">
        <div className="loader-spinner"></div>
        <p>Chargement du menu...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="webview-error">
        <div className="error-icon">😞</div>
        <h2>Oups !</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!menuData) return null;

  const { restaurant, categories } = menuData;

  if (orderSuccess) {
    return (
      <div className="order-success-screen">
        <div className="success-animation">
          <div className="success-checkmark">✓</div>
        </div>
        <h1>Commande confirmée !</h1>
        <div className="order-number">
          <span className="label">Numéro de commande</span>
          <span className="number">#{orderNumber}</span>
        </div>
        <p className="success-message">
          Nous préparons votre commande avec soin.<br />
          Vous recevrez une confirmation sur WhatsApp.
        </p>
        <div className="success-details">
          <div className="detail-item">
            <span className="icon">📦</span>
            <span>{cart.reduce((sum, item) => sum + item.quantity, 0)} articles</span>
          </div>
          <div className="detail-item">
            <span className="icon">💰</span>
            <span>{getTotalPrice().toFixed(2)}€</span>
          </div>
          <div className="detail-item">
            <span className="icon">{orderType === 'delivery' ? '🚚' : '🏪'}</span>
            <span>{orderType === 'delivery' ? 'Livraison' : 'À emporter'}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="menu-webview">
      {/* Header */}
      <header className="webview-header">
        <div className="header-content">
          {restaurant.logoUrl && (
            <img src={restaurant.logoUrl} alt={restaurant.name} className="restaurant-logo" />
          )}
          <div className="restaurant-info">
            <h1 className="restaurant-name">{restaurant.name}</h1>
            {restaurant.address && (
              <p className="restaurant-address">{restaurant.address}</p>
            )}
          </div>
        </div>
      </header>

      {/* Menu Content */}
      <div className="menu-content">
        {categories.map((category) => (
          <section key={category.id} className="category-section">
            <div className="category-header">
              <h2 className="category-name">{category.name}</h2>
              {category.description && (
                <p className="category-description">{category.description}</p>
              )}
            </div>

            <div className="products-grid">
              {category.items.map((item) => {
                const cartItem = cart.find(c => c.id === item.id);
                const inCart = !!cartItem;

                return (
                  <div key={item.id} className="product-card">
                    {item.imageUrl && (
                      <div className="product-image-wrapper">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="product-image"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="product-details">
                      <h3 className="product-name">{item.name}</h3>
                      {item.description && (
                        <p className="product-description">{item.description}</p>
                      )}
                      <div className="product-footer">
                        <span className="product-price">{item.price.toFixed(2)}€</span>
                        {!inCart ? (
                          <button
                            onClick={() => addToCart(item)}
                            className="add-button"
                          >
                            <span className="add-icon">+</span>
                            Ajouter
                          </button>
                        ) : (
                          <div className="quantity-controls">
                            <button
                              onClick={() => updateQuantity(item.id, cartItem.quantity - 1)}
                              className="quantity-btn"
                            >
                              −
                            </button>
                            <span className="quantity-value">{cartItem.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, cartItem.quantity + 1)}
                              className="quantity-btn"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Floating Cart Button */}
      {cart.length > 0 && !showCart && !showCheckout && (
        <button onClick={() => setShowCart(true)} className="floating-cart-button">
          <div className="cart-button-content">
            <div className="cart-icon-wrapper">
              <span className="cart-icon">🛒</span>
              <span className="cart-badge">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
            </div>
            <span className="cart-label">Voir le panier</span>
            <span className="cart-total">{getTotalPrice().toFixed(2)}€</span>
          </div>
        </button>
      )}

      {/* Cart Modal */}
      {showCart && (
        <div className="modal-overlay" onClick={() => setShowCart(false)}>
          <div className="modal-content cart-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Votre panier</h2>
              <button onClick={() => setShowCart(false)} className="close-button">✕</button>
            </div>

            <div className="modal-body">
              <div className="cart-items">
                {cart.map((item) => (
                  <div key={item.id} className="cart-item">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt={item.name} className="cart-item-image" />
                    )}
                    <div className="cart-item-details">
                      <h4 className="cart-item-name">{item.name}</h4>
                      <p className="cart-item-price">{item.price.toFixed(2)}€ × {item.quantity}</p>
                    </div>
                    <div className="cart-item-controls">
                      <div className="quantity-controls-inline">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="quantity-btn-small"
                        >
                          −
                        </button>
                        <span className="quantity-value-small">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="quantity-btn-small"
                        >
                          +
                        </button>
                      </div>
                      <p className="cart-item-subtotal">{(item.price * item.quantity).toFixed(2)}€</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="cart-summary">
                <div className="summary-row">
                  <span>Sous-total</span>
                  <span>{getSubtotal().toFixed(2)}€</span>
                </div>
                {orderType === 'delivery' && (
                  <div className="summary-row">
                    <span>Livraison</span>
                    <span>{(menuData?.restaurant?.deliveryFee || 0).toFixed(2)}€</span>
                  </div>
                )}
                <div className="summary-row total-row">
                  <span>Total</span>
                  <span className="total-amount">{getTotalPrice().toFixed(2)}€</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                onClick={() => { setShowCart(false); setShowCheckout(true); }}
                className="checkout-button"
              >
                Passer la commande
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="modal-overlay" onClick={() => setShowCheckout(false)}>
          <div className="modal-content checkout-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Finaliser la commande</h2>
              <button onClick={() => setShowCheckout(false)} className="close-button">✕</button>
            </div>

            <div className="modal-body">
              <div className="checkout-section">
                <label className="checkout-label">Votre nom</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Jean Dupont"
                  className="checkout-input"
                />
              </div>

              <div className="checkout-section">
                <label className="checkout-label">Type de commande</label>
                <div className="order-type-buttons">
                  <button
                    onClick={() => setOrderType('delivery')}
                    className={`order-type-button ${orderType === 'delivery' ? 'active' : ''}`}
                  >
                    <span className="order-type-icon">🚚</span>
                    <span className="order-type-text">Livraison</span>
                  </button>
                  <button
                    onClick={() => setOrderType('pickup')}
                    className={`order-type-button ${orderType === 'pickup' ? 'active' : ''}`}
                  >
                    <span className="order-type-icon">🏪</span>
                    <span className="order-type-text">À emporter</span>
                  </button>
                </div>
              </div>

              {orderType === 'delivery' && (
                <div className="checkout-section">
                  <label className="checkout-label">Adresse de livraison</label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Numéro, rue, code postal, ville..."
                    className="checkout-textarea"
                    rows={3}
                  />
                </div>
              )}

              <div className="checkout-summary-box">
                <h3 className="summary-box-title">Récapitulatif</h3>
                <div className="summary-items">
                  {cart.map(item => (
                    <div key={item.id} className="summary-item">
                      <span>{item.quantity}× {item.name}</span>
                      <span>{(item.price * item.quantity).toFixed(2)}€</span>
                    </div>
                  ))}
                </div>
                <div className="summary-total">
                  <span>Total</span>
                  <span className="summary-total-amount">{getTotalPrice().toFixed(2)}€</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                onClick={createOrder}
                disabled={orderType === 'delivery' && !deliveryAddress}
                className="confirm-button"
              >
                Confirmer la commande
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
