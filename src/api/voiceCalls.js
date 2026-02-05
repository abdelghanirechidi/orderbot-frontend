import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Create a new voice call
export const createVoiceCall = async (callData) => {
  const response = await axios.post(`${API_URL}/voice-calls`, callData);
  return response.data;
};

// Update voice call status
export const updateVoiceCallStatus = async (callId, statusData) => {
  const response = await axios.patch(`${API_URL}/voice-calls/${callId}/status`, statusData);
  return response.data;
};

// Get call history for restaurant
export const getCallHistory = async (params = {}) => {
  const token = localStorage.getItem('token');
  const response = await axios.get(`${API_URL}/voice-calls/history`, {
    params,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};

// Get call history for admin
export const getAdminCallHistory = async (params = {}) => {
  const token = localStorage.getItem('adminToken');
  const response = await axios.get(`${API_URL}/voice-calls/admin/history`, {
    params,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data;
};
