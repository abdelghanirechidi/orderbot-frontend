const axios = require('axios');
const prisma = require('../config/database');
const logger = require('../utils/logger');
const imageHostingService = require('./imageHostingService');

/**
 * WhatsApp Product Catalog Service
 *
 * Synchronizes menu items with WhatsApp Product Catalog
 * to enable product messages with images in chat.
 */

// Create WhatsApp API client
const createCatalogAPI = (accessToken) => {
  return axios.create({
    baseURL: 'https://graph.facebook.com/v21.0',
    headers: {
      Authorization: `Bearer ${accessToken || process.env.WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });
};

/**
 * Create or get a catalog for a restaurant
 * @param {string} restaurantId - Restaurant ID
 * @param {string} businessAccountId - WhatsApp Business Account ID
 * @param {string} accessToken - WhatsApp Access Token
 * @returns {Promise<string>} - Catalog ID
 */
const createCatalog = async (restaurantId, businessAccountId, accessToken = null) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: { settings: true },
    });

    if (!restaurant) {
      throw new Error('Restaurant not found');
    }

    // Check if catalog already exists
    if (restaurant.settings?.whatsappCatalogId) {
      return restaurant.settings.whatsappCatalogId;
    }

    const api = createCatalogAPI(accessToken);

    // Create new catalog
    const response = await api.post(`/${businessAccountId}/product_catalogs`, {
      name: `${restaurant.name} - Menu`,
    });

    const catalogId = response.data.id;

    // Save catalog ID to settings
    if (restaurant.settings) {
      await prisma.restaurantSettings.update({
        where: { id: restaurant.settings.id },
        data: { whatsappCatalogId: catalogId },
      });
    } else {
      await prisma.restaurantSettings.create({
        data: {
          restaurantId,
          whatsappCatalogId: catalogId,
        },
      });
    }

    logger.info(`Created WhatsApp catalog for restaurant ${restaurantId}: ${catalogId}`);
    return catalogId;
  } catch (error) {
    logger.error('Error creating WhatsApp catalog:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Upload image to WhatsApp and get media ID
 * @param {string} imageUrl - Image URL (can be base64 or http URL)
 * @param {string} phoneNumberId - WhatsApp Phone Number ID
 * @param {string} accessToken - WhatsApp Access Token
 * @returns {Promise<string|null>} - Media ID or null if failed
 */
const uploadImage = async (imageUrl, phoneNumberId, accessToken = null) => {
  try {
    if (!imageUrl) return null;

    const api = createCatalogAPI(accessToken);

    // If it's a base64 image, we need to convert it
    if (imageUrl.startsWith('data:image')) {
      // For base64, we need to upload as binary
      // WhatsApp expects a URL or binary upload
      // For now, we'll skip base64 and only use http URLs
      // TODO: Implement base64 to binary conversion and upload
      return null;
    }

    // If it's an HTTP URL, upload it
    if (imageUrl.startsWith('http')) {
      const response = await api.post(`/${phoneNumberId}/media`, {
        messaging_product: 'whatsapp',
        type: 'image',
        url: imageUrl,
      });

      return response.data.id;
    }

    return null;
  } catch (error) {
    logger.error('Error uploading image to WhatsApp:', error.response?.data || error.message);
    return null;
  }
};

/**
 * Sync a single menu item to WhatsApp catalog
 * @param {string} catalogId - WhatsApp Catalog ID
 * @param {object} menuItem - Menu item object
 * @param {string} phoneNumberId - WhatsApp Phone Number ID
 * @param {string} accessToken - WhatsApp Access Token
 * @returns {Promise<string>} - Product retailer ID
 */
const syncMenuItem = async (catalogId, menuItem, phoneNumberId, accessToken = null) => {
  try {
    const api = createCatalogAPI(accessToken);

    // Use menu item ID as retailer_id
    const retailerId = menuItem.id;

    // Prepare product data
    const productData = {
      retailer_id: retailerId,
      name: menuItem.name.substring(0, 100), // Max 100 chars
      price: Math.round(parseFloat(menuItem.price) * 100), // Convert to cents
      currency: 'EUR',
      availability: menuItem.isAvailable ? 'in stock' : 'out of stock',
    };

    // Add description if available
    if (menuItem.description) {
      productData.description = menuItem.description.substring(0, 9999); // Max 9999 chars
    }

    // Add image if available - convert base64 to URL if needed
    if (menuItem.imageUrl) {
      try {
        const publicImageUrl = await imageHostingService.processImageUrl(menuItem.imageUrl, menuItem.id);
        if (publicImageUrl) {
          productData.image_url = publicImageUrl;
          logger.info(`Using image URL for ${menuItem.name}: ${publicImageUrl}`);
        }
      } catch (imageError) {
        logger.warn(`Failed to process image for ${menuItem.name}:`, imageError.message);
        // Continue without image
      }
    }

    // Create or update product
    await api.post(`/${catalogId}/products`, productData);

    logger.info(`Synced menu item ${menuItem.name} to catalog ${catalogId}`);
    return retailerId;
  } catch (error) {
    // If product already exists, try to update it
    if (error.response?.status === 400) {
      try {
        // Get product ID first
        const getResponse = await api.get(`/${catalogId}/products`, {
          params: { retailer_id: menuItem.id },
        });

        if (getResponse.data.data && getResponse.data.data.length > 0) {
          const productId = getResponse.data.data[0].id;

          // Update existing product
          const productData = {
            name: menuItem.name.substring(0, 100),
            price: Math.round(parseFloat(menuItem.price) * 100),
            currency: 'EUR',
            availability: menuItem.isAvailable ? 'in stock' : 'out of stock',
          };

          if (menuItem.description) {
            productData.description = menuItem.description.substring(0, 9999);
          }

          // Add image if available - convert base64 to URL if needed
          if (menuItem.imageUrl) {
            try {
              const publicImageUrl = await imageHostingService.processImageUrl(menuItem.imageUrl, menuItem.id);
              if (publicImageUrl) {
                productData.image_url = publicImageUrl;
              }
            } catch (imageError) {
              logger.warn(`Failed to process image for ${menuItem.name}:`, imageError.message);
            }
          }

          await api.post(`/${productId}`, productData);
          logger.info(`Updated menu item ${menuItem.name} in catalog ${catalogId}`);
          return menuItem.id;
        }
      } catch (updateError) {
        logger.error('Error updating product in catalog:', updateError.response?.data || updateError.message);
      }
    }

    logger.error('Error syncing menu item to catalog:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Sync all menu items from a restaurant to WhatsApp catalog
 * @param {string} restaurantId - Restaurant ID
 * @param {string} phoneNumberId - WhatsApp Phone Number ID
 * @param {string} businessAccountId - WhatsApp Business Account ID
 * @param {string} accessToken - WhatsApp Access Token
 * @returns {Promise<object>} - Sync result with catalogId and synced count
 */
const syncAllMenuItems = async (restaurantId, phoneNumberId, businessAccountId, accessToken = null) => {
  try {
    // Get or create catalog
    const catalogId = await createCatalog(restaurantId, businessAccountId, accessToken);

    // Get all menu items
    const menuItems = await prisma.menuItem.findMany({
      where: {
        restaurantId,
      },
      include: {
        category: true,
      },
    });

    let syncedCount = 0;
    const errors = [];

    // Sync each item
    for (const item of menuItems) {
      try {
        await syncMenuItem(catalogId, item, phoneNumberId, accessToken);
        syncedCount++;
      } catch (error) {
        errors.push({ itemId: item.id, itemName: item.name, error: error.message });
      }
    }

    logger.info(`Synced ${syncedCount}/${menuItems.length} menu items to catalog ${catalogId}`);

    return {
      catalogId,
      totalItems: menuItems.length,
      syncedCount,
      errors,
    };
  } catch (error) {
    logger.error('Error syncing menu items to catalog:', error);
    throw error;
  }
};

/**
 * Delete a product from catalog
 * @param {string} catalogId - WhatsApp Catalog ID
 * @param {string} retailerId - Product retailer ID (menu item ID)
 * @param {string} accessToken - WhatsApp Access Token
 */
const deleteProduct = async (catalogId, retailerId, accessToken = null) => {
  try {
    const api = createCatalogAPI(accessToken);

    // Get product ID
    const getResponse = await api.get(`/${catalogId}/products`, {
      params: { retailer_id: retailerId },
    });

    if (getResponse.data.data && getResponse.data.data.length > 0) {
      const productId = getResponse.data.data[0].id;
      await api.delete(`/${productId}`);
      logger.info(`Deleted product ${retailerId} from catalog ${catalogId}`);
    }
  } catch (error) {
    logger.error('Error deleting product from catalog:', error.response?.data || error.message);
    throw error;
  }
};

module.exports = {
  createCatalog,
  syncMenuItem,
  syncAllMenuItems,
  deleteProduct,
  uploadImage,
};
