import client from './client';

// Get or create conversation for current restaurant
export const getConversation = async () => {
  const response = await client.get('/messaging/conversation');
  return response.data;
};

// Send message from restaurant (with optional image)
export const sendMessage = async (content, imageFile = null) => {
  if (imageFile) {
    // Convert image to base64
    const base64 = await fileToBase64(imageFile);
    
    const response = await client.post('/messaging/send', {
      content: content || '',
      imageData: base64,
    });
    return response.data;
  }

  const response = await client.post('/messaging/send', { content });
  return response.data;
};

// Helper function to convert file to base64
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
};

// Get unread count for restaurant
export const getUnreadCount = async () => {
  const response = await client.get('/messaging/unread');
  return response.data;
};

// Upload image only
export const uploadImage = async (imageFile) => {
  const formData = new FormData();
  formData.append('image', imageFile);

  const response = await client.post('/messaging/upload-image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Get archived conversations for current restaurant
export const getArchivedConversations = async () => {
  const response = await client.get('/messaging/archived');
  return response.data;
};

// Download conversation as PDF
export const downloadConversationPDF = async (conversationId) => {
  const response = await client.get(`/messaging/conversation/${conversationId}/pdf`, {
    responseType: 'blob',
  });
  return response.data;
};
