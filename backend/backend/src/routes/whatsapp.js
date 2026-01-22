const express = require('express');
const router = express.Router();
const whatsappController = require('../controllers/whatsappController');

// Webhook verification (GET) - no auth required
router.get('/webhook', whatsappController.verifyWebhook);

// Receive messages (POST) - no auth required
router.post('/webhook', whatsappController.receiveMessage);

module.exports = router;
