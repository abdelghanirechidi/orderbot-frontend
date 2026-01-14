const { whatsappConfig, markAsRead } = require('../config/whatsapp');
const prisma = require('../config/database');
const stateMachine = require('../services/chatbot/stateMachine');
const logger = require('../utils/logger');

// Verify webhook (for WhatsApp Business API setup)
const verifyWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === whatsappConfig.verifyToken) {
    logger.info('Webhook verified successfully');
    res.status(200).send(challenge);
  } else {
    logger.warn('Webhook verification failed');
    res.sendStatus(403);
  }
};

// Receive incoming messages
const receiveMessage = async (req, res, next) => {
  try {
    const body = req.body;

    // Check if this is a WhatsApp message
    if (body.object !== 'whatsapp_business_account') {
      return res.sendStatus(404);
    }

    // Process each entry
    const entries = body.entry || [];

    for (const entry of entries) {
      const changes = entry.changes || [];

      for (const change of changes) {
        if (change.field !== 'messages') continue;

        const value = change.value;
        const messages = value.messages || [];

        for (const message of messages) {
          await processMessage(message, value.metadata, req.app);
        }
      }
    }

    // Always respond with 200 OK to acknowledge receipt
    res.sendStatus(200);
  } catch (error) {
    logger.error('Error processing WhatsApp webhook:', error);
    // Still respond 200 to prevent retries
    res.sendStatus(200);
  }
};

// Process individual message
const processMessage = async (message, metadata, app) => {
  try {
    const from = message.from; // Sender phone number
    const messageId = message.id;
    const timestamp = message.timestamp;
    const phoneNumberId = metadata.phone_number_id; // WhatsApp Business phone number ID

    logger.info('Processing WhatsApp message', { from, phoneNumberId });

    // Get restaurant credentials for marking as read
    const restaurant = await prisma.restaurant.findFirst({
      where: { whatsappPhoneNumberId: phoneNumberId, isActive: true },
      select: { whatsappPhoneNumberId: true, whatsappAccessToken: true },
    });

    // Mark message as read with correct credentials
    await markAsRead(
      messageId,
      restaurant?.whatsappPhoneNumberId || phoneNumberId,
      restaurant?.whatsappAccessToken
    );

    // Extract message content based on type
    let text = '';
    let interactiveData = null;

    switch (message.type) {
      case 'text':
        text = message.text?.body || '';
        break;
      case 'interactive':
        interactiveData = message.interactive;
        if (interactiveData.type === 'button_reply') {
          text = interactiveData.button_reply?.title || '';
        } else if (interactiveData.type === 'list_reply') {
          text = interactiveData.list_reply?.id || '';
        }
        break;
      default:
        logger.info(`Unsupported message type: ${message.type}`);
        return;
    }

    if (!text.trim()) {
      return;
    }

    logger.info('Received WhatsApp message', {
      from,
      phoneNumberId,
      text: text.substring(0, 50),
      type: message.type,
    });

    // Get socket service for real-time updates
    const socketService = app.get('socketService');

    // Process message through chatbot state machine (multi-tenant)
    await stateMachine.handleMessage(from, text, {
      phoneNumberId, // Pass for multi-tenant routing
      messageId,
      timestamp,
      interactiveData,
      socketService,
    });

  } catch (error) {
    logger.error('Error processing message:', error);
    throw error;
  }
};

module.exports = {
  verifyWebhook,
  receiveMessage,
};
