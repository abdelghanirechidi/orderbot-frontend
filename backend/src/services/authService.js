const bcrypt = require('bcrypt');
const Joi = require('joi');
const prisma = require('../config/database');
const { generateToken } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const stripeService = require('./stripeService');

// Password complexity validation
const passwordComplexity = (value, helpers) => {
  if (value.length < 8) {
    return helpers.error('password.min');
  }
  if (!/[A-Z]/.test(value)) {
    return helpers.error('password.uppercase');
  }
  if (!/[a-z]/.test(value)) {
    return helpers.error('password.lowercase');
  }
  if (!/[0-9]/.test(value)) {
    return helpers.error('password.number');
  }
  return value;
};

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).custom(passwordComplexity).required().messages({
    'password.min': 'Le mot de passe doit contenir au moins 8 caractères',
    'password.uppercase': 'Le mot de passe doit contenir au moins une majuscule',
    'password.lowercase': 'Le mot de passe doit contenir au moins une minuscule',
    'password.number': 'Le mot de passe doit contenir au moins un chiffre',
  }),
  firstName: Joi.string().min(2).max(50),
  lastName: Joi.string().min(2).max(50),
  restaurantName: Joi.string().min(2).max(100).required(),
  phone: Joi.string().allow('').optional(),
  planCode: Joi.string().valid('BASIC', 'PRO', 'ULTRA').allow('').optional(),
});

const register = async (data) => {
  // Validate input
  const { error, value } = registerSchema.validate(data);
  if (error) {
    throw new AppError(error.details[0].message, 400);
  }

  const { email, password, firstName, lastName, restaurantName, phone, planCode } = value;

  // Check if email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new AppError('Email already registered', 400);
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create restaurant, user, and default settings in transaction
  const result = await prisma.$transaction(async (tx) => {
    // Create restaurant
    const restaurant = await tx.restaurant.create({
      data: {
        name: restaurantName,
        phone,
      },
    });

    // Create user
    const user = await tx.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        restaurantId: restaurant.id,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        restaurantId: true,
      },
    });

    // Create default settings
    await tx.restaurantSettings.create({
      data: {
        restaurantId: restaurant.id,
        openingHours: JSON.stringify({
          monday: { open: '11:00', close: '22:00', isOpen: true },
          tuesday: { open: '11:00', close: '22:00', isOpen: true },
          wednesday: { open: '11:00', close: '22:00', isOpen: true },
          thursday: { open: '11:00', close: '22:00', isOpen: true },
          friday: { open: '11:00', close: '23:00', isOpen: true },
          saturday: { open: '11:00', close: '23:00', isOpen: true },
          sunday: { open: '11:00', close: '22:00', isOpen: true },
        }),
        // Note: welcomeMessage is handled by initialHandler.js with default message
      },
    });

    // Create default categories
    const defaultCategories = [
      { name: 'Plats', displayOrder: 1 },
      { name: 'Boissons', displayOrder: 2 },
      { name: 'Desserts', displayOrder: 3 },
    ];

    for (const cat of defaultCategories) {
      await tx.category.create({
        data: {
          ...cat,
          restaurantId: restaurant.id,
        },
      });
    }

    // Créer l'abonnement - essai gratuit BASIC par défaut si pas de plan choisi
    // Si l'utilisateur ne choisit pas de plan, il obtient un essai gratuit BASIC de 7 jours
    const effectivePlanCode = planCode || 'BASIC';
    const plan = await tx.subscriptionPlan.findUnique({
      where: { code: effectivePlanCode },
    });

    if (plan) {
      // Toujours démarrer avec un essai gratuit de 7 jours pour BASIC
      // Pour les autres plans: PENDING jusqu'au paiement
      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + 7);

      const isFreeTrial = effectivePlanCode === 'BASIC' || !planCode;

      await tx.subscription.create({
        data: {
          restaurantId: restaurant.id,
          planId: plan.id,
          status: isFreeTrial ? 'TRIAL' : 'PENDING',
          trialEndsAt: isFreeTrial ? trialEndsAt : null,
        },
      });
    }

    return { user, restaurant, planCode: effectivePlanCode };
  });

  // Generate token
  const token = generateToken(result.user.id);

  // Si le plan n'est pas BASIC, créer une session Stripe Checkout
  let checkoutUrl = null;
  if (result.planCode !== 'BASIC' && stripeService.stripe) {
    try {
      const checkoutSession = await stripeService.createCheckoutSession(
        result.restaurant.id,
        result.planCode,
        email
      );
      checkoutUrl = checkoutSession.url;
    } catch (error) {
      console.error('Erreur création session Stripe:', error);
      // On continue sans Stripe si erreur
    }
  }

  return {
    token,
    user: result.user,
    restaurant: {
      id: result.restaurant.id,
      name: result.restaurant.name,
    },
    checkoutUrl, // URL de redirection Stripe (null si BASIC ou Stripe non configuré)
  };
};

const login = async (email, password) => {
  // Login is only for regular users (restaurant admins)
  // Super admins use /api/admin/login with username instead of email

  // Find regular user
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      restaurant: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  // Check password
  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    throw new AppError('Invalid email or password', 401);
  }

  // Check if user is active
  if (!user.isActive) {
    throw new AppError('Account is deactivated', 401);
  }

  // Generate token
  const token = generateToken(user.id);

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      restaurantId: user.restaurantId,
    },
    restaurant: user.restaurant,
    isSuperAdmin: false,
  };
};

module.exports = {
  register,
  login,
};
