import api from './api';

export function enrollInCourse(courseId) {
  return api.post('/enroll', { courseId });
}

export function getMyCourses() {
  return api.get('/my-courses');
}

export function updateLessonProgress(courseId, payload) {
  return api.patch(`/enrollments/${courseId}/progress`, payload);
}
