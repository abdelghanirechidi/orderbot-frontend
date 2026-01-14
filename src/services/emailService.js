const nodemailer = require('nodemailer');
const prisma = require('../config/database');

// Configuration du transporter (utilise Ethereal en dev, ou SMTP en prod)
let transporter = null;

const initializeTransporter = async () => {
  if (process.env.SMTP_HOST) {
    // Production: utiliser le SMTP configuré
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('✅ Email service initialized with SMTP');
  } else {
    // Développement: utiliser Ethereal (emails de test gratuits)
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('✅ Email service initialized with Ethereal (test mode)');
    console.log('   Preview emails at: https://ethereal.email/login');
    console.log(`   Login: ${testAccount.user}`);
  }
};

// Initialiser au démarrage
initializeTransporter().catch(console.error);

// Générer un code de vérification à 6 chiffres
const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Envoyer un code de vérification par email
const sendVerificationCode = async (userId) => {
  if (!transporter) {
    await initializeTransporter();
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { restaurant: true },
  });

  if (!user) {
    throw new Error('Utilisateur non trouvé');
  }

  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  // Sauvegarder le code dans la DB
  await prisma.user.update({
    where: { id: userId },
    data: {
      emailVerifyCode: code,
      emailVerifyExpires: expiresAt,
    },
  });

  // Envoyer l'email
  const mailOptions = {
    from: `"OrderBot" <${process.env.SMTP_FROM || 'noreply@orderbot.app'}>`,
    to: user.email,
    subject: 'Vérifiez votre adresse email - OrderBot',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="100%" style="max-width: 480px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 32px; text-align: center;">
                    <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">OrderBot</h1>
                    <p style="margin: 8px 0 0; color: rgba(255,255,255,0.9); font-size: 14px;">Vérification de votre email</p>
                  </td>
                </tr>

                <!-- Content -->
                <tr>
                  <td style="padding: 40px 32px;">
                    <p style="margin: 0 0 24px; color: #374151; font-size: 16px; line-height: 1.6;">
                      Bonjour <strong>${user.firstName || 'cher utilisateur'}</strong>,
                    </p>
                    <p style="margin: 0 0 24px; color: #374151; font-size: 16px; line-height: 1.6;">
                      Voici votre code de vérification pour confirmer votre adresse email :
                    </p>

                    <!-- Code Box -->
                    <div style="background-color: #f9fafb; border: 2px dashed #e5e7eb; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
                      <span style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #f97316;">${code}</span>
                    </div>

                    <p style="margin: 24px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                      Ce code expire dans <strong>15 minutes</strong>.
                    </p>
                    <p style="margin: 8px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                      Si vous n'avez pas demandé cette vérification, ignorez cet email.
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background-color: #f9fafb; padding: 24px 32px; text-align: center; border-top: 1px solid #e5e7eb;">
                    <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                      ${user.restaurant?.name || 'OrderBot'} - Solution de commande WhatsApp
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };

  const info = await transporter.sendMail(mailOptions);

  // En mode test, afficher l'URL de preview
  if (!process.env.SMTP_HOST) {
    console.log('📧 Email preview URL:', nodemailer.getTestMessageUrl(info));
  }

  return {
    success: true,
    messageId: info.messageId,
    previewUrl: !process.env.SMTP_HOST ? nodemailer.getTestMessageUrl(info) : null,
  };
};

// Vérifier un code de vérification
const verifyCode = async (userId, code) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('Utilisateur non trouvé');
  }

  if (user.emailVerified) {
    return { success: true, alreadyVerified: true };
  }

  if (!user.emailVerifyCode || !user.emailVerifyExpires) {
    throw new Error('Aucun code de vérification en attente');
  }

  if (new Date() > user.emailVerifyExpires) {
    throw new Error('Le code a expiré');
  }

  if (user.emailVerifyCode !== code) {
    throw new Error('Code incorrect');
  }

  // Marquer l'email comme vérifié
  await prisma.user.update({
    where: { id: userId },
    data: {
      emailVerified: true,
      emailVerifyCode: null,
      emailVerifyExpires: null,
    },
  });

  return { success: true };
};

module.exports = {
  sendVerificationCode,
  verifyCode,
  generateVerificationCode,
};
