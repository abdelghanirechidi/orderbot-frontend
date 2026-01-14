const { sessionHelpers } = require('../../../config/redis');
const { sendTextMessage } = require('../../../config/whatsapp');
const { STATES, POSITIVE_RESPONSES, NEGATIVE_RESPONSES } = require('../states');

const cartHandler = async (session, message, context) => {
  const text = message.toLowerCase().trim();
  const { restaurant } = context;
  const settings = restaurant.settings || {};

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

      let optionNumber = 1;
      let optionsText = '📦 *MODE DE LIVRAISON*\n\n' +
        'Super choix ! 🎉 Comment souhaitez-vous recevoir votre commande ?\n\n';
      let optionNumbers = [];

      if (deliveryEnabled) {
        optionsText += `${optionNumber}️⃣ 🚗 Livraison a domicile\n`;
        optionNumbers.push(optionNumber);
        optionNumber++;
      }
      if (pickupEnabled) {
        optionsText += `${optionNumber}️⃣ 🏃 A emporter\n`;
        optionNumbers.push(optionNumber);
        optionNumber++;
      }
      if (dineInEnabled) {
        optionsText += `${optionNumber}️⃣ 🍽️ Sur place\n`;
        optionNumbers.push(optionNumber);
        optionNumber++;
      }

      optionsText += `\n👉 Repondez "${optionNumbers.join('" ou "')}"`;

      await sendTextMessage(session.phone, optionsText);
    } else if (deliveryEnabled) {
      // Only delivery available - auto-select and ask for name
      session.orderData.deliveryType = 'DELIVERY';
      session.state = STATES.COLLECTING_NAME;
      await sessionHelpers.saveSession(session);

      await sendTextMessage(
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

      await sendTextMessage(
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

      await sendTextMessage(
        session.phone,
        '🍽️ Vous mangerez sur place !\n\n' +
        '👤 *VOS INFORMATIONS*\n\n' +
        'Quel est votre nom ? 📝'
      );
    } else {
      // Neither enabled - error state (shouldn't happen normally)
      await sendTextMessage(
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

    await sendTextMessage(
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
  await sendTextMessage(
    session.phone,
    '🤔 Je n\'ai pas compris.\n\n' +
    '📝 Repondez:\n' +
    '• ✅ *oui* pour valider votre panier\n' +
    '• ❌ *non* pour recommencer\n' +
    '• ➕ Ou ajoutez des numeros pour modifier'
  );
};

module.exports = cartHandler;
