const prisma = require('../config/database');

// Features par plan
const PLAN_FEATURES = {
  BASIC: {
    // Fonctionnalités de base
    manualOrders: true,        // Numérisation des commandes manuelles
    menuManagement: true,      // Création et gestion du menu
    basicDashboard: true,      // Tableau de bord simple
    orderHistory: true,        // Historique des commandes
    emailSupport: true,        // Support par email

    // Fonctionnalités non incluses
    whatsappOrders: false,     // Commandes via WhatsApp
    advancedStats: false,      // Statistiques avancées
    priorityMaintenance: false, // Maintenance prioritaire
    dedicatedMaintenance: false, // Service de maintenance dédié
    earlyAccess: false,        // Accès en avant-première
    customConfig: false,       // Configuration sur mesure
    personalTraining: false,   // Formation personnalisée
    phoneSupport: false,       // Support téléphonique 7j/7
    customIntegrations: false, // Intégrations sur demande
    realtimeNotifications: false, // Notifications en temps réel
  },
  PRO: {
    // Fonctionnalités Basique
    manualOrders: true,
    menuManagement: true,
    basicDashboard: true,
    orderHistory: true,
    emailSupport: true,

    // Fonctionnalités Pro
    whatsappOrders: true,      // Commandes via WhatsApp
    customChatbot: true,       // Chatbot personnalisé
    advancedStats: true,       // Statistiques détaillées
    realtimeNotifications: true, // Notifications en temps réel
    prioritySupport: true,     // Support prioritaire

    // Fonctionnalités non incluses
    dedicatedMaintenance: false,
    earlyAccess: false,
    customConfig: false,
    personalTraining: false,
    phoneSupport: false,
    customIntegrations: false,
  },
  ULTRA: {
    // Toutes les fonctionnalités
    manualOrders: true,
    menuManagement: true,
    basicDashboard: true,
    orderHistory: true,
    emailSupport: true,
    whatsappOrders: true,
    customChatbot: true,
    advancedStats: true,
    realtimeNotifications: true,
    prioritySupport: true,

    // Fonctionnalités Ultra exclusives
    dedicatedMaintenance: true, // Service de maintenance dédié
    earlyAccess: true,          // Nouvelles fonctionnalités en avant-première
    customConfig: true,         // Configuration sur mesure
    personalTraining: true,     // Formation personnalisée
    phoneSupport: true,         // Support téléphonique 7j/7
    customIntegrations: true,   // Intégrations sur demande
  },
};

// Limites par plan
const PLAN_LIMITS = {
  BASIC: {
    maxOrders: null,      // Illimité
    maxMenuItems: 100,    // 100 articles max
  },
  PRO: {
    maxOrders: null,     // Illimité
    maxMenuItems: null,   // Illimité
  },
  ULTRA: {
    maxOrders: null,     // Illimité
    maxMenuItems: null,  // Illimité
  },
};

/**
 * Obtenir l'abonnement d'un restaurant avec son plan
 */
const getSubscription = async (restaurantId) => {
  const subscription = await prisma.subscription.findUnique({
    where: { restaurantId },
    include: {
      plan: true,
    },
  });

  if (!subscription) {
    return null;
  }

  return {
    ...subscription,
    features: JSON.parse(subscription.plan.features),
  };
};

/**
 * Vérifier si un restaurant a accès à une fonctionnalité
 */
const hasFeature = async (restaurantId, featureName) => {
  const subscription = await getSubscription(restaurantId);

  if (!subscription) {
    // Pas d'abonnement = plan Basique par défaut
    return PLAN_FEATURES.BASIC[featureName] || false;
  }

  if (subscription.status !== 'ACTIVE' && subscription.status !== 'TRIAL') {
    return false;
  }

  return subscription.features[featureName] || false;
};

/**
 * Obtenir toutes les fonctionnalités d'un restaurant
 */
const getFeatures = async (restaurantId) => {
  const subscription = await getSubscription(restaurantId);

  if (!subscription) {
    return PLAN_FEATURES.BASIC;
  }

  if (subscription.status !== 'ACTIVE' && subscription.status !== 'TRIAL') {
    return PLAN_FEATURES.BASIC;
  }

  return subscription.features;
};

/**
 * Obtenir les limites d'un restaurant
 */
const getLimits = async (restaurantId) => {
  const subscription = await getSubscription(restaurantId);

  if (!subscription) {
    return PLAN_LIMITS.BASIC;
  }

  return {
    maxOrders: subscription.plan.maxOrders,
    maxMenuItems: subscription.plan.maxMenuItems,
  };
};

/**
 * Vérifier si le restaurant a atteint sa limite de commandes
 */
const checkOrderLimit = async (restaurantId) => {
  const limits = await getLimits(restaurantId);

  if (limits.maxOrders === null) {
    return { allowed: true, remaining: null };
  }

  // Compter les commandes du mois en cours
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const orderCount = await prisma.order.count({
    where: {
      restaurantId,
      createdAt: {
        gte: startOfMonth,
      },
    },
  });

  const remaining = limits.maxOrders - orderCount;

  return {
    allowed: remaining > 0,
    remaining: Math.max(0, remaining),
    limit: limits.maxOrders,
    used: orderCount,
  };
};

/**
 * Vérifier si le restaurant peut ajouter un article au menu
 */
const checkMenuItemLimit = async (restaurantId) => {
  const limits = await getLimits(restaurantId);

  if (limits.maxMenuItems === null) {
    return { allowed: true, remaining: null };
  }

  const menuItemCount = await prisma.menuItem.count({
    where: { restaurantId },
  });

  const remaining = limits.maxMenuItems - menuItemCount;

  return {
    allowed: remaining > 0,
    remaining: Math.max(0, remaining),
    limit: limits.maxMenuItems,
    used: menuItemCount,
  };
};

/**
 * Attribuer un plan à un restaurant
 */
const assignPlan = async (restaurantId, planCode) => {
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { code: planCode },
  });

  if (!plan) {
    throw new Error(`Plan ${planCode} not found`);
  }

  // Vérifier si le restaurant a déjà un abonnement
  const existingSubscription = await prisma.subscription.findUnique({
    where: { restaurantId },
  });

  if (existingSubscription) {
    // Mettre à jour l'abonnement existant
    return prisma.subscription.update({
      where: { restaurantId },
      data: {
        planId: plan.id,
        status: 'ACTIVE',
      },
      include: { plan: true },
    });
  }

  // Créer un nouvel abonnement
  return prisma.subscription.create({
    data: {
      restaurantId,
      planId: plan.id,
      status: 'ACTIVE',
    },
    include: { plan: true },
  });
};

/**
 * Obtenir tous les plans disponibles
 */
const getPlans = async () => {
  const plans = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { price: 'asc' },
  });

  return plans.map((plan) => ({
    ...plan,
    features: JSON.parse(plan.features),
  }));
};

/**
 * Obtenir les informations complètes d'abonnement pour le frontend
 */
const getSubscriptionInfo = async (restaurantId) => {
  const subscription = await getSubscription(restaurantId);
  const features = await getFeatures(restaurantId);
  const orderLimitInfo = await checkOrderLimit(restaurantId);
  const menuLimitInfo = await checkMenuItemLimit(restaurantId);

  return {
    plan: subscription?.plan || { code: 'BASIC', name: 'Basique', price: 39 },
    status: subscription?.status || 'ACTIVE',
    features,
    limits: {
      orders: orderLimitInfo,
      menuItems: menuLimitInfo,
    },
  };
};

/**
 * Vérifier si l'abonnement est actif et payé
 * Retourne { isValid, reason }
 */
const isSubscriptionValid = async (restaurantId) => {
  const subscription = await prisma.subscription.findUnique({
    where: { restaurantId },
    include: { plan: true },
  });

  // Pas d'abonnement = problème
  if (!subscription) {
    return {
      isValid: false,
      reason: 'NO_SUBSCRIPTION',
      message: 'Aucun abonnement trouvé',
    };
  }

  // Statut PENDING = pas encore payé
  if (subscription.status === 'PENDING') {
    return {
      isValid: false,
      reason: 'PAYMENT_REQUIRED',
      message: 'Paiement requis pour activer votre abonnement',
    };
  }

  // Statut CANCELLED ou EXPIRED
  if (subscription.status === 'CANCELLED') {
    return {
      isValid: false,
      reason: 'SUBSCRIPTION_CANCELLED',
      message: 'Votre abonnement a été annulé',
    };
  }

  if (subscription.status === 'EXPIRED') {
    return {
      isValid: false,
      reason: 'SUBSCRIPTION_EXPIRED',
      message: 'Votre abonnement a expiré',
    };
  }

  // Statut PAST_DUE = paiement en retard
  if (subscription.status === 'PAST_DUE') {
    return {
      isValid: false,
      reason: 'PAYMENT_PAST_DUE',
      message: 'Votre paiement est en retard',
    };
  }

  // Vérifier si l'abonnement a expiré (endDate)
  if (subscription.endDate && new Date() > new Date(subscription.endDate)) {
    // Mettre à jour le statut en DB
    await prisma.subscription.update({
      where: { restaurantId },
      data: { status: 'EXPIRED' },
    });

    return {
      isValid: false,
      reason: 'SUBSCRIPTION_EXPIRED',
      message: 'Votre abonnement a expiré',
    };
  }

  // Statut ACTIVE = abonnement payé et valide
  if (subscription.status === 'ACTIVE') {
    return {
      isValid: true,
      reason: null,
      subscription,
    };
  }

  // Statut TRIAL = période d'essai, vérifier si elle n'est pas expirée
  if (subscription.status === 'TRIAL') {
    if (subscription.trialEndsAt && new Date() > new Date(subscription.trialEndsAt)) {
      // Période d'essai expirée, mettre à jour le statut
      await prisma.subscription.update({
        where: { restaurantId },
        data: { status: 'EXPIRED' },
      });

      return {
        isValid: false,
        reason: 'TRIAL_EXPIRED',
        message: 'Votre période d\'essai de 7 jours est terminée. Choisissez un forfait pour continuer.',
      };
    }

    // Période d'essai encore valide
    return {
      isValid: true,
      reason: null,
      subscription,
      trialDaysRemaining: Math.ceil((new Date(subscription.trialEndsAt) - new Date()) / (1000 * 60 * 60 * 24)),
    };
  }

  // Statut inconnu
  return {
    isValid: false,
    reason: 'UNKNOWN_STATUS',
    message: 'Statut d\'abonnement inconnu',
  };
};

module.exports = {
  PLAN_FEATURES,
  PLAN_LIMITS,
  getSubscription,
  hasFeature,
  getFeatures,
  getLimits,
  checkOrderLimit,
  checkMenuItemLimit,
  assignPlan,
  getPlans,
  getSubscriptionInfo,
  isSubscriptionValid,
};
