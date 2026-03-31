import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4001/api';

const getAuthToken = () => localStorage.getItem('token');

const api = axios.create({
  baseURL: `${API_BASE_URL}/deals`,
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const createDeal = async (data) => {
  const response = await api.post('/', data);
  return response.data;
};

export const respondToDeal = async (dealId, action) => {
  const response = await api.post(`/${dealId}/respond`, { action });
  return response.data;
};

export const negotiateDeal = async (dealId, data) => {
  const response = await api.post(`/${dealId}/negotiate`, data);
  return response.data;
};

export const completeDeal = async (dealId) => {
  const response = await api.post(`/${dealId}/complete`);
  return response.data;
};

export const getDealsBetweenUsers = async (otherUserId) => {
  const response = await api.get('/between', { params: { other_user_id: otherUserId } });
  return response.data;
};

export const getMyDeals = async (status) => {
  const params = {};
  if (status) params.status = status;
  const response = await api.get('/my', { params });
  return response.data;
};

export const getCompletedDealsForHelper = async (helperId) => {
  const response = await api.get(`/helper/${helperId}/completed`);
  return response.data;
};

export const hasActiveDeal = async (otherUserId) => {
  const response = await api.get('/active-check', { params: { other_user_id: otherUserId } });
  return response.data;
};

export const payForDeal = async (dealId) => {
  const response = await api.post(`/${dealId}/pay`);
  return response.data;
};

export const confirmDealPayment = async (dealId, paymentIntentId) => {
  const response = await api.post(`/${dealId}/confirm-payment`, { paymentIntentId });
  return response.data;
};
