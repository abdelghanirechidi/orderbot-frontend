const sharp = require('sharp');

/**
 * Compress an image buffer and return as base64 data URL
 * @param {Buffer} buffer - Image buffer
 * @param {string} mimetype - Original mimetype
 * @param {Object} options - Compression options
 * @returns {Promise<string>} - Base64 data URL
 */
const compressImage = async (buffer, mimetype, options = {}) => {
  const {
    maxWidth = 800,
    maxHeight = 800,
    quality = 80,
    format = 'jpeg', // jpeg, webp, or png
  } = options;

  try {
    let sharpInstance = sharp(buffer);

    // Get image metadata
    const metadata = await sharpInstance.metadata();

    // Only resize if larger than max dimensions
    if (metadata.width > maxWidth || metadata.height > maxHeight) {
      sharpInstance = sharpInstance.resize(maxWidth, maxHeight, {
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    // Convert to specified format with compression
    let outputBuffer;
    let outputMimetype;

    if (format === 'webp') {
      outputBuffer = await sharpInstance.webp({ quality }).toBuffer();
      outputMimetype = 'image/webp';
    } else if (format === 'png') {
      outputBuffer = await sharpInstance.png({ compressionLevel: 9 }).toBuffer();
      outputMimetype = 'image/png';
    } else {
      // Default to JPEG
      outputBuffer = await sharpInstance.jpeg({ quality, mozjpeg: true }).toBuffer();
      outputMimetype = 'image/jpeg';
    }

    // Convert to base64 data URL
    const base64 = outputBuffer.toString('base64');
    return `data:${outputMimetype};base64,${base64}`;
  } catch (error) {
    console.error('Image compression error:', error);
    // Fallback: return original as base64
    const base64 = buffer.toString('base64');
    return `data:${mimetype};base64,${base64}`;
  }
};

/**
 * Compress avatar image (smaller dimensions, higher compression)
 */
const compressAvatar = async (buffer, mimetype) => {
  return compressImage(buffer, mimetype, {
    maxWidth: 400,
    maxHeight: 400,
    quality: 75,
    format: 'jpeg',
  });
};

/**
 * Compress chat image (medium dimensions, good quality)
 */
const compressChatImage = async (buffer, mimetype) => {
  return compressImage(buffer, mimetype, {
    maxWidth: 800,
    maxHeight: 800,
    quality: 80,
    format: 'jpeg',
  });
};

/**
 * Compress base64 data URL string
 * @param {string} base64DataUrl - Full data URL (data:image/xxx;base64,...)
 * @param {Object} options - Compression options
 * @returns {Promise<string>} - Compressed base64 data URL
 */
const compressBase64 = async (base64DataUrl, options = {}) => {
  try {
    // Extract mimetype and data from data URL
    const matches = base64DataUrl.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
    if (!matches) {
      return base64DataUrl; // Return original if format not recognized
    }

    const mimetype = `image/${matches[1]}`;
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, 'base64');

    return compressImage(buffer, mimetype, options);
  } catch (error) {
    console.error('Base64 compression error:', error);
    return base64DataUrl; // Return original on error
  }
};

module.exports = {
  compressImage,
  compressAvatar,
  compressChatImage,
  compressBase64,
};
