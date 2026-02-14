import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Change this to your deployed backend URL when you deploy
// const API_URL = 'http://10.0.2.2:5000/api'; // Android emulator
// const API_URL = 'http://localhost:5000/api'; // iOS simulator
const API_URL = 'http://192.168.29.204:5000/api'; // Local network (Expo Go on real phone)
// const API_URL = 'https://your-deployed-backend.com/api'; // Production

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// Food API
export const foodAPI = {
  getLogs: (date) => api.get(`/food?date=${date}`),
  addLog: (data) => api.post('/food', data),
  deleteLog: (id) => api.delete(`/food/${id}`),
  searchDatabase: (query) => api.get(`/food/database/search?q=${query}`),
};

// Exercise API
export const exerciseAPI = {
  getLogs: (date) => api.get(`/exercise?date=${date}`),
  addLog: (data) => api.post('/exercise', data),
  deleteLog: (id) => api.delete(`/exercise/${id}`),
  searchDatabase: (query) => api.get(`/exercise/database/search?q=${query}`),
};

// Water API
export const waterAPI = {
  getLogs: (date) => api.get(`/water?date=${date}`),
  addLog: (data) => api.post('/water', data),
  deleteLog: (id) => api.delete(`/water/${id}`),
};

// Weight API
export const weightAPI = {
  getLogs: (period) => api.get(`/weight?period=${period}`),
  addLog: (data) => api.post('/weight', data),
};

// Custom Foods API (My Foods)
export const customFoodAPI = {
  getAll: (query) => api.get(`/custom-foods?q=${query || ''}`),
  add: (data) => api.post('/custom-foods', data),
  delete: (id) => api.delete(`/custom-foods/${id}`),
  markUsed: (id) => api.put(`/custom-foods/${id}/use`),
};

// Dashboard API
export const dashboardAPI = {
  get: (date) => api.get(`/dashboard?date=${date}`),
  getWeekly: () => api.get('/dashboard/weekly'),
};

export default api;
