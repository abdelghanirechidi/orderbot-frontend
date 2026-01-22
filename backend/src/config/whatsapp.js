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

// Send image message (multi-tenant ready)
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

// Send interactive image with buttons (product card style)
const sendProductCard = async (to, imageUrl, title, description, price, buttons, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);

    // WhatsApp doesn't support image + buttons directly
    // So we send an image first, then buttons
    // Or use interactive message with header image
    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'interactive',
      interactive: {
        type: 'button',
        header: {
          type: 'image',
          image: { link: imageUrl },
        },
        body: {
          text: `*${title}*\n\n${description}\n\n💰 *${price.toFixed(2)}€*`,
        },
        action: {
          buttons: buttons.slice(0, 3).map((btn, index) => ({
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
    console.error('WhatsApp send product card error:', error.response?.data || error.message);
    throw error;
  }
};

// Send catalog-style message with multiple products as a list
const sendCatalogList = async (to, header, body, categories, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);

    // Convert categories with items to sections format
    const sections = categories.map(cat => ({
      title: cat.name.substring(0, 24),
      rows: cat.items.slice(0, 10).map(item => ({
        id: `item_${item.id}`,
        title: item.name.substring(0, 24),
        description: `${item.price.toFixed(2)}€${item.description ? ' - ' + item.description.substring(0, 48) : ''}`,
      })),
    })).slice(0, 10); // Max 10 sections

    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'interactive',
      interactive: {
        type: 'list',
        header: { type: 'text', text: header },
        body: { text: body },
        footer: { text: 'Sélectionnez un article pour l\'ajouter' },
        action: {
          button: '🛒 Voir le Menu',
          sections: sections,
        },
      },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send catalog list error:', error.response?.data || error.message);
    throw error;
  }
};

// Send a carousel-like experience (multiple images with captions)
const sendMenuCarousel = async (to, items, phoneNumberId = null, accessToken = null) => {
  const results = [];

  // Send each item as an image with caption (max 5 to avoid spam)
  for (const item of items.slice(0, 5)) {
    if (item.imageUrl) {
      try {
        const result = await sendImageMessage(
          to,
          item.imageUrl,
          `*${item.name}*\n${item.description || ''}\n\n💰 *${item.price.toFixed(2)}€*\n\n📝 Tapez "${item.number}" pour commander`,
          phoneNumberId,
          accessToken
        );
        results.push(result);
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Failed to send image for ${item.name}:`, error.message);
      }
    }
  }

  return results;
};

// Send category selection buttons
const sendCategoryButtons = async (to, categories, phoneNumberId = null, accessToken = null) => {
  try {
    const api = createWhatsAppRequest(phoneNumberId, accessToken);

    // Use list message for categories (better UX than buttons for many categories)
    const sections = [{
      title: 'Catégories',
      rows: categories.slice(0, 10).map(cat => ({
        id: `cat_${cat.id}`,
        title: cat.name.substring(0, 24),
        description: cat.description?.substring(0, 72) || `${cat.itemCount || 0} articles`,
      })),
    }];

    const response = await api.post('/messages', {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/\D/g, ''),
      type: 'interactive',
      interactive: {
        type: 'list',
        header: { type: 'text', text: '🍽️ Notre Menu' },
        body: { text: 'Choisissez une catégorie pour voir nos produits.' },
        action: {
          button: '📋 Catégories',
          sections: sections,
        },
      },
    });
    return response.data;
  } catch (error) {
    console.error('WhatsApp send category buttons error:', error.response?.data || error.message);
    throw error;
  }
};

module.exports = {
  whatsappConfig,
  sendTextMessage,
  sendListMessage,
  sendButtonMessage,
  sendImageMessage,
  sendProductCard,
  sendCatalogList,
  sendMenuCarousel,
  sendCategoryButtons,
  markAsRead,
};
