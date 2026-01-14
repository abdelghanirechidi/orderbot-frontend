const { sessionHelpers } = require('../../../config/redis');
const { sendTextMessage } = require('../../../config/whatsapp');
const menuService = require('../../menuService');
const { STATES } = require('../states');

const menuHandler = async (session, message, context) => {
  const { restaurant, waPhoneNumberId, waAccessToken } = context;

  // Get formatted menu
  const { menuText, itemMap } = await menuService.getFormattedMenu(restaurant.id);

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

  await sendTextMessage(session.phone, menuText, waPhoneNumberId, waAccessToken);
};

module.exports = menuHandler;
