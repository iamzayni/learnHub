const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

/**
 * GET /api/admin/analytics
 */
async function getAnalytics(_req, res, next) {
  try {
    const [
      totalUsers,
      roleCountsRaw,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      progressStatsRaw,
      topCoursesRaw,
      categoryBreakdownRaw,
      recentEnrollments,
    ] = await Promise.all([
      User.countDocuments(),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Course.countDocuments(),
      Course.countDocuments({ isPublished: true }),
      Enrollment.countDocuments(),
      Enrollment.aggregate([
        {
          $group: {
            _id: null,
            avgProgress: { $avg: '$progress' },
            completedCount: {
              $sum: { $cond: [{ $eq: ['$progress', 100] }, 1, 0] },
            },
          },
        },
      ]),
      Enrollment.aggregate([
        {
          $group: {
            _id: '$course',
            enrollments: { $sum: 1 },
            avgProgress: { $avg: '$progress' },
          },
        },
        { $sort: { enrollments: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'courses',
            localField: '_id',
            foreignField: '_id',
            as: 'course',
          },
        },
        { $unwind: '$course' },
        {
          $project: {
            _id: '$course._id',
            title: '$course.title',
            category: '$course.category',
            level: '$course.level',
            enrollments: 1,
            avgProgress: { $round: ['$avgProgress', 1] },
          },
        },
      ]),
      Course.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Enrollment.find()
        .populate('student', 'name email')
        .populate('course', 'title category')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    const roles = { student: 0, instructor: 0, admin: 0 };
    for (const item of roleCountsRaw) {
      roles[item._id] = item.count;
    }

    const progressStats = progressStatsRaw[0] || { avgProgress: 0, completedCount: 0 };

    return res.status(200).json({
      success: true,
      analytics: {
        totalUsers,
        roles,
        totalCourses,
        publishedCourses,
        totalEnrollments,
        avgProgress: Math.round(progressStats.avgProgress || 0),
        completedEnrollments: progressStats.completedCount || 0,
        topCourses: topCoursesRaw,
        categoryBreakdown: categoryBreakdownRaw.map((c) => ({
          category: c._id,
          count: c.count,
        })),
        recentEnrollments: recentEnrollments.filter((e) => e.student && e.course),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/users
 */
async function getAllUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/users/:id
 */
async function updateUser(req, res, next) {
  try {
    const { role, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (String(user._id) === String(req.user._id)) {
      if (isActive === false) {
        return res.status(400).json({
          success: false,
          message: 'You cannot deactivate your own admin account.',
        });
      }
      if (role && role !== 'admin') {
        return res.status(400).json({
          success: false,
          message: 'You cannot remove your own admin role.',
        });
      }
    }

    if (role !== undefined) {
      if (!['student', 'instructor', 'admin'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role provided.',
        });
      }
      user.role = role;
    }

    if (isActive !== undefined) {
      user.isActive = Boolean(isActive);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      user,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/admin/users/:id
 */
async function deleteUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.',
      });
    }

    // Clean up related enrollments and instructor courses
    await Enrollment.deleteMany({ student: user._id });
    const instructorCourses = await Course.find({ instructor: user._id }).select('_id');
    const courseIds = instructorCourses.map((c) => c._id);
    if (courseIds.length > 0) {
      await Enrollment.deleteMany({ course: { $in: courseIds } });
      await Course.deleteMany({ _id: { $in: courseIds } });
    }

    await user.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'User and associated records deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/courses
 */
async function getAllCoursesAdmin(_req, res, next) {
  try {
    const courses = await Course.find()
      .populate('instructor', 'name email role')
      .sort({ createdAt: -1 });

    const enrollmentCounts = await Enrollment.aggregate([
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(enrollmentCounts.map((item) => [String(item._id), item.count]));

    const enriched = courses.map((course) => ({
      ...course.toObject(),
      enrollmentCount: countMap.get(String(course._id)) || 0,
    }));

    return res.status(200).json({
      success: true,
      courses: enriched,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAnalytics,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllCoursesAdmin,
};
