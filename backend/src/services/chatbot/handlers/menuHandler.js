const { sessionHelpers } = require('../../../config/redis');
const { sendListMessage } = require('../../../config/whatsapp');
const menuService = require('../../menuService');
const { STATES } = require('../states');

const menuHandler = async (session, message, context) => {
  const { restaurant, waPhoneNumberId, waAccessToken } = context;

  // Get menu as List Message sections
  const { sections, itemMap } = await menuService.getMenuListSections(restaurant.id);

  // Store item map in session for ordering (including composable info)
  session.menuItemMap = {};
  Object.entries(itemMap).forEach(([num, item]) => {
    session.menuItemMap[num] = {
      id: item.id,
      name: item.name,
      price: parseFloat(item.price),
      isComposable: item.isComposable || false,
      ingredients: item.ingredients || [],
      sauces: item.sauces || [],
    };
  });

  // Update session state
  session.state = STATES.ORDERING;
  await sessionHelpers.saveSession(session);

  // Send interactive list message
  await sendListMessage(
    session.phone,
    '🍽️ NOTRE CARTE',
    'Sélectionnez un ou plusieurs articles pour les ajouter à votre panier.\n\n✅ Tapez *valider* quand vous avez terminé\n❌ Tapez *annuler* pour annuler',
    'Voir le menu',
    sections,
    waPhoneNumberId,
    waAccessToken
  );
};

module.exports = menuHandler;

