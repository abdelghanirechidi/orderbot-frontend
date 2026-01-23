const { sessionHelpers } = require('../../../config/redis');
const { STATES } = require('../states');

const initialHandler = async (session, message, context) => {
  const { sendMessage, restaurant } = context;
  const settings = restaurant.settings;

  const welcomeMessage = settings?.welcomeMessage ||
    `👋 *Bienvenue chez ${restaurant.name}!*\n\n` +
    `🤖 Je suis votre assistant de commande.\n\n` +
    `📋 *COMMANDES DISPONIBLES :*\n` +
    `• Tapez *menu* pour voir notre carte et commander\n` +
    `• Tapez *aide* pour obtenir de l'aide\n` +
    `• Tapez *status* pour suivre votre commande\n` +
    `• Tapez *annuler* pour annuler votre commande\n\n` +
    `🍽️ Que souhaitez-vous faire ?`;

  // Update session state
  session.state = STATES.INITIAL;
  await sessionHelpers.saveSession(session);

  await sendMessage(session.phone, welcomeMessage);
};

module.exports = initialHandler;

