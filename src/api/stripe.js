import client from './client';

/**
 * Créer une session Checkout Stripe
 */
export const createCheckoutSession = async (planCode) => {
  const response = await client.post('/stripe/create-checkout-session', { planCode });
  return response.data;
};

/**
 * Créer une session portail client (pour gérer l'abonnement)
 */
export const createPortalSession = async () => {
  const response = await client.post('/stripe/create-portal-session');
  return response.data;
};

/**
 * Changer de plan
 */
export const changePlan = async (planCode) => {
  const response = await client.post('/stripe/change-plan', { planCode });
  return response.data;
};

/**
 * Annuler l'abonnement
 */
export const cancelSubscription = async () => {
  const response = await client.post('/stripe/cancel-subscription');
  return response.data;
};
