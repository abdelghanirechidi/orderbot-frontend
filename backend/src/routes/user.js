const express = require('express');
const router = express.Router();
const multer = require('multer');
const prisma = require('../config/database');
const emailService = require('../services/emailService');
const { authenticateToken } = require('../middleware/auth');

// Configure multer for avatar uploads (memory storage for base64)
const avatarStorage = multer.memoryStorage();
const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype) {
      return cb(null, true);
    }
    cb(new Error('Seules les images sont autorisées'));
  }
});

// Envoyer un code de vérification email
router.post('/send-verification-email', authenticateToken, async (req, res, next) => {
  try {
    const result = await emailService.sendVerificationCode(req.user.id);
    res.json({
      status: 'success',
      message: 'Code de vérification envoyé',
      previewUrl: result.previewUrl, // Uniquement en mode dev
    });
  } catch (error) {
    next(error);
  }
});

// Vérifier le code email
router.post('/verify-email', authenticateToken, async (req, res, next) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        status: 'error',
        error: 'Code requis',
      });
    }

    const result = await emailService.verifyCode(req.user.id, code);
    res.json({
      status: 'success',
      message: result.alreadyVerified ? 'Email déjà vérifié' : 'Email vérifié avec succès',
    });
  } catch (error) {
    res.status(400).json({
      status: 'error',
      error: error.message,
    });
  }
});

// Mettre à jour la langue de l'utilisateur
router.patch('/language', authenticateToken, async (req, res, next) => {
  try {
    const { language } = req.body;
    const validLanguages = ['fr', 'en', 'ar', 'hi', 'zh'];

    if (!language || !validLanguages.includes(language)) {
      return res.status(400).json({
        status: 'error',
        error: `Langue invalide. Valeurs acceptées: ${validLanguages.join(', ')}`,
      });
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: { language },
    });

    res.json({
      status: 'success',
      message: 'Langue mise à jour',
      language,
    });
  } catch (error) {
    next(error);
  }
});

// Obtenir le profil complet de l'utilisateur
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
        language: true,
        createdAt: true,
        restaurant: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.json({
      status: 'success',
      user,
    });
  } catch (error) {
    next(error);
  }
});

// Mettre à jour le profil (firstName, lastName, phone)
router.patch('/profile', authenticateToken, async (req, res, next) => {
  try {
    const { firstName, lastName, phone } = req.body;

    // Only allow updating these specific fields
    const updateData = {};
    if (firstName !== undefined) updateData.firstName = firstName?.trim() || null;
    if (lastName !== undefined) updateData.lastName = lastName?.trim() || null;
    if (phone !== undefined) updateData.phone = phone?.trim() || null;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        status: 'error',
        error: 'Aucune donnée à mettre à jour',
      });
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
      },
    });

    res.json({
      status: 'success',
      message: 'Profil mis à jour',
      user,
    });
  } catch (error) {
    next(error);
  }
});

// Changer le mot de passe
router.patch('/password', authenticateToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        status: 'error',
        error: 'Mot de passe actuel et nouveau mot de passe requis',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        status: 'error',
        error: 'Le nouveau mot de passe doit contenir au moins 8 caractères',
      });
    }

    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({
        status: 'error',
        error: 'Utilisateur non trouvé',
      });
    }

    // Verify current password
    const bcrypt = require('bcrypt');
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        status: 'error',
        error: 'Mot de passe actuel incorrect',
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword },
    });

    res.json({
      status: 'success',
      message: 'Mot de passe modifié avec succès',
    });
  } catch (error) {
    next(error);
  }
});

// Upload avatar - accepts both JSON with base64 and multipart/form-data
router.post('/avatar', authenticateToken, async (req, res, next) => {
  try {
    let avatarUrl;

    // Check if it's a JSON request with base64 imageData
    if (req.body.imageData) {
      // Validate base64 image
      const base64Regex = /^data:image\/(jpeg|jpg|png|gif|webp);base64,/;
      if (!base64Regex.test(req.body.imageData)) {
        return res.status(400).json({
          status: 'error',
          error: 'Format d\'image invalide. Utilisez JPEG, PNG, GIF ou WebP.',
        });
      }

      // Check size (roughly 2MB limit)
      const base64Size = req.body.imageData.length * 0.75; // base64 is ~33% larger
      if (base64Size > 2 * 1024 * 1024) {
        return res.status(400).json({
          status: 'error',
          error: 'Image trop lourde (max 2MB)',
        });
      }

      avatarUrl = req.body.imageData;
    } else {
      return res.status(400).json({
        status: 'error',
        error: 'Image requise',
      });
    }

    // Update user avatar
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarUrl },
      select: {
        id: true,
        avatarUrl: true,
      },
    });

    res.json({
      status: 'success',
      avatarUrl: user.avatarUrl,
      avatarData: user.avatarUrl, // Return as avatarData for frontend compatibility
    });
  } catch (error) {
    next(error);
  }
});

// Delete avatar
router.delete('/avatar', authenticateToken, async (req, res, next) => {
  try {
    await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarUrl: null },
    });

    res.json({
      status: 'success',
      message: 'Avatar supprimé',
    });
  } catch (error) {
    next(error);
  }
});

// Modifier l'email (reset la vérification)
router.patch('/email', authenticateToken, async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        status: 'error',
        error: 'Email requis',
      });
    }

    // Vérifier si l'email est déjà utilisé par un autre utilisateur
    const existingUser = await prisma.user.findFirst({
      where: {
        email,
        id: { not: req.user.id },
      },
    });

    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        error: 'Cet email est déjà utilisé',
      });
    }

    // Mettre à jour l'email et reset la vérification
    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        email,
        emailVerified: false,
        emailVerifyCode: null,
        emailVerifyExpires: null,
      },
    });

    res.json({
      status: 'success',
      message: 'Email mis à jour. Veuillez vérifier votre nouvelle adresse.',
    });
  } catch (error) {
    next(error);
  }
});

// Supprimer le compte
router.delete('/account', authenticateToken, async (req, res, next) => {
  try {
    const { password, confirmation } = req.body;

    if (confirmation !== 'SUPPRIMER MON COMPTE') {
      return res.status(400).json({
        status: 'error',
        error: 'Confirmation invalide. Tapez "SUPPRIMER MON COMPTE" pour confirmer.',
      });
    }

    // Vérifier le mot de passe
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({
        status: 'error',
        error: 'Utilisateur non trouvé',
      });
    }

    const bcrypt = require('bcrypt');
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        status: 'error',
        error: 'Mot de passe incorrect',
      });
    }

    const restaurantId = user.restaurantId;

    // Supprimer toutes les données liées au restaurant
    // Note: Grâce aux onDelete: Cascade dans le schema, on peut simplement supprimer le restaurant
    // et toutes les données liées seront supprimées automatiquement
    await prisma.restaurant.delete({
      where: { id: restaurantId },
    });

    res.json({
      status: 'success',
      message: 'Compte supprimé avec succès',
    });
  } catch (error) {
    next(error);
  }
});

// ==================== BLACKLIST ====================

// Get all blacklisted phone numbers for restaurant
router.get('/blacklist', authenticateToken, async (req, res, next) => {
  try {
    const blacklist = await prisma.blacklistedPhone.findMany({
      where: { restaurantId: req.user.restaurantId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      status: 'success',
      blacklist,
    });
  } catch (error) {
    next(error);
  }
});

// Add phone to blacklist
router.post('/blacklist', authenticateToken, async (req, res, next) => {
  try {
    const { phone, reason } = req.body;

    if (!phone) {
      return res.status(400).json({
        status: 'error',
        error: 'Numéro de téléphone requis',
      });
    }

    // Normalize phone number (remove spaces, dashes, etc.)
    const normalizedPhone = phone.replace(/[\s\-\(\)\.]/g, '');

    // Check if already blacklisted
    const existing = await prisma.blacklistedPhone.findUnique({
      where: {
        phone_restaurantId: {
          phone: normalizedPhone,
          restaurantId: req.user.restaurantId,
        },
      },
    });

    if (existing) {
      return res.status(400).json({
        status: 'error',
        error: 'Ce numéro est déjà dans la liste noire',
      });
    }

    const blacklisted = await prisma.blacklistedPhone.create({
      data: {
        phone: normalizedPhone,
        reason: reason?.trim() || null,
        blockedBy: req.user.id,
        restaurantId: req.user.restaurantId,
      },
    });

    res.json({
      status: 'success',
      message: 'Numéro ajouté à la liste noire',
      blacklisted,
    });
  } catch (error) {
    next(error);
  }
});

// Remove phone from blacklist
router.delete('/blacklist/:id', authenticateToken, async (req, res, next) => {
  try {
    const blacklisted = await prisma.blacklistedPhone.findFirst({
      where: {
        id: req.params.id,
        restaurantId: req.user.restaurantId,
      },
    });

    if (!blacklisted) {
      return res.status(404).json({
        status: 'error',
        error: 'Entrée non trouvée',
      });
    }

    await prisma.blacklistedPhone.delete({
      where: { id: req.params.id },
    });

    res.json({
      status: 'success',
      message: 'Numéro retiré de la liste noire',
    });
  } catch (error) {
    next(error);
  }
});

// Blacklist customer from order (quick action)
router.post('/blacklist/from-order/:orderId', authenticateToken, async (req, res, next) => {
  try {
    const { reason } = req.body;

    const order = await prisma.order.findFirst({
      where: {
        id: req.params.orderId,
        restaurantId: req.user.restaurantId,
      },
    });

    if (!order) {
      return res.status(404).json({
        status: 'error',
        error: 'Commande non trouvée',
      });
    }

    if (!order.customerPhone) {
      return res.status(400).json({
        status: 'error',
        error: 'Cette commande n\'a pas de numéro de téléphone associé',
      });
    }

    const normalizedPhone = order.customerPhone.replace(/[\s\-\(\)\.]/g, '');

    // Check if already blacklisted
    const existing = await prisma.blacklistedPhone.findUnique({
      where: {
        phone_restaurantId: {
          phone: normalizedPhone,
          restaurantId: req.user.restaurantId,
        },
      },
    });

    if (existing) {
      return res.status(400).json({
        status: 'error',
        error: 'Ce numéro est déjà dans la liste noire',
      });
    }

    const blacklisted = await prisma.blacklistedPhone.create({
      data: {
        phone: normalizedPhone,
        reason: reason?.trim() || `Bloqué depuis commande #${order.orderNumber}`,
        blockedBy: req.user.id,
        restaurantId: req.user.restaurantId,
      },
    });

    res.json({
      status: 'success',
      message: 'Client ajouté à la liste noire',
      blacklisted,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
