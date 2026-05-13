import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:5000/api'
});

api.interceptors.request.use(config => {
  const role = localStorage.getItem('userRole') || 'role_admin';
  config.headers['x-user-role'] = role;
  return config;
}, error => {
  return Promise.reject(error);
});