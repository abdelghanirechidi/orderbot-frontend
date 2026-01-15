const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Helper to mask sensitive tokens (show only last 4 chars)
const maskToken = (token) => {
  if (!token || token.length < 8) return token ? '••••••••' : '';
  return '••••••••' + token.slice(-4);
};

// Allowed fields for settings update (whitelist)
const ALLOWED_SETTINGS_FIELDS = [
  'deliveryEnabled',
  'pickupEnabled',
  'dineInEnabled',
  'autoAcceptOrders',
  'notificationsEnabled',
  'openingHours',
  'deliveryFee',
  'minimumOrder',
  'preparationTime',
  'currency',
  'timezone',
];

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
    // Tokens are masked for security - only last 4 chars shown
    whatsapp: isPremium ? {
      phoneNumberId: restaurant.whatsappPhoneNumberId || '',
      accessToken: maskToken(restaurant.whatsappAccessToken),
      verifyToken: maskToken(restaurant.whatsappVerifyToken),
      hasAccessToken: !!restaurant.whatsappAccessToken,
      hasVerifyToken: !!restaurant.whatsappVerifyToken,
    } : null,
    settings: restaurant.settings || {},
  };
};

const updateSettings = async (restaurantId, updates) => {
  const { restaurant: restaurantUpdates, settings: settingsUpdates, whatsapp: whatsappUpdates } = updates;

  // Update restaurant info (only allowed fields)
  if (restaurantUpdates) {
    const sanitizedRestaurantUpdates = {};
    const allowedRestaurantFields = ['name', 'phone', 'whatsappNumber', 'address', 'email', 'logoUrl'];

    for (const field of allowedRestaurantFields) {
      if (restaurantUpdates[field] !== undefined) {
        // Basic sanitization
        if (typeof restaurantUpdates[field] === 'string') {
          sanitizedRestaurantUpdates[field] = restaurantUpdates[field].trim().slice(0, 500);
        } else {
          sanitizedRestaurantUpdates[field] = restaurantUpdates[field];
        }
      }
    }

    if (Object.keys(sanitizedRestaurantUpdates).length > 0) {
      await prisma.restaurant.update({
        where: { id: restaurantId },
        data: sanitizedRestaurantUpdates,
      });
    }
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
      const whatsappData = {};

      // Only update if new values are provided (don't overwrite with masked values)
      if (whatsappUpdates.phoneNumberId !== undefined && !whatsappUpdates.phoneNumberId.includes('••••')) {
        whatsappData.whatsappPhoneNumberId = whatsappUpdates.phoneNumberId?.trim() || null;
      }
      if (whatsappUpdates.accessToken !== undefined && !whatsappUpdates.accessToken.includes('••••')) {
        whatsappData.whatsappAccessToken = whatsappUpdates.accessToken?.trim() || null;
      }
      if (whatsappUpdates.verifyToken !== undefined && !whatsappUpdates.verifyToken.includes('••••')) {
        whatsappData.whatsappVerifyToken = whatsappUpdates.verifyToken?.trim() || null;
      }

      if (Object.keys(whatsappData).length > 0) {
        await prisma.restaurant.update({
          where: { id: restaurantId },
          data: whatsappData,
        });
      }
    }
  }

  // Update settings (only allowed fields - whitelist approach)
  if (settingsUpdates) {
    const sanitizedSettings = {};

    for (const field of ALLOWED_SETTINGS_FIELDS) {
      if (settingsUpdates[field] !== undefined) {
        sanitizedSettings[field] = settingsUpdates[field];
      }
    }

    if (Object.keys(sanitizedSettings).length > 0) {
      await prisma.restaurantSettings.upsert({
        where: { restaurantId },
        create: {
          restaurantId,
          ...sanitizedSettings,
        },
        update: sanitizedSettings,
      });
    }
  }

  // Return updated settings
  return getSettings(restaurantId);
};

module.exports = {
  getSettings,
  updateSettings,
};
