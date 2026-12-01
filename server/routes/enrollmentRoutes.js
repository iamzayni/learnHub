const express = require('express');
const {
  enrollInCourse,
  getMyCourses,
  updateLessonProgress,
} = require('../controllers/enrollmentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/enroll', protect, authorize('student', 'instructor', 'admin'), enrollInCourse);
router.get('/my-courses', protect, authorize('student', 'instructor', 'admin'), getMyCourses);
router.patch(
  '/enrollments/:courseId/progress',
  protect,
  authorize('student', 'instructor', 'admin'),
  updateLessonProgress
);

module.exports = router;
