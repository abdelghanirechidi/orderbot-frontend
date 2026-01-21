const express = require('express');
const router = express.Router();
const prisma = require('../config/database');
const emailService = require('../services/emailService');
const stripeService = require('../services/stripeService');
const { authenticateToken } = require('../middleware/auth');
const { compressBase64 } = require('../utils/imageCompressor');

// Max avatar size: 2MB
const MAX_AVATAR_SIZE = 2 * 1024 * 1024;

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
        avatarData: true,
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

    const updateData = {};
    if (firstName !== undefined) updateData.firstName = firstName.trim() || null;
    if (lastName !== undefined) updateData.lastName = lastName.trim() || null;
    if (phone !== undefined) updateData.phone = phone.trim() || null;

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
        firstName: true,
        lastName: true,
        phone: true,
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

    // Récupérer l'utilisateur avec le mot de passe
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({
        status: 'error',
        error: 'Utilisateur non trouvé',
      });
    }

    // Vérifier le mot de passe actuel
    const bcrypt = require('bcrypt');
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        status: 'error',
        error: 'Mot de passe actuel incorrect',
      });
    }

    // Hasher et sauvegarder le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword },
    });

    res.json({
      status: 'success',
      message: 'Mot de passe mis à jour avec succès',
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

    // Annuler l'abonnement Stripe si existant
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { restaurantId },
        include: { restaurant: true },
      });

      if (subscription?.stripeSubscriptionId && stripeService.stripe) {
        // Annuler immédiatement l'abonnement Stripe (pas à la fin de la période)
        await stripeService.stripe.subscriptions.cancel(subscription.stripeSubscriptionId);
        console.log(`Abonnement Stripe annulé pour restaurant ${restaurantId}`);
      }

      // Supprimer le client Stripe si existant
      if (subscription?.restaurant?.stripeCustomerId && stripeService.stripe) {
        await stripeService.stripe.customers.del(subscription.restaurant.stripeCustomerId);
        console.log(`Client Stripe supprimé pour restaurant ${restaurantId}`);
      }
    } catch (stripeError) {
      console.error('Erreur lors de l\'annulation Stripe:', stripeError);
      // On continue la suppression même si Stripe échoue
    }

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

// Upload avatar (base64)
router.post('/avatar', authenticateToken, async (req, res, next) => {
  try {
    const { imageData } = req.body;

    if (!imageData) {
      return res.status(400).json({
        status: 'error',
        error: 'Aucune image fournie',
      });
    }

    // Validate base64 image
    const matches = imageData.match(/^data:image\/(jpeg|jpg|png|gif|webp);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({
        status: 'error',
        error: 'Format d\'image invalide. Utilisez JPEG, PNG, GIF ou WebP.',
      });
    }

    // Check file size (base64 is ~33% larger than binary)
    const base64Data = matches[2];
    const estimatedSize = (base64Data.length * 3) / 4;
    if (estimatedSize > MAX_AVATAR_SIZE) {
      return res.status(400).json({
        status: 'error',
        error: 'Image trop lourde (max 2MB)',
      });
    }

    // Compress the image before saving
    const compressedImage = await compressBase64(imageData, {
      maxWidth: 400,
      maxHeight: 400,
      quality: 75,
      format: 'jpeg',
    });

    // Save compressed image to database
    await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarData: compressedImage },
    });

    res.json({
      status: 'success',
      message: 'Photo de profil mise à jour',
      avatarData: compressedImage,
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
      data: { avatarData: null },
    });

    res.json({
      status: 'success',
      message: 'Photo de profil supprimée',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
