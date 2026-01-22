const Stripe = require('stripe');
const prisma = require('../config/database');

// Initialiser Stripe seulement si la clé est présente
let stripe = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
} else {
  console.warn('⚠️  STRIPE_SECRET_KEY non définie - Stripe désactivé');
}

// Prix Stripe par plan (à configurer dans le dashboard Stripe)
const STRIPE_PRICES = {
  BASIC: process.env.STRIPE_PRICE_BASIC,
  PRO: process.env.STRIPE_PRICE_PRO,
  ULTRA: process.env.STRIPE_PRICE_ULTRA,
};

/**
 * Créer une session Checkout Stripe pour l'abonnement
 */
const createCheckoutSession = async (restaurantId, planCode, customerEmail) => {
  if (!stripe) {
    throw new Error('Stripe non configuré. Veuillez contacter le support.');
  }

  const priceId = STRIPE_PRICES[planCode];

  if (!priceId) {
    throw new Error(`Prix Stripe non configuré pour le plan ${planCode}`);
  }

  // Récupérer ou créer le client Stripe
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: { subscription: true },
  });

  let stripeCustomerId = restaurant.stripeCustomerId;

  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      email: customerEmail,
      metadata: {
        restaurantId,
        restaurantName: restaurant.name,
      },
    });
    stripeCustomerId = customer.id;

    // Sauvegarder l'ID client Stripe
    await prisma.restaurant.update({
      where: { id: restaurantId },
      data: { stripeCustomerId },
    });
  }

  // Créer la session Checkout
  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: `${process.env.DASHBOARD_URL}/app/dashboard?payment=success`,
    cancel_url: `${process.env.DASHBOARD_URL}/app/settings?payment=cancelled`,
    metadata: {
      restaurantId,
      planCode,
    },
    subscription_data: {
      metadata: {
        restaurantId,
        planCode,
      },
    },
    allow_promotion_codes: true,
  });

  return {
    sessionId: session.id,
    url: session.url,
  };
};

/**
 * Créer un portail client Stripe pour gérer l'abonnement
 */
const createCustomerPortalSession = async (restaurantId) => {
  if (!stripe) {
    throw new Error('Stripe non configuré. Veuillez contacter le support.');
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
  });

  if (!restaurant.stripeCustomerId) {
    throw new Error('Aucun client Stripe associé');
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: restaurant.stripeCustomerId,
    return_url: `${process.env.DASHBOARD_URL}/app/settings`,
  });

  return {
    url: session.url,
  };
};

/**
 * Gérer les événements webhook Stripe
 */
const handleWebhookEvent = async (event) => {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      await handleCheckoutComplete(session);
      break;
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = event.data.object;
      await handleSubscriptionUpdate(subscription);
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      await handleSubscriptionCancelled(subscription);
      break;
    }

    case 'invoice.paid': {
      const invoice = event.data.object;
      await handleInvoicePaid(invoice);
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object;
      await handlePaymentFailed(invoice);
      break;
    }

    default:
      console.log(`Événement Stripe non géré: ${event.type}`);
  }
};

/**
 * Gérer la fin du checkout
 */
const handleCheckoutComplete = async (session) => {
  const { restaurantId, planCode } = session.metadata;

  if (!restaurantId) return;

  // Récupérer le plan
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { code: planCode },
  });

  if (!plan) return;

  // Mettre à jour l'abonnement
  await prisma.subscription.upsert({
    where: { restaurantId },
    update: {
      planId: plan.id,
      status: 'ACTIVE',
      stripeSubscriptionId: session.subscription,
    },
    create: {
      restaurantId,
      planId: plan.id,
      status: 'ACTIVE',
      stripeSubscriptionId: session.subscription,
    },
  });

  console.log(`Abonnement activé pour restaurant ${restaurantId}: ${planCode}`);
};

/**
 * Gérer les mises à jour d'abonnement
 */
const handleSubscriptionUpdate = async (subscription) => {
  const restaurantId = subscription.metadata?.restaurantId;
  if (!restaurantId) return;

  // Déterminer le statut
  let status = 'ACTIVE';
  if (subscription.status === 'past_due') status = 'PAST_DUE';
  if (subscription.status === 'canceled') status = 'CANCELLED';
  if (subscription.status === 'unpaid') status = 'EXPIRED';
  if (subscription.status === 'trialing') status = 'TRIAL';

  // Récupérer le plan depuis le prix
  const priceId = subscription.items.data[0]?.price?.id;
  let planCode = 'BASIC';

  if (priceId === STRIPE_PRICES.PRO) planCode = 'PRO';
  else if (priceId === STRIPE_PRICES.ULTRA) planCode = 'ULTRA';

  const plan = await prisma.subscriptionPlan.findUnique({
    where: { code: planCode },
  });

  if (plan) {
    await prisma.subscription.update({
      where: { restaurantId },
      data: {
        planId: plan.id,
        status,
        endDate: subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000)
          : null,
      },
    });
  }
};

/**
 * Gérer l'annulation d'abonnement
 */
const handleSubscriptionCancelled = async (subscription) => {
  const restaurantId = subscription.metadata?.restaurantId;
  if (!restaurantId) return;

  // Rétrograder vers le plan Basique
  const basicPlan = await prisma.subscriptionPlan.findUnique({
    where: { code: 'BASIC' },
  });

  if (basicPlan) {
    await prisma.subscription.update({
      where: { restaurantId },
      data: {
        planId: basicPlan.id,
        status: 'CANCELLED',
        endDate: new Date(),
      },
    });
  }

  console.log(`Abonnement annulé pour restaurant ${restaurantId}`);
};

/**
 * Gérer le paiement réussi
 */
const handleInvoicePaid = async (invoice) => {
  const subscriptionId = invoice.subscription;
  if (!subscriptionId) return;

  const subscription = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId: subscriptionId },
  });

  if (subscription) {
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'ACTIVE' },
    });
  }
};

/**
 * Gérer l'échec de paiement
 */
const handlePaymentFailed = async (invoice) => {
  const subscriptionId = invoice.subscription;
  if (!subscriptionId) return;

  const subscription = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId: subscriptionId },
  });

  if (subscription) {
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'PAST_DUE' },
    });

    // TODO: Envoyer un email d'alerte au restaurant
  }
};

/**
 * Annuler un abonnement Stripe
 */
const cancelSubscription = async (restaurantId) => {
  if (!stripe) {
    throw new Error('Stripe non configuré. Veuillez contacter le support.');
  }

  const subscription = await prisma.subscription.findUnique({
    where: { restaurantId },
  });

  if (!subscription?.stripeSubscriptionId) {
    throw new Error('Aucun abonnement Stripe trouvé');
  }

  await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
    cancel_at_period_end: true,
  });

  return { message: 'Abonnement sera annulé à la fin de la période' };
};

/**
 * Changer de plan (upgrade/downgrade)
 */
const changePlan = async (restaurantId, newPlanCode) => {
  if (!stripe) {
    throw new Error('Stripe non configuré. Veuillez contacter le support.');
  }

  const subscription = await prisma.subscription.findUnique({
    where: { restaurantId },
  });

  if (!subscription?.stripeSubscriptionId) {
    // Pas d'abonnement Stripe, créer un nouveau checkout
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: { users: true },
    });

    return createCheckoutSession(
      restaurantId,
      newPlanCode,
      restaurant.users[0]?.email || restaurant.email
    );
  }

  // Mettre à jour l'abonnement existant
  const newPriceId = STRIPE_PRICES[newPlanCode];

  if (!newPriceId) {
    throw new Error(`Prix Stripe non configuré pour le plan ${newPlanCode}`);
  }

  const stripeSubscription = await stripe.subscriptions.retrieve(
    subscription.stripeSubscriptionId
  );

  await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
    items: [
      {
        id: stripeSubscription.items.data[0].id,
        price: newPriceId,
      },
    ],
    proration_behavior: 'always_invoice', // Facturer/créditer la différence
    metadata: {
      restaurantId,
      planCode: newPlanCode,
    },
  });

  // Mettre à jour en base
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { code: newPlanCode },
  });

  await prisma.subscription.update({
    where: { restaurantId },
    data: { planId: plan.id },
  });

  return { message: `Plan changé vers ${newPlanCode}` };
};

module.exports = {
  createCheckoutSession,
  createCustomerPortalSession,
  handleWebhookEvent,
  cancelSubscription,
  changePlan,
  stripe,
};
