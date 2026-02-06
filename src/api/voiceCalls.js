import client from './client';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Create a new voice call
export const createVoiceCall = async (callData) => {
  const response = await client.post('/voice-calls', callData);
  return response.data;
};

// Update voice call status
export const updateVoiceCallStatus = async (callId, statusData) => {
  const response = await client.patch(`/voice-calls/${callId}/status`, statusData);
  return response.data;
};

// Get call history for restaurant (uses httpOnly cookie auth)
export const getCallHistory = async (params = {}) => {
  const response = await client.get('/voice-calls/history', { params });
  return response.data;
};

// Get call history for admin (super admin uses localStorage token)
export const getAdminCallHistory = async (params = {}) => {
  const token = localStorage.getItem('admin_token');
  const response = await axios.get(`${API_URL}/voice-calls/admin/history`, {
    params,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};
