const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

/**
 * POST /api/enroll (and POST /enroll)
 */
async function enrollInCourse(req, res, next) {
  try {
    const { courseId } = req.body || {};
    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: 'Course ID is required to enroll.',
      });
    }

    const course = await Course.findById(courseId);
    if (!course || !course.isPublished) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or is currently unavailable.',
      });
    }

    const existing = await Enrollment.findOne({
      student: req.user._id,
      course: course._id,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You are already enrolled in this course.',
        enrollment: existing,
      });
    }

    const enrollment = await Enrollment.create({
      student: req.user._id,
      course: course._id,
      completedLessons: [],
      progress: 0,
    });

    await enrollment.populate({
      path: 'course',
      populate: { path: 'instructor', select: 'name email' },
    });

    return res.status(201).json({
      success: true,
      message: `Successfully enrolled in "${course.title}".`,
      enrollment,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/my-courses (and GET /my-courses)
 */
async function getMyCourses(req, res, next) {
  try {
    const enrollments = await Enrollment.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name email' },
      })
      .sort({ lastAccessedAt: -1 });

    // Filter out enrollments whose course was deleted
    const validEnrollments = enrollments.filter((e) => e.course !== null);

    const courseIds = validEnrollments.map((e) => e.course._id);
    const enrollmentCounts =
      courseIds.length > 0
        ? await Enrollment.aggregate([
            { $match: { course: { $in: courseIds } } },
            { $group: { _id: '$course', count: { $sum: 1 } } },
          ])
        : [];
    const countMap = new Map(enrollmentCounts.map((item) => [String(item._id), item.count]));

    const enrichedEnrollments = validEnrollments.map((e) => {
      const obj = e.toObject();
      obj.course.enrollmentCount = countMap.get(String(e.course._id)) || 0;
      return obj;
    });

    return res.status(200).json({
      success: true,
      count: enrichedEnrollments.length,
      enrollments: enrichedEnrollments,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/enrollments/:courseId/progress
 * Toggle or set a lesson completion status and recalculate course progress percentage.
 */
async function updateLessonProgress(req, res, next) {
  try {
    const { courseId } = req.params;
    const { lessonId, completed } = req.body || {};

    if (!lessonId) {
      return res.status(400).json({
        success: false,
        message: 'Lesson ID is required to update progress.',
      });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found.',
      });
    }

    const lessonExists = course.lessons.some((l) => String(l._id) === String(lessonId));
    if (!lessonExists) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found in this course.',
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId,
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to track lesson progress.',
      });
    }

    const alreadyCompleted = enrollment.completedLessons.some(
      (id) => String(id) === String(lessonId)
    );
    const shouldComplete = completed !== undefined ? Boolean(completed) : !alreadyCompleted;

    if (shouldComplete && !alreadyCompleted) {
      enrollment.completedLessons.push(lessonId);
    } else if (!shouldComplete && alreadyCompleted) {
      enrollment.completedLessons = enrollment.completedLessons.filter(
        (id) => String(id) !== String(lessonId)
      );
    }

    const totalLessons = course.lessons.length;
    enrollment.progress =
      totalLessons === 0
        ? 0
        : Math.round((enrollment.completedLessons.length / totalLessons) * 100);
    enrollment.lastAccessedAt = new Date();
    enrollment.completedAt = enrollment.progress === 100 ? enrollment.completedAt || new Date() : null;

    await enrollment.save();

    return res.status(200).json({
      success: true,
      message: shouldComplete ? 'Lesson marked as completed.' : 'Lesson marked as incomplete.',
      enrollment,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  enrollInCourse,
  getMyCourses,
  updateLessonProgress,
};
