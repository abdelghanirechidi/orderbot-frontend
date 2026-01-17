import client from './client';

// Get or create conversation for current restaurant
export const getConversation = async () => {
  const response = await client.get('/messaging/conversation');
  return response.data;
};

// Send message from restaurant (with optional image)
export const sendMessage = async (content, imageFile = null) => {
  if (imageFile) {
    const formData = new FormData();
    formData.append('content', content || '');
    formData.append('image', imageFile);

    const response = await client.post('/messaging/send', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  const response = await client.post('/messaging/send', { content });
  return response.data;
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
