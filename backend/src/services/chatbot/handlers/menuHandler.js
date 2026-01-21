const { sessionHelpers } = require('../../../config/redis');
const { sendListMessage, sendProductListMessage } = require('../../../config/whatsapp');
const menuService = require('../../menuService');
const { STATES } = require('../states');

const menuHandler = async (session, message, context) => {
  const { restaurant, waPhoneNumberId, waAccessToken } = context;

  // Check if restaurant has WhatsApp Product Catalog configured
  const catalogId = restaurant.settings?.whatsappCatalogId;

  let sections, itemMap;

  if (catalogId) {
    // Use Product List Message with images
    const result = await menuService.getMenuProductSections(restaurant.id);
    sections = result.sections;
    itemMap = result.itemMap;

    // Store item map in session (keyed by item ID for product messages)
    session.menuItemMap = itemMap;

    // Update session state
    session.state = STATES.ORDERING;
    await sessionHelpers.saveSession(session);

    // Send product list message with images
    await sendProductListMessage(
      session.phone,
      catalogId,
      '🍽️ NOTRE CARTE',
      'Sélectionnez vos plats favoris ! Cliquez sur un article pour voir sa photo et l\'ajouter à votre panier.\n\n✅ Tapez *valider* quand vous avez terminé',
      'Voir le menu 📸',
      sections,
      waPhoneNumberId,
      waAccessToken
    );
  } else {
    // Fallback to regular List Message (text only)
    const result = await menuService.getMenuListSections(restaurant.id);
    sections = result.sections;
    itemMap = result.itemMap;

    // Store item map in session (keyed by number for list messages)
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
  }
};

module.exports = menuHandler;

