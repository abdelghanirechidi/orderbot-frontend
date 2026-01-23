const subscriptionService = require('../services/subscriptionService');

/**
 * Middleware pour vérifier qu'un restaurant a accès à une fonctionnalité
 * @param {string} featureName - Nom de la fonctionnalité requise
 */
const requireFeature = (featureName) => {
  return async (req, res, next) => {
    try {
      const restaurantId = req.user?.restaurantId;

      if (!restaurantId) {
        return res.status(401).json({ error: 'Non authentifié' });
      }

      const hasAccess = await subscriptionService.hasFeature(restaurantId, featureName);

      if (!hasAccess) {
        return res.status(403).json({
          error: 'Fonctionnalité non disponible',
          message: `Cette fonctionnalité nécessite un abonnement supérieur.`,
          feature: featureName,
          upgradeRequired: true,
        });
      }

      next();
    } catch (error) {
      console.error('Subscription middleware error:', error);
      res.status(500).json({ error: 'Erreur de vérification d\'abonnement' });
    }
  };
};

/**
 * Middleware pour vérifier la limite de commandes
 */
const checkOrderLimit = async (req, res, next) => {
  try {
    const restaurantId = req.user?.restaurantId;

    if (!restaurantId) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const limitInfo = await subscriptionService.checkOrderLimit(restaurantId);

    if (!limitInfo.allowed) {
      return res.status(403).json({
        error: 'Limite de commandes atteinte',
        message: `Vous avez atteint votre limite de ${limitInfo.limit} commandes par mois.`,
        limitInfo,
        upgradeRequired: true,
      });
    }

    // Ajouter les infos de limite à la requête pour usage ultérieur
    req.orderLimitInfo = limitInfo;
    next();
  } catch (error) {
    console.error('Order limit check error:', error);
    res.status(500).json({ error: 'Erreur de vérification de limite' });
  }
};

/**
 * Middleware pour vérifier la limite d'articles menu
 */
const checkMenuItemLimit = async (req, res, next) => {
  try {
    const restaurantId = req.user?.restaurantId;

    if (!restaurantId) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const limitInfo = await subscriptionService.checkMenuItemLimit(restaurantId);

    if (!limitInfo.allowed) {
      return res.status(403).json({
        error: 'Limite d\'articles atteinte',
        message: `Vous avez atteint votre limite de ${limitInfo.limit} articles dans le menu.`,
        limitInfo,
        upgradeRequired: true,
      });
    }

    req.menuLimitInfo = limitInfo;
    next();
  } catch (error) {
    console.error('Menu item limit check error:', error);
    res.status(500).json({ error: 'Erreur de vérification de limite' });
  }
};

/**
 * Middleware pour attacher les infos d'abonnement à la requête
 */
const attachSubscriptionInfo = async (req, res, next) => {
  try {
    const restaurantId = req.user?.restaurantId;

    if (restaurantId) {
      req.subscription = await subscriptionService.getSubscriptionInfo(restaurantId);
    }

    next();
  } catch (error) {
    console.error('Attach subscription info error:', error);
    next(); // Continue même en cas d'erreur
  }
};

module.exports = {
  requireFeature,
  checkOrderLimit,
  checkMenuItemLimit,
  attachSubscriptionInfo,
};
