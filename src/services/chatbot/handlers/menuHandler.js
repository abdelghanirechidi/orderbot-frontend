const { sessionHelpers } = require('../../../config/redis');
const menuService = require('../../menuService');
const { STATES } = require('../states');

const menuHandler = async (session, message, context) => {
  const { sendMessage, restaurant } = context;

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

  await sendMessage(session.phone, menuText);
};

module.exports = menuHandler;

