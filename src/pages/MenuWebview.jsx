import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { getImageUrl } from '../utils/imageUrl';
import './MenuWebview.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace('/api', '');

export default function MenuWebview() {
  const params = useParams();
  const [searchParams] = useSearchParams();

  // Parse phone and restaurantId from multiple possible URL formats
  let phone = searchParams.get('phone');
  let restaurantId = null;
  let combinedParam = null;

  if (params.combinedParam) {
    combinedParam = params.combinedParam;
  } else if (params.suffix) {
    const suffix = params.suffix;
    combinedParam = suffix.startsWith('webview') ? suffix.substring(7) : suffix;
  } else if (params.restaurantId) {
    combinedParam = params.restaurantId;
  }

  if (combinedParam && combinedParam.includes('_')) {
    const separatorIndex = combinedParam.indexOf('_');
    phone = phone || combinedParam.substring(0, separatorIndex);
    restaurantId = combinedParam.substring(separatorIndex + 1);
  } else if (combinedParam) {
    restaurantId = combinedParam;
  }

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [menuData, setMenuData] = useState(null);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderData, setOrderData] = useState(null);

  // Form state
  const [orderType, setOrderType] = useState('PICKUP');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [notes, setNotes] = useState('');

  // Search & Navigation
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const categoryRefs = useRef({});
  const categoryNavRef = useRef(null);
  const activeCategoryChipRef = useRef(null);
  const scrollContainerRef = useRef(null);

  // Composition modal
  const [composeItem, setComposeItem] = useState(null);
  const [selectedIngredients, setSelectedIngredients] = useState([]);
  const [selectedSauces, setSelectedSauces] = useState([]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Setup & Cleanup ──────────────────────────────────────────────
  useEffect(() => {
    const metaTags = [
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'theme-color', content: '#0a0a0a' },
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

    document.documentElement.classList.add('menu-webview-active');
    document.body.classList.add('menu-webview-active');

    loadMenu();

    return () => {
      document.documentElement.classList.remove('menu-webview-active');
      document.body.classList.remove('menu-webview-active');
    };
  }, [restaurantId]);

  // ── Intersection Observer for auto-highlighting active category ───
  useEffect(() => {
    if (!menuData?.categories?.length) return;

    // .menu-webview is ALWAYS the scroll container (all screen sizes)
    const observerRoot = scrollContainerRef.current;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveCategory(entry.target.dataset.categoryId);
        }
      });
    }, {
      root: observerRoot,
      rootMargin: '-30% 0px -60% 0px',
      threshold: 0,
    });

    Object.values(categoryRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [menuData]);

  // ── Auto-scroll category nav to keep active chip visible ──────────
  useEffect(() => {
    if (!activeCategory || !categoryNavRef.current) return;
    const chip = categoryNavRef.current.querySelector(`[data-cat-id="${activeCategory}"]`);
    if (chip) {
      chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeCategory]);

  // ── Data Loading ──────────────────────────────────────────────────
  const loadMenu = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BASE_URL}/menu/${restaurantId}/data`);
      setMenuData(response.data);
      if (response.data.categories?.length > 0) {
        setActiveCategory(response.data.categories[0].id);
      }

      const restaurant = response.data.restaurant;
      if (restaurant.enablePickup !== false) {
        setOrderType('PICKUP');
      } else if (restaurant.enableDelivery !== false) {
        setOrderType('DELIVERY');
      } else if (restaurant.enableDineIn === true) {
        setOrderType('DINE_IN');
      }

      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      setLoading(false);
    }
  };

  // ── Cart Functions ────────────────────────────────────────────────
  const addToCart = useCallback((item, customization = null) => {
    setCart(prev => {
      const existingIndex = prev.findIndex(c => {
        if (customization) {
          return c.id === item.id && JSON.stringify(c.customization) === JSON.stringify(customization);
        }
        return c.id === item.id && !c.customization;
      });

      if (existingIndex >= 0) {
        const newCart = [...prev];
        newCart[existingIndex] = { ...newCart[existingIndex], quantity: newCart[existingIndex].quantity + 1 };
        return newCart;
      }

      const cartKey = customization
        ? `${item.id}-${JSON.stringify(customization)}`
        : item.id;

      return [...prev, { ...item, quantity: 1, customization, cartKey }];
    });
  }, []);

  const updateQuantity = useCallback((cartKey, newQuantity) => {
    if (newQuantity === 0) {
      setCart(prev => prev.filter(c => c.cartKey !== cartKey));
    } else {
      setCart(prev => prev.map(c =>
        c.cartKey === cartKey ? { ...c, quantity: newQuantity } : c
      ));
    }
  }, []);

  const getSubtotal = () => cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const getDeliveryFee = () => orderType === 'DELIVERY' ? (menuData?.restaurant?.deliveryFee || 0) : 0;
  const getTotalPrice = () => getSubtotal() + getDeliveryFee();
  const getTotalItems = () => cart.reduce((sum, item) => sum + item.quantity, 0);

  // ── Item Composition ──────────────────────────────────────────────
  const handleItemClick = (item) => {
    if (item.isComposable && (item.ingredients?.length > 0 || item.sauces?.length > 0)) {
      setComposeItem(item);
      setSelectedIngredients([]);
      setSelectedSauces([]);
    } else {
      addToCart(item);
    }
  };

  const addComposedToCart = () => {
    if (!composeItem) return;
    addToCart(composeItem, { ingredients: selectedIngredients, sauces: selectedSauces });
    setComposeItem(null);
    setSelectedIngredients([]);
    setSelectedSauces([]);
  };

  const toggleIngredient = (ing) => {
    setSelectedIngredients(prev =>
      prev.includes(ing) ? prev.filter(i => i !== ing) : [...prev, ing]
    );
  };

  const toggleSauce = (sauce) => {
    setSelectedSauces(prev =>
      prev.includes(sauce) ? prev.filter(s => s !== sauce) : [...prev, sauce]
    );
  };

  // ── Category Nav Click ────────────────────────────────────────────
  const scrollToCategory = (categoryId) => {
    setActiveCategory(categoryId);
    const element = categoryRefs.current[categoryId];
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // ── Search Filtering ──────────────────────────────────────────────
  const getFilteredCategories = () => {
    if (!menuData?.categories) return [];
    if (!searchQuery.trim()) return menuData.categories;

    const query = searchQuery.toLowerCase();
    return menuData.categories
      .map(cat => ({
        ...cat,
        items: cat.items.filter(item =>
          item.name.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query)
        )
      }))
      .filter(cat => cat.items.length > 0);
  };

  // ── Create Order ──────────────────────────────────────────────────
  const createOrder = async () => {
    if (isSubmitting) return;
    if (cart.length === 0) { alert('Votre panier est vide'); return; }
    if (!customerName.trim()) { alert('Veuillez entrer votre prénom'); return; }
    if (orderType === 'DELIVERY' && !deliveryAddress.trim()) {
      alert('Veuillez entrer votre adresse de livraison');
      return;
    }

    setIsSubmitting(true);

    try {
      const orderPayload = {
        phone,
        cart: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          customization: item.customization || null
        })),
        customerName: customerName || 'Client Web',
        deliveryType: orderType,
        deliveryAddress: orderType === 'DELIVERY' ? deliveryAddress : '',
        paymentMethod,
        notes
      };

      const response = await axios.post(`${BASE_URL}/menu/${restaurantId}/order`, orderPayload);

      if (response.data.success) {
        setOrderData(response.data);
        setOrderSuccess(true);
        setShowCheckout(false);
      } else {
        alert('Erreur: ' + (response.data.error || 'Erreur inconnue'));
        setIsSubmitting(false);
      }
    } catch (err) {
      alert('Erreur: ' + (err.response?.data?.error || err.message));
      setIsSubmitting(false);
    }
  };

  // ── Download Receipt ──────────────────────────────────────────────
  const downloadReceipt = () => {
    if (!orderData) return;
    const { order, cart: orderCart, restaurant } = orderData;

    let receipt = `
╔═══════════════════════════════════════╗
║         CONFIRMATION DE COMMANDE        ║
╚═══════════════════════════════════════╝

Restaurant: ${restaurant.name}
${restaurant.address ? `Adresse: ${restaurant.address}` : ''}

────────────────────────────────────────

VOTRE CODE CLIENT:
    ╔═══════════════╗
    ║     ${order.customerCode}     ║
    ╚═══════════════╝

Présentez ce code au retrait!

────────────────────────────────────────

Commande: ${order.orderNumber}
Date: ${new Date(order.createdAt).toLocaleString('fr-FR')}

ARTICLES:
`;

    orderCart.forEach(item => {
      receipt += `\n  ${item.quantity}x ${item.name}`;
      receipt += `\n     ${(item.total).toFixed(2)}€`;
      if (item.customization) {
        if (item.customization.ingredients?.length > 0)
          receipt += `\n     Ingrédients: ${item.customization.ingredients.join(', ')}`;
        if (item.customization.sauces?.length > 0)
          receipt += `\n     Sauces: ${item.customization.sauces.join(', ')}`;
      }
    });

    receipt += `

────────────────────────────────────────

Sous-total: ${order.subtotal.toFixed(2)}€`;

    if (order.deliveryFee > 0) receipt += `\nLivraison: ${order.deliveryFee.toFixed(2)}€`;

    receipt += `
TOTAL: ${order.total.toFixed(2)}€

Paiement: ${paymentMethod === 'CASH' ? 'Espèces' : 'Carte bancaire'}
Type: ${orderType === 'DELIVERY' ? 'Livraison' : orderType === 'DINE_IN' ? 'Sur place' : 'À emporter'}

Temps estimé: ~${order.estimatedTime} minutes

────────────────────────────────────────

Merci pour votre commande!
`;

    const blob = new Blob([receipt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `commande-${order.orderNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // ── Loading State ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="webview-loader">
        <div className="loader-spinner"></div>
        <p>Chargement du menu...</p>
      </div>
    );
  }

  // ── Error State ───────────────────────────────────────────────────
  if (error) {
    return (
      <div className="webview-error">
        <div className="error-icon">!</div>
        <h2>Oups !</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!menuData) return null;

  const { restaurant, categories } = menuData;
  const filteredCategories = getFilteredCategories();

  // ── Success Screen ────────────────────────────────────────────────
  if (orderSuccess && orderData) {
    const { order } = orderData;
    return (
      <div className="order-success-screen">
        <div className="success-animation">
          <div className="success-checkmark">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        </div>
        <h1>Commande confirmée !</h1>

        <div className="customer-code-box">
          <span className="customer-code-label">Votre code</span>
          <span className="customer-code-value">{order.customerCode}</span>
          <span className="customer-code-hint">Présentez ce code au retrait</span>
        </div>

        <div className="order-number-box">
          <span className="order-number-label">N° de commande</span>
          <span className="order-number-value">{order.orderNumber}</span>
        </div>

        <p className="success-message">
          Nous préparons votre commande avec soin.<br />
          Vous recevrez une confirmation sur WhatsApp.
        </p>

        <div className="success-details">
          <div className="detail-chip">
            <span className="detail-chip-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </span>
            <span>{order.total.toFixed(2)}€</span>
          </div>
          <div className="detail-chip">
            <span className="detail-chip-icon">
              {orderType === 'DELIVERY' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
              ) : orderType === 'DINE_IN' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              )}
            </span>
            <span>{orderType === 'DELIVERY' ? 'Livraison' : orderType === 'DINE_IN' ? 'Sur place' : 'À emporter'}</span>
          </div>
          <div className="detail-chip">
            <span className="detail-chip-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </span>
            <span>~{order.estimatedTime} min</span>
          </div>
        </div>

        <button onClick={downloadReceipt} className="download-receipt-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Télécharger le reçu
        </button>
      </div>
    );
  }

  // ── Main Menu View ────────────────────────────────────────────────
  return (
    <div className="menu-webview" ref={scrollContainerRef}>
      {/* Header */}
      <header className="webview-header">
        <div className="header-content">
          {restaurant.logoUrl ? (
            <img src={getImageUrl(restaurant.logoUrl)} alt={restaurant.name} className="restaurant-logo" />
          ) : (
            <div className="restaurant-logo-placeholder">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>
            </div>
          )}
          <div className="restaurant-info">
            <h1 className="restaurant-name">{restaurant.name}</h1>
            {restaurant.address && (
              <p className="restaurant-address">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {restaurant.address}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Search Bar — scrolls away as you browse */}
      <div className="search-container">
        <div className="search-bar">
          <svg className="search-icon-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un produit..."
            className="search-input"
          />
          {searchQuery && (
            <button className="search-clear" onClick={() => setSearchQuery('')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          )}
        </div>
      </div>

      {/* Categories Navigation — sticks below header */}
      <nav className="categories-nav" ref={categoryNavRef}>
        <div className="categories-list">
          {categories.map((category) => (
            <button
              key={category.id}
              data-cat-id={category.id}
              onClick={() => scrollToCategory(category.id)}
              className={`category-chip ${activeCategory === category.id ? 'active' : ''}`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </nav>

      {/* Menu Layout */}
      <div className="menu-layout">
        {/* Menu Content */}
        <div className="menu-content">
          {filteredCategories.length === 0 ? (
            <div className="no-results">
              <div className="no-results-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </div>
              <p className="no-results-text">Aucun produit trouvé</p>
              <p className="no-results-hint">Essayez un autre terme de recherche</p>
            </div>
          ) : (
            filteredCategories.map((category) => (
              <section
                key={category.id}
                className="category-section"
                data-category-id={category.id}
                ref={el => categoryRefs.current[category.id] = el}
              >
                <div className="category-header">
                  <div className="category-header-text">
                    <h2 className="category-name">{category.name}</h2>
                    {category.description && (
                      <p className="category-description">{category.description}</p>
                    )}
                  </div>
                  <span className="category-count">{category.items.length}</span>
                </div>

                <div className="products-grid">
                  {category.items.map((item) => {
                    const cartItem = cart.find(c => c.id === item.id && !c.customization);
                    const inCart = !!cartItem;

                    return (
                      <div
                        key={item.id}
                        className={`product-card ${inCart ? 'in-cart' : ''}`}
                        onClick={() => handleItemClick(item)}
                      >
                        <div className="product-image-wrapper">
                          {item.imageUrl ? (
                            <img
                              src={getImageUrl(item.imageUrl)}
                              alt={item.name}
                              className="product-image"
                              loading="lazy"
                            />
                          ) : (
                            <div className="product-no-image">
                              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                            </div>
                          )}
                          {item.isComposable && (
                            <span className="product-composable-badge">Personnalisable</span>
                          )}
                          {inCart && (
                            <span className="product-cart-indicator">{cartItem.quantity}</span>
                          )}
                        </div>
                        <div className="product-details">
                          <h3 className="product-name">{item.name}</h3>
                          {item.description && (
                            <p className="product-description">{item.description}</p>
                          )}
                          <div className="product-footer">
                            <span className="product-price">{item.price.toFixed(2)}€</span>
                            {!item.isComposable && (
                              inCart ? (
                                <div className="quantity-controls" onClick={e => e.stopPropagation()}>
                                  <button
                                    onClick={() => updateQuantity(cartItem.cartKey, cartItem.quantity - 1)}
                                    className="quantity-btn"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                                  </button>
                                  <span className="quantity-value">{cartItem.quantity}</span>
                                  <button
                                    onClick={() => updateQuantity(cartItem.cartKey, cartItem.quantity + 1)}
                                    className="quantity-btn"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={(e) => { e.stopPropagation(); addToCart(item); }}
                                  className="add-button"
                                >
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
          {/* Discover nearby link */}
          <div className="discover-nearby">
            <a href="/nearby" className="discover-nearby-link">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              D&eacute;couvrir d'autres restaurants
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 18l6-6-6-6"/></svg>
            </a>
          </div>
        </div>

        {/* Desktop Cart Sidebar */}
        <aside className="cart-sidebar">
          <div className="sidebar-header">
            <h2>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              Votre panier
            </h2>
            {cart.length > 0 && (
              <span className="sidebar-badge">{getTotalItems()}</span>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="sidebar-empty">
              <div className="sidebar-empty-icon">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              </div>
              <p>Votre panier est vide</p>
              <p className="sidebar-empty-hint">
                Ajoutez des articles depuis le menu
              </p>
            </div>
          ) : (
            <>
              <div className="sidebar-items-scroll">
                {cart.map((item) => (
                  <div key={item.cartKey} className="sidebar-item">
                    <div className="sidebar-item-info">
                      <span className="sidebar-item-name">{item.name}</span>
                      {item.customization && (
                        <span className="sidebar-item-custom">
                          {item.customization.ingredients?.length > 0 && item.customization.ingredients.join(', ')}
                          {item.customization.ingredients?.length > 0 && item.customization.sauces?.length > 0 && ' · '}
                          {item.customization.sauces?.length > 0 && item.customization.sauces.join(', ')}
                        </span>
                      )}
                    </div>
                    <div className="sidebar-item-controls">
                      <div className="quantity-controls-inline" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                          className="quantity-btn-small"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        </button>
                        <span className="quantity-value-small">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                          className="quantity-btn-small"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        </button>
                      </div>
                      <span className="sidebar-item-price">{(item.price * item.quantity).toFixed(2)}€</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="sidebar-footer">
                <div className="sidebar-summary">
                  <div className="summary-row">
                    <span>Sous-total</span>
                    <span>{getSubtotal().toFixed(2)}€</span>
                  </div>
                  {orderType === 'DELIVERY' && (
                    <div className="summary-row">
                      <span>Livraison</span>
                      <span>{getDeliveryFee().toFixed(2)}€</span>
                    </div>
                  )}
                  <div className="summary-row total-row">
                    <span>Total</span>
                    <span className="total-amount">{getTotalPrice().toFixed(2)}€</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowCheckout(true)}
                  className="sidebar-checkout-btn"
                >
                  Commander — {getTotalPrice().toFixed(2)}€
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Floating Cart Button (mobile) */}
      {cart.length > 0 && !showCart && !showCheckout && (
        <button onClick={() => setShowCart(true)} className="floating-cart-button">
          <div className="cart-button-content">
            <div className="cart-icon-wrapper">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              <span className="cart-badge">{getTotalItems()}</span>
            </div>
            <span className="cart-label">Voir le panier</span>
            <span className="cart-total">{getTotalPrice().toFixed(2)}€</span>
          </div>
        </button>
      )}

      {/* Composition Modal */}
      {composeItem && (
        <div className="modal-overlay compose-modal" onClick={() => setComposeItem(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Personnaliser</h2>
              <button onClick={() => setComposeItem(null)} className="close-button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="modal-body">
              <div className="compose-item-header">
                {composeItem.imageUrl && (
                  <img src={getImageUrl(composeItem.imageUrl)} alt={composeItem.name} className="compose-item-image" />
                )}
                <div className="compose-item-info">
                  <h3 className="compose-item-name">{composeItem.name}</h3>
                  <span className="compose-item-price">{composeItem.price.toFixed(2)}€</span>
                </div>
              </div>

              {composeItem.ingredients?.length > 0 && (
                <div className="compose-section">
                  <h4 className="compose-section-title">Ingrédients</h4>
                  <div className="compose-options">
                    {composeItem.ingredients.map((ing, idx) => (
                      <button
                        key={idx}
                        onClick={() => toggleIngredient(ing)}
                        className={`compose-option ${selectedIngredients.includes(ing) ? 'selected' : ''}`}
                      >
                        {selectedIngredients.includes(ing) && (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                        )}
                        {ing}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {composeItem.sauces?.length > 0 && (
                <div className="compose-section">
                  <h4 className="compose-section-title">Sauces</h4>
                  <div className="compose-options">
                    {composeItem.sauces.map((sauce, idx) => (
                      <button
                        key={idx}
                        onClick={() => toggleSauce(sauce)}
                        className={`compose-option ${selectedSauces.includes(sauce) ? 'selected' : ''}`}
                      >
                        {selectedSauces.includes(sauce) && (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                        )}
                        {sauce}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button onClick={addComposedToCart} className="add-to-cart-button">
                Ajouter au panier — {composeItem.price.toFixed(2)}€
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart Modal (mobile) */}
      {showCart && (
        <div className="modal-overlay" onClick={() => setShowCart(false)}>
          <div className="modal-content cart-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Votre panier</h2>
              <button onClick={() => setShowCart(false)} className="close-button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="modal-body">
              {cart.length === 0 ? (
                <div className="empty-cart">
                  <div className="empty-cart-icon">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                  </div>
                  <p className="empty-cart-text">Votre panier est vide</p>
                </div>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((item) => (
                      <div key={item.cartKey} className="cart-item">
                        {item.imageUrl && (
                          <img src={getImageUrl(item.imageUrl)} alt={item.name} className="cart-item-image" />
                        )}
                        <div className="cart-item-details">
                          <h4 className="cart-item-name">{item.name}</h4>
                          {item.customization && (
                            <p className="cart-item-customization">
                              {item.customization.ingredients?.length > 0 && (
                                <>{item.customization.ingredients.join(', ')}</>
                              )}
                              {item.customization.ingredients?.length > 0 && item.customization.sauces?.length > 0 && ' · '}
                              {item.customization.sauces?.length > 0 && (
                                <>{item.customization.sauces.join(', ')}</>
                              )}
                            </p>
                          )}
                          <p className="cart-item-price">{item.price.toFixed(2)}€ × {item.quantity}</p>
                        </div>
                        <div className="cart-item-controls">
                          <div className="quantity-controls-inline">
                            <button
                              onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                              className="quantity-btn-small"
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            </button>
                            <span className="quantity-value-small">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                              className="quantity-btn-small"
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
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
                    {orderType === 'DELIVERY' && (
                      <div className="summary-row">
                        <span>Livraison</span>
                        <span>{getDeliveryFee().toFixed(2)}€</span>
                      </div>
                    )}
                    <div className="summary-row total-row">
                      <span>Total</span>
                      <span className="total-amount">{getTotalPrice().toFixed(2)}€</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="modal-footer">
                <button
                  onClick={() => { setShowCart(false); setShowCheckout(true); }}
                  className="checkout-button"
                >
                  Commander — {getTotalPrice().toFixed(2)}€
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="modal-overlay" onClick={() => setShowCheckout(false)}>
          <div className="modal-content checkout-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Finaliser</h2>
              <button onClick={() => setShowCheckout(false)} className="close-button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="modal-body">
              <div className="checkout-section">
                <label className="checkout-label">Votre prénom <span className="required-star">*</span></label>
                <input
                  type="text"
                  value={customerName}
                  required
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Jean"
                  className="checkout-input"
                />
              </div>

              <div className="checkout-section">
                <label className="checkout-label">Type de commande</label>
                <div className="order-type-buttons">
                  {menuData.restaurant.enablePickup !== false && (
                    <button
                      onClick={() => setOrderType('PICKUP')}
                      className={`order-type-button ${orderType === 'PICKUP' ? 'active' : ''}`}
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                      <span className="order-type-text">À emporter</span>
                    </button>
                  )}
                  {menuData.restaurant.enableDelivery !== false && (
                    <button
                      onClick={() => setOrderType('DELIVERY')}
                      className={`order-type-button ${orderType === 'DELIVERY' ? 'active' : ''}`}
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                      <span className="order-type-text">Livraison</span>
                    </button>
                  )}
                  {menuData.restaurant.enableDineIn === true && (
                    <button
                      onClick={() => setOrderType('DINE_IN')}
                      className={`order-type-button ${orderType === 'DINE_IN' ? 'active' : ''}`}
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>
                      <span className="order-type-text">Sur place</span>
                    </button>
                  )}
                </div>
              </div>

              {orderType === 'DELIVERY' && menuData.restaurant.enableDelivery !== false && (
                <div className="checkout-section">
                  <label className="checkout-label">Adresse de livraison <span className="required-star">*</span></label>
                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Numéro, rue, code postal, ville..."
                    className="checkout-textarea"
                    rows={3}
                  />
                </div>
              )}

              <div className="checkout-section">
                <label className="checkout-label">Paiement</label>
                <div className="payment-buttons">
                  <button
                    onClick={() => setPaymentMethod('CASH')}
                    className={`payment-button ${paymentMethod === 'CASH' ? 'active' : ''}`}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                    <span className="payment-text">Espèces</span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('CARD')}
                    className={`payment-button ${paymentMethod === 'CARD' ? 'active' : ''}`}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                    <span className="payment-text">Carte</span>
                  </button>
                </div>
              </div>

              <div className="checkout-section">
                <label className="checkout-label">Notes (optionnel)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Instructions spéciales, allergies..."
                  className="checkout-textarea"
                  rows={2}
                />
              </div>

              <div className="checkout-summary-box">
                <h3 className="summary-box-title">Récapitulatif</h3>
                <div className="summary-items">
                  {cart.map(item => (
                    <div key={item.cartKey}>
                      <div className="summary-item">
                        <span>{item.quantity}× {item.name}</span>
                        <span>{(item.price * item.quantity).toFixed(2)}€</span>
                      </div>
                      {item.customization && (
                        <div className="summary-item-custom">
                          {item.customization.ingredients?.length > 0 && (
                            <>{item.customization.ingredients.join(', ')}</>
                          )}
                          {item.customization.ingredients?.length > 0 && item.customization.sauces?.length > 0 && ' • '}
                          {item.customization.sauces?.length > 0 && (
                            <>{item.customization.sauces.join(', ')}</>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {orderType === 'DELIVERY' && (
                  <div className="summary-item">
                    <span>Livraison</span>
                    <span>{getDeliveryFee().toFixed(2)}€</span>
                  </div>
                )}
                <div className="summary-total">
                  <span>Total</span>
                  <span className="summary-total-amount">{getTotalPrice().toFixed(2)}€</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                onClick={createOrder}
                disabled={isSubmitting || !customerName.trim() || (orderType === 'DELIVERY' && !deliveryAddress.trim())}
                className="confirm-button"
              >
                {isSubmitting ? (
                  <>
                    <span className="btn-spinner"></span>
                    Envoi en cours...
                  </>
                ) : (
                  'Confirmer la commande'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
