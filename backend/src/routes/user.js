const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const prisma = require('../config/database');
const emailService = require('../services/emailService');
const stripeService = require('../services/stripeService');
const { authenticateToken } = require('../middleware/auth');

// Configure multer for avatar uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/avatars');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${req.user.id}-${Date.now()}`;
    cb(null, `avatar-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const uploadAvatar = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Seules les images sont acceptées (jpeg, jpg, png, gif, webp)'));
    }
  },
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

// Upload avatar
router.post('/avatar', authenticateToken, uploadAvatar.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: 'error',
        error: 'Aucune image fournie',
      });
    }

    // Get current user to check if they have an existing avatar
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { avatarUrl: true },
    });

    // Delete old avatar file if exists
    if (currentUser?.avatarUrl) {
      const oldAvatarPath = path.join(__dirname, '../../', currentUser.avatarUrl);
      if (fs.existsSync(oldAvatarPath)) {
        fs.unlinkSync(oldAvatarPath);
      }
    }

    // Save new avatar URL to database
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarUrl },
    });

    res.json({
      status: 'success',
      message: 'Photo de profil mise à jour',
      avatarUrl,
    });
  } catch (error) {
    // Clean up uploaded file on error
    if (req.file) {
      const filePath = path.join(__dirname, '../../uploads/avatars', req.file.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    next(error);
  }
});

// Delete avatar
router.delete('/avatar', authenticateToken, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { avatarUrl: true },
    });

    if (user?.avatarUrl) {
      // Delete the file
      const avatarPath = path.join(__dirname, '../../', user.avatarUrl);
      if (fs.existsSync(avatarPath)) {
        fs.unlinkSync(avatarPath);
      }

      // Update database
      await prisma.user.update({
        where: { id: req.user.id },
        data: { avatarUrl: null },
      });
    }

    res.json({
      status: 'success',
      message: 'Photo de profil supprimée',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
