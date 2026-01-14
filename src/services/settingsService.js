const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

const getSettings = async (restaurantId) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: {
      settings: true,
      subscription: {
        include: {
          plan: true,
        },
      },
    },
  });

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }

  // Vérifier si le plan est PRO ou ULTRA pour inclure les données WhatsApp
  const planCode = restaurant.subscription?.plan?.code;
  const isPremium = planCode === 'PRO' || planCode === 'ULTRA';

  return {
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      phone: restaurant.phone,
      whatsappNumber: restaurant.whatsappNumber,
      address: restaurant.address,
      email: restaurant.email,
      logoUrl: restaurant.logoUrl,
      isActive: restaurant.isActive,
    },
    // WhatsApp Business API config (seulement pour PRO/ULTRA)
    whatsapp: isPremium ? {
      phoneNumberId: restaurant.whatsappPhoneNumberId || '',
      accessToken: restaurant.whatsappAccessToken || '',
      verifyToken: restaurant.whatsappVerifyToken || '',
    } : null,
    settings: restaurant.settings || {},
  };
};

const updateSettings = async (restaurantId, updates) => {
  const { restaurant: restaurantUpdates, settings: settingsUpdates, whatsapp: whatsappUpdates } = updates;

  // Update restaurant info
  if (restaurantUpdates) {
    await prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        name: restaurantUpdates.name,
        phone: restaurantUpdates.phone,
        whatsappNumber: restaurantUpdates.whatsappNumber,
        address: restaurantUpdates.address,
        email: restaurantUpdates.email,
        logoUrl: restaurantUpdates.logoUrl,
      },
    });
  }

  // Update WhatsApp Business API config (seulement pour PRO/ULTRA)
  if (whatsappUpdates) {
    // Vérifier que le restaurant a un plan PRO ou ULTRA
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        subscription: {
          include: { plan: true },
        },
      },
    });

    const planCode = restaurant?.subscription?.plan?.code;
    if (planCode === 'PRO' || planCode === 'ULTRA') {
      await prisma.restaurant.update({
        where: { id: restaurantId },
        data: {
          whatsappPhoneNumberId: whatsappUpdates.phoneNumberId || null,
          whatsappAccessToken: whatsappUpdates.accessToken || null,
          whatsappVerifyToken: whatsappUpdates.verifyToken || null,
        },
      });
    }
  }

  // Update settings
  if (settingsUpdates) {
    await prisma.restaurantSettings.upsert({
      where: { restaurantId },
      create: {
        restaurantId,
        ...settingsUpdates,
      },
      update: settingsUpdates,
    });
  }

  // Return updated settings
  return getSettings(restaurantId);
};

module.exports = {
  getSettings,
  updateSettings,
};
