const authService = require('../services/authService');
const subscriptionService = require('../services/subscriptionService');
const { AppError } = require('../middleware/errorHandler');

const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const result = await authService.login(email, password);
    res.json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const { restaurant, ...user } = req.user;

    // Récupérer les infos d'abonnement
    const subscription = await subscriptionService.getSubscriptionInfo(user.restaurantId);

    // Vérifier la validité de l'abonnement
    const subscriptionValidity = await subscriptionService.isSubscriptionValid(user.restaurantId);

    res.json({
      status: 'success',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        restaurantId: user.restaurantId,
        emailVerified: user.emailVerified || false,
        language: user.language || 'fr',
        avatarData: user.avatarData || null,
      },
      restaurant,
      subscription: {
        ...subscription,
        isValid: subscriptionValidity.isValid,
        validityReason: subscriptionValidity.reason,
        validityMessage: subscriptionValidity.message,
        trialDaysRemaining: subscriptionValidity.trialDaysRemaining || null,
        isTrial: subscription.status === 'TRIAL',
      },
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    // For JWT, logout is handled client-side by removing the token
    // Here we could blacklist the token if needed
    res.json({
      status: 'success',
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  logout,
};
