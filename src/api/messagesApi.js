import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4001/api';

// Get auth token
const getAuthToken = () => {
  return localStorage.getItem('token');
};

// Configure axios defaults
const api = axios.create({
  baseURL: `${API_BASE_URL}/messages`,
});

// Add auth token to all requests
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Send a message
export const sendMessage = async (data) => {
  const response = await api.post('/send', data);
  return response.data;
};

// Get conversations list
export const getConversations = async () => {
  const response = await api.get('/conversations');
  return response.data;
};

// Get messages between two users
export const getMessages = async (otherUserId, helpRequestId = null) => {
  const params = { other_user_id: otherUserId };
  if (helpRequestId) {
    params.help_request_id = helpRequestId;
  }
  const response = await api.get('/', { params });
  return response.data;
};

// Mark messages as read
export const markMessagesAsRead = async (senderId) => {
  const response = await api.post('/mark-read', { sender_id: senderId });
  return response.data;
};

// Get unread message count
export const getUnreadCount = async () => {
  const response = await api.get('/unread-count');
  return response.data;
};

// Delete a message
export const deleteMessage = async (messageId) => {
  const response = await api.delete(`/${messageId}`);
  return response.data;
};

// Update a message
export const updateMessage = async (messageId, message) => {
  const response = await api.put(`/${messageId}`, { message });
  return response.data;
};

// Delete entire conversation
export const deleteConversation = async (otherUserId) => {
  const response = await api.post('/conversation/delete', {
    other_user_id: otherUserId
  });
  return response.data;
};

// Upload image message (attachment)
export const uploadImageMessage = async (otherUserId, file, helpRequestId = null) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('receiver_id', otherUserId);
  if (helpRequestId) {
    formData.append('help_request_id', helpRequestId);
  }

  const response = await api.post('/upload-image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Upload generic file message (attachment)
export const uploadFileMessage = async (otherUserId, file, helpRequestId = null) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('receiver_id', otherUserId);
  if (helpRequestId) {
    formData.append('help_request_id', helpRequestId);
  }

  const response = await api.post('/upload-file', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

