const { sessionHelpers } = require('../../../config/redis');
const { sendTextMessage } = require('../../../config/whatsapp');
const { STATES } = require('../states');

const initialHandler = async (session, message, context) => {
  const { restaurant, waPhoneNumberId, waAccessToken } = context;
  const settings = restaurant.settings;

  const welcomeMessage = settings?.welcomeMessage ||
    `👋 *Bienvenue chez ${restaurant.name}!*\n\n` +
    `🤖 Je suis votre assistant de commande.\n\n` +
    `📋 Tapez *menu* pour voir notre carte et commander.\n` +
    `❓ Tapez *aide* si vous avez besoin d'assistance.`;

  // Update session state
  session.state = STATES.INITIAL;
  await sessionHelpers.saveSession(session);

  await sendTextMessage(session.phone, welcomeMessage, waPhoneNumberId, waAccessToken);
};

module.exports = initialHandler;
