const express = require('express');
const {
  getCourses,
  getCourseById,
  getInstructorCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  addLesson,
  deleteLesson,
} = require('../controllers/courseController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/', optionalAuth, getCourses);
router.get('/instructor/mine', protect, authorize('instructor', 'admin'), getInstructorCourses);
router.get('/:id', optionalAuth, getCourseById);

router.post(
  '/',
  protect,
  authorize('instructor', 'admin'),
  upload.single('thumbnailFile'),
  createCourse
);

router.put(
  '/:id',
  protect,
  authorize('instructor', 'admin'),
  upload.single('thumbnailFile'),
  updateCourse
);

router.delete('/:id', protect, authorize('instructor', 'admin'), deleteCourse);

router.post(
  '/:id/lessons',
  protect,
  authorize('instructor', 'admin'),
  upload.single('lessonFile'),
  addLesson
);

router.delete(
  '/:id/lessons/:lessonId',
  protect,
  authorize('instructor', 'admin'),
  deleteLesson
);

module.exports = router;
