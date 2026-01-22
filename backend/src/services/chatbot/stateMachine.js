const { sessionHelpers } = require('../../config/redis');
const { sendTextMessage, sendButtonMessage } = require('../../config/whatsapp');
const prisma = require('../../config/database');
const logger = require('../../utils/logger');
const { STATES, GLOBAL_COMMANDS } = require('./states');
const { isPhoneBlacklisted } = require('../../services/orderValidationService');

// Import handlers
const initialHandler = require('./handlers/initialHandler');
const menuHandler = require('./handlers/menuHandler');
const orderingHandler = require('./handlers/orderingHandler');
const customizeItemHandler = require('./handlers/customizeItemHandler');
const cartHandler = require('./handlers/cartHandler');
const collectHandler = require('./handlers/collectHandler');
const paymentHandler = require('./handlers/paymentHandler');

// Handler map
const handlers = {
  [STATES.INITIAL]: initialHandler,
  [STATES.MENU_SHOWN]: menuHandler,
  [STATES.ORDERING]: orderingHandler,
  [STATES.CUSTOMIZING_ITEM]: customizeItemHandler,
  [STATES.CONFIRMING_CART]: cartHandler,
  [STATES.COLLECTING_NAME]: collectHandler.handleName,
  [STATES.COLLECTING_ADDRESS]: collectHandler.handleAddress,
  [STATES.COLLECTING_PHONE]: collectHandler.handlePhone,
  [STATES.COLLECTING_DELIVERY_TYPE]: collectHandler.handleDeliveryType,
  [STATES.COLLECTING_PAYMENT]: paymentHandler,
  [STATES.ORDER_PLACED]: initialHandler, // Reset to initial after order
};

// Check if message matches any global command
const matchesCommand = (text, commands) => {
  const normalized = text.toLowerCase().trim();
  return commands.some((cmd) => normalized.includes(cmd));
};

// Get restaurant from phone number ID (multi-tenant support)
const getRestaurantFromPhone = async (phoneNumberId) => {
  // First try to find by WhatsApp Phone Number ID (multi-tenant)
  if (phoneNumberId) {
    const restaurant = await prisma.restaurant.findFirst({
      where: {
        whatsappPhoneNumberId: phoneNumberId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        settings: true,
        whatsappPhoneNumberId: true,
      },
    });

    if (restaurant) {
      return restaurant;
    }
  }

  // Fallback: use default config from env and first active restaurant
  const restaurant = await prisma.restaurant.findFirst({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      phone: true,
      settings: true,
      whatsappPhoneNumberId: true,
    },
  });

  return restaurant;
};

// Main message handler
const handleMessage = async (from, text, context = {}) => {
  const { socketService, phoneNumberId } = context;

  try {
    // Get restaurant by phone number ID (multi-tenant)
    const restaurant = await getRestaurantFromPhone(phoneNumberId);

    if (!restaurant) {
      logger.warn(`Restaurant not found for phone number ID: ${phoneNumberId}`);
      // Cannot send message without restaurant credentials
      return;
    }

    // Get WhatsApp credentials for this restaurant
    const waPhoneNumberId = restaurant.whatsappPhoneNumberId;
    // Access token is shared from .env
    const waAccessToken = null; // Will use default from config
    const restaurantId = restaurant.id;

    // Helper to send messages with correct credentials
    const sendMessage = (to, messageText) =>
      sendTextMessage(to, messageText, waPhoneNumberId, waAccessToken);

    // Check if phone is blacklisted
    const isBlacklisted = await isPhoneBlacklisted(from, restaurantId);
    if (isBlacklisted) {
      logger.info(`Blocked message from blacklisted number: ${from}`);
      // Silently ignore messages from blacklisted numbers
      // Optionally, you could send a message:
      // await sendMessage(from, '❌ Votre numéro a été bloqué par ce restaurant.');
      return;
    }

    // Get or create session
    let session = await sessionHelpers.getSession(from, restaurantId);

    if (!session) {
      session = {
        phone: from,
        restaurantId,
        state: STATES.INITIAL,
        cart: [],
        orderData: {},
        menuItemMap: {},
      };
    }

    // Store WhatsApp credentials in context for handlers
    const enrichedContext = {
      ...context,
      restaurant,
      socketService,
      waPhoneNumberId,
      waAccessToken,
      sendMessage: (to, messageText) =>
        sendTextMessage(to, messageText, waPhoneNumberId, waAccessToken),
    };

    const normalizedText = text.toLowerCase().trim();

    // Check global commands
    if (matchesCommand(normalizedText, GLOBAL_COMMANDS.CANCEL)) {
      session.state = STATES.INITIAL;
      session.cart = [];
      session.orderData = {};
      await sessionHelpers.saveSession(session);
      await sendMessage(from, '❌ Commande annulée.\n\nTapez "menu" pour recommencer. 🍽️');
      return;
    }

    if (matchesCommand(normalizedText, GLOBAL_COMMANDS.MENU)) {
      session.state = STATES.MENU_SHOWN;
      await sessionHelpers.saveSession(session);
      await menuHandler(session, text, enrichedContext);
      return;
    }

    if (matchesCommand(normalizedText, GLOBAL_COMMANDS.HELP)) {
      const helpText = `🆘 *AIDE*\n\n` +
        `📋 Tapez *menu* pour voir notre carte\n` +
        `🔢 Entrez les numéros des articles pour commander\n` +
        `❌ Tapez *annuler* pour annuler votre commande\n` +
        `📍 Tapez *status* pour suivre votre commande\n\n` +
        `📞 Besoin d'aide ? Appelez-nous au ${restaurant.phone || 'numéro du restaurant'}`;
      await sendMessage(from, helpText);
      return;
    }

    // Route to appropriate handler
    const handler = handlers[session.state];

    if (handler) {
      await handler(session, text, enrichedContext);
    } else {
      // Unknown state, reset to initial
      session.state = STATES.INITIAL;
      await sessionHelpers.saveSession(session);
      await initialHandler(session, text, enrichedContext);
    }

  } catch (error) {
    logger.error('Error handling message:', error);
    // Note: Not sending error message to avoid potential credential issues
  }
};

module.exports = {
  handleMessage,
  matchesCommand,
};
