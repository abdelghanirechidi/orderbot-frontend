import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';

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
  const [orderType, setOrderType] = useState('delivery'); // delivery or pickup
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => {
    // Add meta tags to force in-app browser display
    const metaTags = [
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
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

  const createOrder = async () => {
    try {
      const orderData = {
        restaurantId,
        customerPhone: phone,
        items: cart.map(item => ({
          menuItemId: item.id,
          quantity: item.quantity,
          price: item.price,
          name: item.name
        })),
        orderType,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress : null,
        totalAmount: getTotalPrice(),
        paymentMethod: 'cash', // Default for now
      };

      const response = await axios.post(`${API_URL}/orders/create-from-webview`, orderData);

      // Success - show confirmation
      alert(`✅ Commande créée !\n\nCode: ${response.data.order.orderNumber}\n\nVous recevrez une confirmation sur WhatsApp.`);

      // Reset cart
      setCart([]);
      setShowCheckout(false);

    } catch (err) {
      alert('❌ Erreur: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du menu...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="text-center">
          <p className="text-red-500 text-lg">❌ Erreur</p>
          <p className="text-gray-600 mt-2">{error}</p>
        </div>
      </div>
    );
  }

  if (!menuData) return null;

  const { restaurant, categories } = menuData;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <h1 className="text-xl font-bold text-gray-900">{restaurant.name}</h1>
          {restaurant.address && (
            <p className="text-sm text-gray-500">{restaurant.address}</p>
          )}
        </div>
      </div>

      {/* Menu Categories */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {categories.map((category) => (
          <div key={category.id} className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">{category.name}</h2>
            {category.description && (
              <p className="text-gray-600 mb-4">{category.description}</p>
            )}

            <div className="space-y-4">
              {category.items.map((item) => (
                <div key={item.id} className="bg-white rounded-lg shadow-sm p-4 flex gap-4">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{item.name}</h3>
                    {item.description && (
                      <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-lg font-bold text-green-600">
                        {item.price.toFixed(2)}€
                      </span>
                      <button
                        onClick={() => addToCart(item)}
                        className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
                      >
                        Ajouter
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <button
          onClick={() => setShowCart(true)}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-green-500 hover:bg-green-600 text-white px-6 py-4 rounded-full shadow-lg flex items-center gap-3 z-50"
        >
          <span className="font-bold">🛒 Panier ({cart.length})</span>
          <span className="font-bold">{getTotalPrice().toFixed(2)}€</span>
        </button>
      )}

      {/* Cart Modal */}
      {showCart && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end md:items-center justify-center">
          <div className="bg-white w-full md:max-w-2xl md:rounded-t-2xl rounded-t-2xl max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Votre panier</h2>
              <button
                onClick={() => setShowCart(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3 border-b">
                  <div className="flex-1">
                    <h3 className="font-medium">{item.name}</h3>
                    <p className="text-sm text-gray-600">{item.price.toFixed(2)}€</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <div className="mt-6 space-y-2">
                <div className="flex justify-between text-gray-700">
                  <span>Sous-total</span>
                  <span>{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}€</span>
                </div>
                {orderType === 'delivery' && (
                  <div className="flex justify-between text-gray-700">
                    <span>Livraison</span>
                    <span>{(restaurant.deliveryFee || 0).toFixed(2)}€</span>
                  </div>
                )}
                <div className="flex justify-between text-xl font-bold pt-2 border-t">
                  <span>Total</span>
                  <span>{getTotalPrice().toFixed(2)}€</span>
                </div>
              </div>

              <button
                onClick={() => { setShowCart(false); setShowCheckout(true); }}
                className="w-full mt-6 bg-green-500 hover:bg-green-600 text-white py-4 rounded-lg font-bold"
              >
                Passer la commande
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end md:items-center justify-center">
          <div className="bg-white w-full md:max-w-2xl md:rounded-t-2xl rounded-t-2xl max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Finaliser la commande</h2>
              <button
                onClick={() => setShowCheckout(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Order Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type de commande
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setOrderType('delivery')}
                    className={`py-3 px-4 rounded-lg border-2 font-medium ${
                      orderType === 'delivery'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    🚚 Livraison
                  </button>
                  <button
                    onClick={() => setOrderType('pickup')}
                    className={`py-3 px-4 rounded-lg border-2 font-medium ${
                      orderType === 'pickup'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-300 text-gray-700'
                    }`}
                  >
                    🏪 À emporter
                  </button>
                </div>
              </div>

              {/* Delivery Address */}
              {orderType === 'delivery' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Adresse de livraison
                  </label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Numéro, rue, ville, code postal..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    rows={3}
                  />
                </div>
              )}

              {/* Summary */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium mb-2">Récapitulatif</h3>
                <div className="space-y-1 text-sm">
                  {cart.map(item => (
                    <div key={item.id} className="flex justify-between">
                      <span>{item.quantity}x {item.name}</span>
                      <span>{(item.price * item.quantity).toFixed(2)}€</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-bold text-base pt-2 border-t mt-2">
                    <span>Total</span>
                    <span>{getTotalPrice().toFixed(2)}€</span>
                  </div>
                </div>
              </div>

              <button
                onClick={createOrder}
                disabled={orderType === 'delivery' && !deliveryAddress}
                className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-4 rounded-lg font-bold"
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
