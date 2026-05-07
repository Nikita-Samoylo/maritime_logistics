// frontend/src/api.js
import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:5000/api'
});

// Добавляем перехватчик (Interceptor)
api.interceptors.request.use(config => {
  // Берем роль из локальной памяти браузера
  const role = localStorage.getItem('userRole') || 'role_admin';
  // Добавляем её в заголовок запроса
  config.headers['x-user-role'] = role;
  return config;
}, error => {
  return Promise.reject(error);
});