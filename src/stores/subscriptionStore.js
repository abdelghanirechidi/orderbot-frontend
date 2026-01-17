import { create } from 'zustand';

const useSubscriptionStore = create((set, get) => ({
  plan: null,
  status: null,
  features: {},
  limits: {
    orders: { allowed: true, remaining: null },
    menuItems: { allowed: true, remaining: null },
  },
  isLoaded: false,

  // Validité de l'abonnement
  isValid: true,
  validityReason: null,
  validityMessage: null,

  // Informations période d'essai
  isTrial: false,
  trialDaysRemaining: null,

  // Initialiser depuis les données de l'API auth/me
  setSubscription: (subscriptionData) => {
    if (!subscriptionData) {
      set({
        plan: { code: 'BASIC', name: 'Basique', price: 39 },
        status: 'ACTIVE',
        features: {},
        limits: {
          orders: { allowed: true, remaining: null },
          menuItems: { allowed: true, remaining: null },
        },
        isLoaded: true,
        isValid: true,
        validityReason: null,
        validityMessage: null,
        isTrial: false,
        trialDaysRemaining: null,
      });
      return;
    }

    set({
      plan: subscriptionData.plan,
      status: subscriptionData.status,
      features: subscriptionData.features || {},
      limits: subscriptionData.limits || {
        orders: { allowed: true, remaining: null },
        menuItems: { allowed: true, remaining: null },
      },
      isLoaded: true,
      isValid: subscriptionData.isValid !== false, // Default to true if not specified
      validityReason: subscriptionData.validityReason || null,
      validityMessage: subscriptionData.validityMessage || null,
      isTrial: subscriptionData.isTrial || subscriptionData.status === 'TRIAL',
      trialDaysRemaining: subscriptionData.trialDaysRemaining || null,
    });
  },

  // Vérifier si une fonctionnalité est disponible
  hasFeature: (featureName) => {
    const { features, isValid } = get();
    if (!isValid) return false;
    return features[featureName] === true;
  },

  // Vérifier si le plan est au moins X
  isPlanAtLeast: (planCode) => {
    const { plan, isValid } = get();
    if (!isValid) return false;
    const planOrder = { BASIC: 1, PRO: 2, ULTRA: 3 };
    const currentLevel = planOrder[plan?.code] || 1;
    const requiredLevel = planOrder[planCode] || 1;
    return currentLevel >= requiredLevel;
  },

  // Obtenir le nom du plan
  getPlanName: () => {
    const { plan } = get();
    return plan?.name || 'Basique';
  },

  // Obtenir le code du plan
  getPlanCode: () => {
    const { plan } = get();
    return plan?.code || 'BASIC';
  },

  // Reset
  reset: () => {
    set({
      plan: null,
      status: null,
      features: {},
      limits: {
        orders: { allowed: true, remaining: null },
        menuItems: { allowed: true, remaining: null },
      },
      isLoaded: false,
      isValid: true,
      validityReason: null,
      validityMessage: null,
      isTrial: false,
      trialDaysRemaining: null,
    });
  },
}));

export default useSubscriptionStore;
