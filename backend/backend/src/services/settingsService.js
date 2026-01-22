const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Allowed fields for settings update (whitelist)
// IMPORTANT: Only include fields that EXIST in Prisma schema (RestaurantSettings model)
const ALLOWED_SETTINGS_FIELDS = [
  'deliveryEnabled',
  'deliveryRadius',
  'deliveryFee',
  'minimumOrder',
  'estimatedDeliveryTime',
  'pickupEnabled',
  'estimatedPickupTime',
  'dineInEnabled',
  'acceptedPayments',
  'soundEnabled',
  'emailReportEnabled',
  'reportEmail',
  'welcomeMessage',
  'suspiciousOrderThreshold',
  'maxItemQuantity',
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
    // Only Phone Number ID and Business Account ID are stored per restaurant
    // Access Token and Verify Token are shared (in .env)
    whatsapp: isPremium ? {
      phoneNumberId: restaurant.whatsappPhoneNumberId || '',
      businessAccountId: restaurant.whatsappBusinessAccountId || '',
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
          // Allow larger size for logoUrl (base64 images can be large)
          const maxLength = field === 'logoUrl' ? 5000000 : 500; // 5MB for images
          sanitizedRestaurantUpdates[field] = restaurantUpdates[field].trim().slice(0, maxLength);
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

      // Only Phone Number ID and Business Account ID are stored per restaurant
      if (whatsappUpdates.phoneNumberId !== undefined) {
        const newPhoneNumberId = whatsappUpdates.phoneNumberId?.trim() || null;

        // Check if this Phone Number ID is already used by another restaurant
        if (newPhoneNumberId) {
          const existingRestaurant = await prisma.restaurant.findFirst({
            where: {
              whatsappPhoneNumberId: newPhoneNumberId,
              NOT: { id: restaurantId },
            },
          });

          if (existingRestaurant) {
            throw new AppError('Ce Phone Number ID est déjà utilisé par un autre restaurant', 400);
          }
        }

        whatsappData.whatsappPhoneNumberId = newPhoneNumberId;
      }
      if (whatsappUpdates.businessAccountId !== undefined) {
        whatsappData.whatsappBusinessAccountId = whatsappUpdates.businessAccountId?.trim() || null;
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
