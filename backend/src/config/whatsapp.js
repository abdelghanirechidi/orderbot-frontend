const axios = require('axios');

const WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0';

// Default config (fallback for single-tenant mode)
const whatsappConfig = {
  accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  verifyToken: process.env.WHATSAPP_VERIFY_TOKEN,
  businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
};

// Create API call with dynamic token
const createWhatsAppRequest = (phoneNumberId, accessToken) => {
  const token = accessToken || whatsappConfig.accessToken;
  const numberId = phoneNumberId || whatsappConfig.phoneNumberId;

  return axios.create({
    baseURL: `${WHATSAPP_API_URL}/${numberId}`,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
};

// Send text message (multi-tenant ready)
const sendTextMessage = async (to, text, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);
    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'text',
      text: { body: text },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send message error:', error.response?.data || error.message);
    throw error;
  }
};

// Send interactive list message (multi-tenant ready)
const sendListMessage = async (to, header, body, buttonText, sections, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);
    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'interactive',
      interactive: {
        type: 'list',
        header: { type: 'text', text: header },
        body: { text: body },
        action: {
          button: buttonText,
          sections: sections,
        },
      },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send list error:', error.response?.data || error.message);
    throw error;
  }
};

// Send interactive button message (multi-tenant ready)
const sendButtonMessage = async (to, body, buttons, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);
    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'interactive',
      interactive: {
        type: 'button',
        body: { text: body },
        action: {
          buttons: buttons.map((btn, index) => ({
            type: 'reply',
            reply: {
              id: btn.id || `btn_${index}`,
              title: btn.title.substring(0, 20),
            },
          })),
        },
      },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send button error:', error.response?.data || error.message);
    throw error;
  }
};

// Send product message (single product with image)
const sendProductMessage = async (to, catalogId, productRetailerId, body = '', footer = '', phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);
    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'interactive',
      interactive: {
        type: 'product',
        body: body ? { text: body } : undefined,
        footer: footer ? { text: footer } : undefined,
        action: {
          catalog_id: catalogId,
          product_retailer_id: productRetailerId,
        },
      },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send product error:', error.response?.data || error.message);
    throw error;
  }
};

// Send product list message (multiple products with images)
const sendProductListMessage = async (to, catalogId, header, body, buttonText, sections, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);
    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'interactive',
      interactive: {
        type: 'product_list',
        header: { type: 'text', text: header },
        body: { text: body },
        action: {
          catalog_id: catalogId,
          button: buttonText,
          sections: sections,
        },
      },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send product list error:', error.response?.data || error.message);
    throw error;
  }
};

// Send image message (for fallback if catalog not available)
const sendImageMessage = async (to, imageUrl, caption = '', phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);
    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'image',
      image: {
        link: imageUrl,
        caption: caption,
      },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send image error:', error.response?.data || error.message);
    throw error;
  }
};

// Mark message as read (multi-tenant ready)
const markAsRead = async (messageId, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);
    await api.post('/messages', {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId,
    });
  } catch (error) {
    console.error('WhatsApp mark as read error:', error.response?.data || error.message);
  }
};

module.exports = {
  whatsappConfig,
  sendTextMessage,
  sendListMessage,
  sendButtonMessage,
  sendProductMessage,
  sendProductListMessage,
  sendImageMessage,
  markAsRead,
};
