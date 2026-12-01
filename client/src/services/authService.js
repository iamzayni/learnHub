import api from './api';

export function getMe() {
  return api.get('/auth/me');
}

export function login(credentials) {
  return api.post('/auth/login', credentials);
}

export function register(payload) {
  return api.post('/auth/register', payload);
}

export function updateProfile(payload) {
  return api.patch('/auth/profile', payload);
}

export function changePassword(payload) {
  return api.patch('/auth/password', payload);
}
