import api from './api';

export function getAnalytics() {
  return api.get('/admin/analytics');
}

export function getUsers() {
  return api.get('/admin/users');
}

export function getAdminCourses() {
  return api.get('/admin/courses');
}

export function updateUser(userId, patch) {
  return api.patch(`/admin/users/${userId}`, patch);
}

export function deleteUser(userId) {
  return api.delete(`/admin/users/${userId}`);
}
