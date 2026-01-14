const bcrypt = require('bcrypt');
const Joi = require('joi');
const prisma = require('../config/database');
const { generateToken } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const stripeService = require('./stripeService');

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().min(2).max(50),
  lastName: Joi.string().min(2).max(50),
  restaurantName: Joi.string().min(2).max(100).required(),
  phone: Joi.string(),
  planCode: Joi.string().valid('BASIC', 'PRO', 'ULTRA').default('BASIC'),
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
        welcomeMessage: `Bienvenue chez ${restaurantName}! Tapez "menu" pour voir notre carte.`,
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

    // Créer l'abonnement avec le plan choisi
    const plan = await tx.subscriptionPlan.findUnique({
      where: { code: planCode },
    });

    if (plan) {
      await tx.subscription.create({
        data: {
          restaurantId: restaurant.id,
          planId: plan.id,
          // Statut PENDING jusqu'au paiement Stripe (sauf BASIC qui est gratuit pour démarrer)
          status: planCode === 'BASIC' ? 'ACTIVE' : 'PENDING',
        },
      });
    }

    return { user, restaurant, planCode };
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
  // First, check if it's a super admin
  const superAdmin = await prisma.superAdmin.findUnique({
    where: { email },
  });

  if (superAdmin) {
    // Verify super admin password
    const isValidPassword = await bcrypt.compare(password, superAdmin.password);
    if (!isValidPassword) {
      throw new AppError('Invalid email or password', 401);
    }

    if (!superAdmin.isActive) {
      throw new AppError('Account is deactivated', 401);
    }

    // Update last login
    await prisma.superAdmin.update({
      where: { id: superAdmin.id },
      data: { lastLogin: new Date() },
    });

    // Generate token with superadmin role
    const token = generateToken(superAdmin.id, 'superadmin');

    return {
      token,
      user: {
        id: superAdmin.id,
        email: superAdmin.email,
        firstName: superAdmin.name,
        lastName: '',
        role: 'superadmin',
        restaurantId: null,
      },
      restaurant: null,
      isSuperAdmin: true,
    };
  }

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
