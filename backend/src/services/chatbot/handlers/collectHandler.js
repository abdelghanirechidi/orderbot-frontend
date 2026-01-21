const { sessionHelpers } = require('../../../config/redis');
const { sendButtonMessage } = require('../../../config/whatsapp');
const { STATES, DELIVERY_TYPES } = require('../states');

const handleDeliveryType = async (session, message, context) => {
  const { sendMessage, interactiveData } = context;
  let text = message.toLowerCase().trim();
  const { restaurant } = context;
  const settings = restaurant?.settings || {};

  // Handle interactive button reply (from WhatsApp Button Message)
  let selectedType = null;
  if (interactiveData?.type === 'button_reply') {
    const buttonId = interactiveData.button_reply?.id || '';
    if (buttonId === 'delivery') {
      selectedType = 'DELIVERY';
    } else if (buttonId === 'pickup') {
      selectedType = 'PICKUP';
    } else if (buttonId === 'dine_in') {
      selectedType = 'DINE_IN';
    }
  }

  // Process button selection immediately
  if (selectedType) {
    session.orderData.deliveryType = selectedType;
    session.state = STATES.COLLECTING_NAME;
    await sessionHelpers.saveSession(session);

    const messages = {
      DELIVERY: '🚗 Parfait, livraison à domicile !',
      PICKUP: '🏃 Super, à emporter !',
      DINE_IN: '🍽️ Parfait, sur place !',
    };

    await sendMessage(
      session.phone,
      `${messages[selectedType]}\n\n` +
      '👤 *VOS INFORMATIONS*\n\n' +
      'Quel est votre nom ? 📝'
    );
    return;
  }

  // Check delivery/pickup/dine-in options from restaurant settings
  const deliveryEnabled = settings.deliveryEnabled !== false;
  const pickupEnabled = settings.pickupEnabled !== false;
  const dineInEnabled = settings.dineInEnabled === true;

  // Build option mapping based on enabled options
  const optionMap = {};
  let optionNumber = 1;

  if (deliveryEnabled) {
    optionMap[optionNumber] = 'DELIVERY';
    optionNumber++;
  }
  if (pickupEnabled) {
    optionMap[optionNumber] = 'PICKUP';
    optionNumber++;
  }
  if (dineInEnabled) {
    optionMap[optionNumber] = 'DINE_IN';
    optionNumber++;
  }

  // Check for number input (1, 2, or 3)
  const numberMatch = text.match(/^(\d)$/);
  if (numberMatch) {
    const selectedNumber = parseInt(numberMatch[1]);
    const selectedTypeFromNumber = optionMap[selectedNumber];

    if (selectedTypeFromNumber) {
      session.orderData.deliveryType = selectedTypeFromNumber;
      session.state = STATES.COLLECTING_NAME;
      await sessionHelpers.saveSession(session);

      const messages = {
        DELIVERY: '🚗 Parfait, livraison à domicile !',
        PICKUP: '🏃 Super, à emporter !',
        DINE_IN: '🍽️ Parfait, sur place !',
      };

      await sendMessage(
        session.phone,
        `${messages[selectedTypeFromNumber]}\n\n` +
        '👤 *VOS INFORMATIONS*\n\n' +
        'Quel est votre nom ? 📝'
      );
      return;
    }
  }

  // Check for delivery keywords
  if (deliveryEnabled && DELIVERY_TYPES.DELIVERY.some((d) => text.includes(d))) {
    session.orderData.deliveryType = 'DELIVERY';
    session.state = STATES.COLLECTING_NAME;
    await sessionHelpers.saveSession(session);

    await sendMessage(
      session.phone,
      '🚗 Parfait, livraison à domicile !\n\n' +
      '👤 *VOS INFORMATIONS*\n\n' +
      'Quel est votre nom ? 📝'
    );
    return;
  }

  // Check for pickup keywords
  if (pickupEnabled && DELIVERY_TYPES.PICKUP.some((p) => text.includes(p))) {
    session.orderData.deliveryType = 'PICKUP';
    session.state = STATES.COLLECTING_NAME;
    await sessionHelpers.saveSession(session);

    await sendMessage(
      session.phone,
      '🏃 Super, à emporter !\n\n' +
      '👤 *VOS INFORMATIONS*\n\n' +
      'Quel est votre nom ? 📝'
    );
    return;
  }

  // Check for dine-in (sur place) keywords
  if (dineInEnabled && DELIVERY_TYPES.DINE_IN.some((d) => text.includes(d))) {
    session.orderData.deliveryType = 'DINE_IN';
    session.state = STATES.COLLECTING_NAME;
    await sessionHelpers.saveSession(session);

    await sendMessage(
      session.phone,
      '🍽️ Parfait, sur place !\n\n' +
      '👤 *VOS INFORMATIONS*\n\n' +
      'Quel est votre nom ? 📝'
    );
    return;
  }

  // Unclear response - show available options dynamically
  let num = 1;
  let optionsText = '🤔 Veuillez choisir:\n\n';

  if (deliveryEnabled) {
    optionsText += `${num}️⃣ 🚗 Livraison à domicile\n`;
    num++;
  }
  if (pickupEnabled) {
    optionsText += `${num}️⃣ 🏃 À emporter\n`;
    num++;
  }
  if (dineInEnabled) {
    optionsText += `${num}️⃣ 🍽️ Sur place\n`;
    num++;
  }

  await sendMessage(session.phone, optionsText);
};

const handleName = async (session, message, context) => {
  const { sendMessage } = context;
  const name = message.trim();

  if (name.length < 2) {
    await sendMessage(session.phone, '❌ Veuillez entrer un nom valide (au moins 2 caractères).');
    return;
  }

  session.orderData.name = name;

  // If delivery, ask for address; if pickup, skip to payment
  if (session.orderData.deliveryType === 'DELIVERY') {
    session.state = STATES.COLLECTING_ADDRESS;
    await sessionHelpers.saveSession(session);

    await sendMessage(
      session.phone,
      `Merci ${name} ! 😊\n\n` +
      '📍 *ADRESSE DE LIVRAISON*\n\n' +
      'Quelle est votre adresse complète ?\n' +
      '_(Numéro, rue, code postal, ville)_'
    );
  } else {
    // Skip address for pickup and dine-in
    session.state = STATES.COLLECTING_PAYMENT;
    await sessionHelpers.saveSession(session);

    const { waPhoneNumberId, waAccessToken } = context;
    await sendButtonMessage(
      session.phone,
      `Merci ${name} ! 😊\n\n💳 *MODE DE PAIEMENT*\n\nComment souhaitez-vous payer ?`,
      [
        { id: 'payment_cash', title: '💵 Espèces' },
        { id: 'payment_card', title: '💳 Carte' },
      ],
      waPhoneNumberId,
      waAccessToken
    );
  }
};

const handleAddress = async (session, message, context) => {
  const { sendMessage } = context;
  const address = message.trim();

  if (address.length < 10) {
    await sendMessage(
      session.phone,
      '❌ Adresse trop courte.\n\n' +
      '📝 Veuillez entrer une adresse complète.\n' +
      '_Exemple: 15 rue de la Paix, 75001 Paris_'
    );
    return;
  }

  session.orderData.address = address;
  session.state = STATES.COLLECTING_PAYMENT;
  await sessionHelpers.saveSession(session);

  const { waPhoneNumberId, waAccessToken } = context;
  await sendButtonMessage(
    session.phone,
    '📍 Adresse enregistrée !\n\n💳 *MODE DE PAIEMENT*\n\nComment souhaitez-vous payer ?',
    [
      { id: 'payment_cash', title: '💵 Espèces' },
      { id: 'payment_card', title: '💳 Carte' },
    ],
    waPhoneNumberId,
    waAccessToken
  );
};

const handlePhone = async (session, message, context) => {
  const { sendMessage } = context;
  // Phone is already captured from WhatsApp, skip this step
  session.state = STATES.COLLECTING_PAYMENT;
  await sessionHelpers.saveSession(session);

  await sendMessage(
    session.phone,
    '💳 *MODE DE PAIEMENT*\n\n' +
    'Comment souhaitez-vous payer?\n\n' +
    '1. 💵 Espèces\n' +
    '2. 💳 Carte bancaire'
  );
};

module.exports = {
  handleDeliveryType,
  handleName,
  handleAddress,
  handlePhone,
};

