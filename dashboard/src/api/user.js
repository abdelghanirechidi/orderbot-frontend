import client from './client';

// Envoyer un code de vérification email
export const sendVerificationEmail = async () => {
  const response = await client.post('/user/send-verification-email');
  return response.data;
};

// Vérifier le code email
export const verifyEmail = async (code) => {
  const response = await client.post('/user/verify-email', { code });
  return response.data;
};

// Mettre à jour la langue
export const updateLanguage = async (language) => {
  const response = await client.patch('/user/language', { language });
  return response.data;
};

// Obtenir le profil complet
export const getProfile = async () => {
  const response = await client.get('/user/profile');
  return response.data;
};

// Mettre à jour le profil (firstName, lastName, phone)
export const updateProfile = async (data) => {
  const response = await client.patch('/user/profile', data);
  return response.data;
};

// Changer le mot de passe
export const changePassword = async (currentPassword, newPassword) => {
  const response = await client.patch('/user/password', { currentPassword, newPassword });
  return response.data;
};

// Modifier l'email (reset la vérification)
export const updateEmail = async (email) => {
  const response = await client.patch('/user/email', { email });
  return response.data;
};

// Supprimer le compte
export const deleteAccount = async (password, confirmation) => {
  const response = await client.delete('/user/account', {
    data: { password, confirmation },
  });
  return response.data;
};

// Uploader une photo de profil (base64)
export const uploadAvatar = async (file) => {
  // Convert file to base64
  const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });

  const imageData = await toBase64(file);
  const response = await client.post('/user/avatar', { imageData });
  return response.data;
};

// Supprimer la photo de profil
export const deleteAvatar = async () => {
  const response = await client.delete('/user/avatar');
  return response.data;
};
