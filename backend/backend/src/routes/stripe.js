const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const stripeService = require('../services/stripeService');

// Créer une session Checkout
router.post('/create-checkout-session', authenticateToken, async (req, res, next) => {
  try {
    const { planCode } = req.body;
    const restaurantId = req.user.restaurantId;
    const customerEmail = req.user.email;

    if (!planCode) {
      return res.status(400).json({ error: 'Plan code requis' });
    }

    const session = await stripeService.createCheckoutSession(
      restaurantId,
      planCode,
      customerEmail
    );

    res.json(session);
  } catch (error) {
    next(error);
  }
});

// Créer une session portail client
router.post('/create-portal-session', authenticateToken, async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId;
    const session = await stripeService.createCustomerPortalSession(restaurantId);
    res.json(session);
  } catch (error) {
    next(error);
  }
});

// Changer de plan
router.post('/change-plan', authenticateToken, async (req, res, next) => {
  try {
    const { planCode } = req.body;
    const restaurantId = req.user.restaurantId;

    if (!planCode) {
      return res.status(400).json({ error: 'Plan code requis' });
    }

    const result = await stripeService.changePlan(restaurantId, planCode);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Annuler l'abonnement
router.post('/cancel-subscription', authenticateToken, async (req, res, next) => {
  try {
    const restaurantId = req.user.restaurantId;
    const result = await stripeService.cancelSubscription(restaurantId);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Webhook Stripe (pas d'auth JWT, vérifié par signature Stripe)
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
      event = stripeService.stripe.webhooks.constructEvent(
        req.body,
        sig,
        endpointSecret
      );
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      await stripeService.handleWebhookEvent(event);
      res.json({ received: true });
    } catch (error) {
      console.error('Webhook handler error:', error);
      res.status(500).json({ error: 'Webhook handler failed' });
    }
  }
);

module.exports = router;
