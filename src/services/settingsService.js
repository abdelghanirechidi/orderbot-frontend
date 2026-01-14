const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

const getSettings = async (restaurantId) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: {
      settings: true,
    },
  });

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }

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
    settings: restaurant.settings || {},
  };
};

const updateSettings = async (restaurantId, updates) => {
  const { restaurant: restaurantUpdates, settings: settingsUpdates } = updates;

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
