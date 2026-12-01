import api from './api';

export function getCourses(params) {
  return api.get('/courses', { params });
}

export function getCourseById(id) {
  return api.get(`/courses/${id}`);
}

export function getInstructorCourses() {
  return api.get('/courses/instructor/mine');
}

export function createCourse(data) {
  return api.post('/courses', data);
}

export function updateCourse(id, data) {
  return api.put(`/courses/${id}`, data);
}

export function deleteCourse(id) {
  return api.delete(`/courses/${id}`);
}

export function addLesson(courseId, formData) {
  return api.post(`/courses/${courseId}/lessons`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export function deleteLesson(courseId, lessonId) {
  return api.delete(`/courses/${courseId}/lessons/${lessonId}`);
}
