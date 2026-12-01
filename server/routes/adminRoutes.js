const express = require('express');
const {
  getAnalytics,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllCoursesAdmin,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/users', getAllUsers);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/courses', getAllCoursesAdmin);

module.exports = router;
