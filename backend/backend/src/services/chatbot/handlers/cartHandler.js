const { sessionHelpers } = require('../../../config/redis');
const { sendButtonMessage } = require('../../../config/whatsapp');
const { STATES, POSITIVE_RESPONSES, NEGATIVE_RESPONSES } = require('../states');

const cartHandler = async (session, message, context) => {
  const { sendMessage, interactiveData } = context;
  let text = message.toLowerCase().trim();
  const { restaurant } = context;
  const settings = restaurant.settings || {};

  // Handle interactive button reply (from WhatsApp Button Message)
  if (interactiveData?.type === 'button_reply') {
    const buttonId = interactiveData.button_reply?.id || '';
    if (buttonId === 'confirm_yes') {
      text = 'oui'; // Treat as positive response
    } else if (buttonId === 'confirm_no') {
      text = 'non'; // Treat as negative response
    }
  }

  // Check delivery/pickup/dine-in options from restaurant settings
  const deliveryEnabled = settings.deliveryEnabled !== false;
  const pickupEnabled = settings.pickupEnabled !== false;
  const dineInEnabled = settings.dineInEnabled === true; // Must be explicitly enabled

  // Count available options
  const availableOptions = [deliveryEnabled, pickupEnabled, dineInEnabled].filter(Boolean).length;

  // Check if it's a positive response (validate cart)
  if (POSITIVE_RESPONSES.some((r) => text.includes(r))) {
    // Build options message dynamically based on settings
    if (availableOptions > 1) {
      session.state = STATES.COLLECTING_DELIVERY_TYPE;
      await sessionHelpers.saveSession(session);

      const buttons = [];
      if (deliveryEnabled) {
        buttons.push({ id: 'delivery', title: '🚗 Livraison' });
      }
      if (pickupEnabled) {
        buttons.push({ id: 'pickup', title: '🏃 A emporter' });
      }
      if (dineInEnabled) {
        buttons.push({ id: 'dine_in', title: '🍽️ Sur place' });
      }

      const { waPhoneNumberId, waAccessToken } = context;
      await sendButtonMessage(
        session.phone,
        '📦 *MODE DE LIVRAISON*\n\nSuper choix ! 🎉 Comment souhaitez-vous recevoir votre commande ?',
        buttons,
        waPhoneNumberId,
        waAccessToken
      );
    } else if (deliveryEnabled) {
      // Only delivery available - auto-select and ask for name
      session.orderData.deliveryType = 'DELIVERY';
      session.state = STATES.COLLECTING_NAME;
      await sessionHelpers.saveSession(session);

      await sendMessage(
        session.phone,
        '🚗 Votre commande sera livree !\n\n' +
        '👤 *VOS INFORMATIONS*\n\n' +
        'Quel est votre nom ? 📝'
      );
    } else if (pickupEnabled) {
      // Only pickup available - auto-select and ask for name
      session.orderData.deliveryType = 'PICKUP';
      session.state = STATES.COLLECTING_NAME;
      await sessionHelpers.saveSession(session);

      await sendMessage(
        session.phone,
        '🏃 Votre commande sera a retirer sur place !\n\n' +
        '👤 *VOS INFORMATIONS*\n\n' +
        'Quel est votre nom ? 📝'
      );
    } else if (dineInEnabled) {
      // Only dine-in available - auto-select and ask for name
      session.orderData.deliveryType = 'DINE_IN';
      session.state = STATES.COLLECTING_NAME;
      await sessionHelpers.saveSession(session);

      await sendMessage(
        session.phone,
        '🍽️ Vous mangerez sur place !\n\n' +
        '👤 *VOS INFORMATIONS*\n\n' +
        'Quel est votre nom ? 📝'
      );
    } else {
      // Neither enabled - error state (shouldn't happen normally)
      await sendMessage(
        session.phone,
        '❌ Desole, les commandes sont temporairement indisponibles. Veuillez reessayer plus tard.'
      );
    }
    return;
  }

  // Check if it's a negative response (modify cart)
  if (NEGATIVE_RESPONSES.some((r) => text.includes(r))) {
    // Clear cart and go back to ordering
    session.cart = [];
    session.state = STATES.ORDERING;
    await sessionHelpers.saveSession(session);

    await sendMessage(
      session.phone,
      '🗑️ Panier vide !\n\n' +
      '📝 Entrez les numeros des articles pour recommencer.\n' +
      'Tapez *menu* pour revoir la carte.'
    );
    return;
  }

  // Check if they're adding more items (contains numbers)
  if (/\d/.test(text)) {
    // Delegate to ordering handler to add more items
    const orderingHandler = require('./orderingHandler');
    await orderingHandler(session, message, context);
    return;
  }

  // Unclear response
  await sendMessage(
    session.phone,
    '🤔 Je n\'ai pas compris.\n\n' +
    '📝 Repondez:\n' +
    '• ✅ *oui* pour valider votre panier\n' +
    '• ❌ *non* pour recommencer\n' +
    '• ➕ Ou ajoutez des numeros pour modifier'
  );
};

module.exports = cartHandler;

