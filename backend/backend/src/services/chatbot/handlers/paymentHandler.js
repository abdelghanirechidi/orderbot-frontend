const { sessionHelpers } = require('../../../config/redis');
const orderService = require('../../orderService');
const { STATES, PAYMENT_METHODS } = require('../states');

const paymentHandler = async (session, message, context) => {
  const { sendMessage, socketService, restaurant, interactiveData } = context;
  const text = message.toLowerCase().trim();

  let paymentMethod = null;

  // Handle interactive button reply (from WhatsApp Button Message)
  if (interactiveData?.type === 'button_reply') {
    const buttonId = interactiveData.button_reply?.id || '';
    if (buttonId === 'payment_cash') {
      paymentMethod = 'CASH';
    } else if (buttonId === 'payment_card') {
      paymentMethod = 'CARD';
    }
  }

  // Check payment method from text if not already set
  if (!paymentMethod) {
    if (PAYMENT_METHODS.CASH.some((p) => text.includes(p))) {
      paymentMethod = 'CASH';
    } else if (PAYMENT_METHODS.CARD.some((p) => text.includes(p))) {
      paymentMethod = 'CARD';
    }
  }

  if (!paymentMethod) {
    await sendMessage(
      session.phone,
      '🤔 Veuillez choisir un mode de paiement:\n\n' +
      '1️⃣ 💵 Especes\n' +
      '2️⃣ 💳 Carte bancaire\n\n' +
      '👉 Repondez "1" ou "2"'
    );
    return;
  }

  session.orderData.paymentMethod = paymentMethod;

  try {
    // Create order
    const order = await orderService.createOrder(session, socketService);

    // Calculate totals for display
    const subtotal = session.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryFee = session.orderData.deliveryType === 'DELIVERY' ? parseFloat(order.deliveryFee) : 0;
    const total = subtotal + deliveryFee;

    // Build confirmation message
    let confirmationText = '✅ *COMMANDE CONFIRMÉE!*\n\n';

    // Show customer code prominently
    confirmationText += '🎫 *VOTRE NUMÉRO:*\n';
    confirmationText += `╔═══════════╗\n`;
    confirmationText += `║    *${order.customerCode}*    ║\n`;
    confirmationText += `╚═══════════╝\n\n`;
    confirmationText += '⚠️ _Présentez ce numéro au retrait!_\n\n';

    confirmationText += `📋 Commande: ${order.orderNumber}\n\n`;

    confirmationText += '*Récapitulatif:*\n';
    session.cart.forEach((item) => {
      confirmationText += `• ${item.quantity}x ${item.name}\n`;
      // Show customization if present
      if (item.customization) {
        if (item.customization.ingredients?.length > 0) {
          confirmationText += `    🥗 ${item.customization.ingredients.join(', ')}\n`;
        }
        if (item.customization.sauces?.length > 0) {
          confirmationText += `    🧂 ${item.customization.sauces.join(', ')}\n`;
        }
      }
    });

    confirmationText += `\n💰 Sous-total: ${subtotal.toFixed(2)}€\n`;

    if (session.orderData.deliveryType === 'DELIVERY') {
      confirmationText += `🚗 Livraison: ${deliveryFee.toFixed(2)}€\n`;
      confirmationText += `📍 ${session.orderData.address}\n`;
    } else {
      confirmationText += '🏃 Retrait sur place\n';
    }

    confirmationText += `\n*Total: ${total.toFixed(2)}€*\n`;
    confirmationText += `💳 Paiement: ${paymentMethod === 'CASH' ? 'Espèces' : 'Carte'}\n\n`;

    // Estimated time
    const settings = restaurant.settings;
    const estimatedTime = session.orderData.deliveryType === 'DELIVERY'
      ? (settings?.estimatedDeliveryTime || 30)
      : (settings?.estimatedPickupTime || 15);

    confirmationText += `⏱️ Temps estimé: ${estimatedTime} minutes\n\n`;
    confirmationText += 'Vous recevrez une notification quand votre commande sera prête.\n\n';
    confirmationText += `Merci d'avoir commandé chez ${restaurant.name}! 🙏`;

    // Clear session
    session.state = STATES.ORDER_PLACED;
    session.cart = [];
    session.orderData = {};
    await sessionHelpers.deleteSession(session.phone, session.restaurantId);

    await sendMessage(session.phone, confirmationText);

  } catch (error) {
    console.error('Error creating order:', error);
    await sendMessage(
      session.phone,
      '❌ Désolé, une erreur s\'est produite lors de la création de votre commande.\n\n' +
      'Veuillez réessayer ou nous contacter directement.'
    );
  }
};

module.exports = paymentHandler;

