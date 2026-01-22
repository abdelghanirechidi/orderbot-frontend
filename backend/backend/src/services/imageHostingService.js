const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const logger = require('../utils/logger');

/**
 * Image Hosting Service
 *
 * Converts base64 images to files and provides public URLs
 * for WhatsApp Product Catalog integration
 */

// Directory for storing uploaded images
const IMAGES_DIR = path.join(__dirname, '../../public/menu-images');

// Ensure images directory exists
const ensureImagesDir = async () => {
  try {
    await fs.access(IMAGES_DIR);
  } catch {
    await fs.mkdir(IMAGES_DIR, { recursive: true });
    logger.info('Created images directory:', IMAGES_DIR);
  }
};

/**
 * Convert base64 image to file and return public URL
 * @param {string} base64Data - Base64 image data (with or without data URI prefix)
 * @param {string} itemId - Menu item ID for filename
 * @returns {Promise<string>} - Public URL of the image
 */
const convertBase64ToUrl = async (base64Data, itemId) => {
  try {
    await ensureImagesDir();

    // Extract base64 data and mime type
    let imageData = base64Data;
    let mimeType = 'image/jpeg'; // default
    let extension = 'jpg';

    // Check if it's a data URI
    if (base64Data.startsWith('data:')) {
      const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        mimeType = matches[1];
        imageData = matches[2];

        // Determine extension from mime type
        if (mimeType.includes('png')) extension = 'png';
        else if (mimeType.includes('jpeg') || mimeType.includes('jpg')) extension = 'jpg';
        else if (mimeType.includes('webp')) extension = 'webp';
        else if (mimeType.includes('gif')) extension = 'gif';
      }
    }

    // Generate unique filename using item ID and hash
    const hash = crypto.createHash('md5').update(imageData).digest('hex').substring(0, 8);
    const filename = `${itemId}-${hash}.${extension}`;
    const filepath = path.join(IMAGES_DIR, filename);

    // Check if file already exists (avoid re-writing)
    try {
      await fs.access(filepath);
      // File exists, return URL
      return getPublicUrl(filename);
    } catch {
      // File doesn't exist, create it
    }

    // Convert base64 to buffer
    const buffer = Buffer.from(imageData, 'base64');

    // Write file
    await fs.writeFile(filepath, buffer);
    logger.info(`Saved image: ${filename}`);

    // Return public URL
    return getPublicUrl(filename);
  } catch (error) {
    logger.error('Error converting base64 to URL:', error);
    throw error;
  }
};

/**
 * Get public URL for an image filename
 * @param {string} filename - Image filename
 * @returns {string} - Public URL
 */
const getPublicUrl = (filename) => {
  // Use Railway/Vercel URL in production, localhost in development
  const baseUrl = process.env.BACKEND_URL || process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : 'http://localhost:3000';

  return `${baseUrl}/images/menu/${filename}`;
};

/**
 * Delete an image file
 * @param {string} imageUrl - Public URL of the image
 */
const deleteImage = async (imageUrl) => {
  try {
    // Extract filename from URL
    const filename = path.basename(imageUrl);
    const filepath = path.join(IMAGES_DIR, filename);

    await fs.unlink(filepath);
    logger.info(`Deleted image: ${filename}`);
  } catch (error) {
    logger.error('Error deleting image:', error);
    // Don't throw - image might already be deleted
  }
};

/**
 * Convert image URL to public URL if it's base64
 * @param {string} imageUrl - Image URL or base64 data
 * @param {string} itemId - Menu item ID
 * @returns {Promise<string|null>} - Public URL or null if no image
 */
const processImageUrl = async (imageUrl, itemId) => {
  if (!imageUrl) return null;

  // If it's already an HTTP/HTTPS URL, return as is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  // If it's base64, convert to file and return URL
  if (imageUrl.startsWith('data:image')) {
    return await convertBase64ToUrl(imageUrl, itemId);
  }

  // Unknown format
  return null;
};

module.exports = {
  convertBase64ToUrl,
  getPublicUrl,
  deleteImage,
  processImageUrl,
  IMAGES_DIR,
};
