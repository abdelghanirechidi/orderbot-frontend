const prisma = require('../config/database');

// Check if phone is blacklisted
const isPhoneBlacklisted = async (phone, restaurantId) => {
  const normalizedPhone = phone.replace(/[\s\-\(\)\.]/g, '');

  const blacklisted = await prisma.blacklistedPhone.findUnique({
    where: {
      phone_restaurantId: {
        phone: normalizedPhone,
        restaurantId,
      },
    },
  });

  return blacklisted !== null;
};

// Check if order is suspicious and return reasons
const checkOrderSuspicious = async (cart, restaurantId) => {
  const suspiciousReasons = [];

  // Get restaurant settings
  const settings = await prisma.restaurantSettings.findUnique({
    where: { restaurantId },
  });

  const threshold = settings?.suspiciousOrderThreshold || 200;
  const maxItemQuantity = settings?.maxItemQuantity || 20;

  // Calculate total
  let total = 0;
  for (const item of cart) {
    total += item.price * item.quantity;

    // Check individual item quantity
    if (item.quantity > maxItemQuantity) {
      suspiciousReasons.push(`Quantité élevée: ${item.quantity}x ${item.name}`);
    }
  }

  // Check total amount
  if (total > threshold) {
    suspiciousReasons.push(`Montant élevé: ${total.toFixed(2)}€ (seuil: ${threshold}€)`);
  }

  // Check number of different items (could indicate bulk order)
  if (cart.length > 15) {
    suspiciousReasons.push(`Nombre d'articles élevé: ${cart.length} articles différents`);
  }

  // Check total items count
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  if (totalItems > 50) {
    suspiciousReasons.push(`Quantité totale élevée: ${totalItems} articles`);
  }

  return {
    isSuspicious: suspiciousReasons.length > 0,
    reasons: suspiciousReasons,
    total,
  };
};

// Validate order before creation
const validateOrder = async (phone, cart, restaurantId) => {
  const errors = [];
  const warnings = [];

  // Check blacklist
  const isBlacklisted = await isPhoneBlacklisted(phone, restaurantId);
  if (isBlacklisted) {
    errors.push('Ce numéro a été bloqué par le restaurant');
    return { valid: false, errors, warnings, isBlacklisted: true };
  }

  // Check suspicious
  const suspiciousCheck = await checkOrderSuspicious(cart, restaurantId);
  if (suspiciousCheck.isSuspicious) {
    warnings.push(...suspiciousCheck.reasons);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    isBlacklisted: false,
    isSuspicious: suspiciousCheck.isSuspicious,
    suspiciousReasons: suspiciousCheck.reasons,
    total: suspiciousCheck.total,
  };
};

module.exports = {
  isPhoneBlacklisted,
  checkOrderSuspicious,
  validateOrder,
};
