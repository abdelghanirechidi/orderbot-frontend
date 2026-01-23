const { sessionHelpers } = require('../../../config/redis');
const menuService = require('../../menuService');
const { STATES } = require('../states');
const { sendCatalogList } = require('../../../config/whatsapp');

const menuHandler = async (session, _message, context) => {
  const { sendMessage, restaurant, waPhoneNumberId } = context;

  // Get formatted menu and interactive data
  const { menuText, itemMap, categories } = await menuService.getFormattedMenu(restaurant.id);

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

  // Try to send interactive catalog list first (better UX)
  if (categories && categories.length > 0) {
    try {
      // Format categories with their items for interactive list
      const catalogCategories = categories.map(cat => ({
        name: cat.name,
        items: cat.items.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          description: item.description,
        })),
      }));

      await sendCatalogList(
        session.phone,
        `🍽️ ${restaurant.name}`,
        'Découvrez notre menu et sélectionnez vos articles préférés!',
        catalogCategories,
        waPhoneNumberId
      );

      // Also send text version as backup/reference
      await sendMessage(session.phone, menuText);
    } catch (error) {
      console.error('Failed to send interactive catalog, falling back to text:', error.message);
      // Fallback to text-only menu
      await sendMessage(session.phone, menuText);
    }
  } else {
    // No categories, send text menu
    await sendMessage(session.phone, menuText);
  }
};

module.exports = menuHandler;

