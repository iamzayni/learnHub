const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

/**
 * Recalculate enrollment progress for a course after lessons are added/removed.
 */
async function syncCourseEnrollmentsProgress(course) {
  const totalLessons = course.lessons.length;
  const validLessonIds = new Set(course.lessons.map((l) => String(l._id)));
  const enrollments = await Enrollment.find({ course: course._id });

  await Promise.all(
    enrollments.map((enrollment) => {
      enrollment.completedLessons = enrollment.completedLessons.filter((id) =>
        validLessonIds.has(String(id))
      );
      enrollment.progress =
        totalLessons === 0
          ? 0
          : Math.round((enrollment.completedLessons.length / totalLessons) * 100);
      enrollment.completedAt = enrollment.progress === 100 ? enrollment.completedAt || new Date() : null;
      return enrollment.save();
    })
  );
}

/**
 * GET /api/courses
 */
async function getCourses(req, res, next) {
  try {
    const { search, category, level, includeUnpublished } = req.query;
    const filter = {};

    const canViewUnpublished =
      includeUnpublished === 'true' && req.user && req.user.role === 'admin';
    if (!canViewUnpublished) {
      filter.isPublished = true;
    }

    if (category && category !== 'All') {
      filter.category = category;
    }
    if (level && level !== 'All') {
      filter.level = level;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const courses = await Course.find(filter)
      .populate('instructor', 'name email bio')
      .sort({ createdAt: -1 });

    // Attach enrollment counts cleanly
    const enrollmentCounts = await Enrollment.aggregate([
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(enrollmentCounts.map((item) => [String(item._id), item.count]));

    const enriched = courses.map((course) => {
      const obj = course.toObject();
      obj.enrollmentCount = countMap.get(String(course._id)) || 0;
      return obj;
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      courses: enriched,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/courses/:id
 */
async function getCourseById(req, res, next) {
  try {
    const course = await Course.findById(req.params.id).populate('instructor', 'name email bio');
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found.',
      });
    }

    const isOwnerOrAdmin =
      req.user &&
      (req.user.role === 'admin' || String(course.instructor._id) === String(req.user._id));

    if (!course.isPublished && !isOwnerOrAdmin) {
      return res.status(404).json({
        success: false,
        message: 'Course is not currently published.',
      });
    }

    let enrollment = null;
    if (req.user) {
      enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: course._id,
      });
    }

    const enrollmentCount = await Enrollment.countDocuments({ course: course._id });

    return res.status(200).json({
      success: true,
      course: {
        ...course.toObject(),
        enrollmentCount,
      },
      enrollment,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/courses/instructor/mine
 */
async function getInstructorCourses(req, res, next) {
  try {
    const query = req.user.role === 'admin' ? {} : { instructor: req.user._id };
    const courses = await Course.find(query)
      .populate('instructor', 'name email')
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

/**
 * POST /api/courses
 */
async function createCourse(req, res, next) {
  try {
    const { title, description, category, level, price, thumbnail, isPublished } = req.body || {};

    let parsedPrice = 0;
    if (price !== undefined && price !== '') {
      parsedPrice = Number(price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Course price must be a valid non-negative number.',
        });
      }
    }

    const thumbnailPath = req.file ? `/uploads/${req.file.filename}` : thumbnail || '';

    const course = await Course.create({
      title,
      description,
      category,
      level: level || 'Beginner',
      price: parsedPrice,
      thumbnail: thumbnailPath,
      isPublished: isPublished !== undefined ? isPublished === true || isPublished === 'true' : true,
      instructor: req.user._id,
      lessons: [],
    });

    await course.populate('instructor', 'name email bio');

    return res.status(201).json({
      success: true,
      message: 'Course created successfully.',
      course,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/courses/:id
 */
async function updateCourse(req, res, next) {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found.',
      });
    }

    const isOwner = String(course.instructor) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this course.',
      });
    }

    const { title, description, category, level, price, thumbnail, isPublished } = req.body || {};
    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (category !== undefined) course.category = category;
    if (level !== undefined) course.level = level;
    if (price !== undefined && price !== '') {
      const parsedPrice = Number(price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Course price must be a valid non-negative number.',
        });
      }
      course.price = parsedPrice;
    }
    if (isPublished !== undefined) {
      course.isPublished = isPublished === true || isPublished === 'true';
    }
    if (req.file) {
      course.thumbnail = `/uploads/${req.file.filename}`;
    } else if (thumbnail !== undefined) {
      course.thumbnail = thumbnail;
    }

    await course.save();
    await course.populate('instructor', 'name email bio');

    return res.status(200).json({
      success: true,
      message: 'Course updated successfully.',
      course,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/courses/:id
 */
async function deleteCourse(req, res, next) {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found.',
      });
    }

    const isOwner = String(course.instructor) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this course.',
      });
    }

    await Enrollment.deleteMany({ course: course._id });
    await course.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Course deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/courses/:id/lessons
 */
async function addLesson(req, res, next) {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found.',
      });
    }

    const isOwner = String(course.instructor) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to upload lessons to this course.',
      });
    }

    const { title, description, content, contentType, videoUrl, durationMinutes } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Lesson title is required.',
      });
    }

    const fileUrl = req.file ? `/uploads/${req.file.filename}` : '';
    const fileName = req.file ? req.file.originalname : '';

    const inferredType =
      contentType || (fileUrl && /\.(mp4|webm|mov)$/i.test(fileName) ? 'video' : fileUrl ? 'document' : 'article');

    course.lessons.push({
      title: title.trim(),
      description: description ? description.trim() : '',
      content: content ? content.trim() : '',
      contentType: inferredType,
      videoUrl: videoUrl ? videoUrl.trim() : '',
      fileUrl,
      fileName,
      durationMinutes: durationMinutes ? Number(durationMinutes) : 10,
      order: course.lessons.length + 1,
    });

    await course.save();
    await syncCourseEnrollmentsProgress(course);
    await course.populate('instructor', 'name email bio');

    return res.status(201).json({
      success: true,
      message: 'Lesson uploaded successfully.',
      course,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/courses/:id/lessons/:lessonId
 */
async function deleteLesson(req, res, next) {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found.',
      });
    }

    const isOwner = String(course.instructor) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to remove lessons from this course.',
      });
    }

    const lesson = course.lessons.id(req.params.lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found.',
      });
    }

    lesson.deleteOne();
    course.lessons.forEach((item, index) => {
      item.order = index + 1;
    });

    await course.save();
    await syncCourseEnrollmentsProgress(course);
    await course.populate('instructor', 'name email bio');

    return res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully.',
      course,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCourses,
  getCourseById,
  getInstructorCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  addLesson,
  deleteLesson,
};
