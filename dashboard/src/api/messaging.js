import client from './client';

// Get or create conversation for current restaurant
export const getConversation = async () => {
  const response = await client.get('/messaging/conversation');
  return response.data;
};

// Send message from restaurant
export const sendMessage = async (content) => {
  const response = await client.post('/messaging/send', { content });
  return response.data;
};

// Get unread count for restaurant
export const getUnreadCount = async () => {
  const response = await client.get('/messaging/unread');
  return response.data;
};
