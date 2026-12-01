import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, BookPlus, Edit3, Eye, PlusCircle, Trash2, Upload } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import {
  addLesson,
  createCourse,
  deleteCourse,
  deleteLesson,
  getInstructorCourses,
  updateCourse,
} from '../services/courseService';
import { useToast } from '../context/ToastContext';
import AlertBanner from '../components/AlertBanner';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

const CATEGORIES = [
  'Web Development',
  'Data Science',
  'UI/UX Design',
  'Cloud & DevOps',
  'Mobile Development',
  'Cybersecurity',
  'Business & Product',
];

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

const EMPTY_COURSE = {
  title: '',
  description: '',
  category: 'Web Development',
  level: 'Beginner',
  price: 0,
  thumbnail: '',
  isPublished: true,
};

const EMPTY_LESSON = {
  title: '',
  description: '',
  content: '',
  contentType: 'video',
  videoUrl: '',
  durationMinutes: 15,
};

export default function InstructorDashboard() {
  const { addToast } = useToast();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Course create/edit state
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE);
  const [savingCourse, setSavingCourse] = useState(false);

  // Lesson upload state
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [lessonForm, setLessonForm] = useState(EMPTY_LESSON);
  const [lessonFile, setLessonFile] = useState(null);
  const [uploadingLesson, setUploadingLesson] = useState(false);

  // Confirm delete dialog
  const [confirmState, setConfirmState] = useState({
    open: false,
    type: null,
    courseId: null,
    lessonId: null,
    title: '',
    message: '',
  });

  const loadInstructorCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getInstructorCourses();
      const list = res.data.courses || [];
      setCourses(list);
      setSelectedCourse((prev) => {
        if (!prev) return list[0] || null;
        return list.find((c) => c._id === prev._id) || list[0] || null;
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load instructor courses.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Instructor Studio | LearnHub';
    loadInstructorCourses();
  }, [loadInstructorCourses]);

  const handleCourseSubmit = async (e) => {
    e.preventDefault();
    setSavingCourse(true);
    setError('');
    try {
      if (editingCourseId) {
        const res = await updateCourse(editingCourseId, courseForm);
        addToast(res.data.message, 'success');
      } else {
        const res = await createCourse(courseForm);
        addToast(res.data.message, 'success');
      }
      setEditingCourseId(null);
      setCourseForm(EMPTY_COURSE);
      await loadInstructorCourses();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to save course.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleEditCourse = (course) => {
    setEditingCourseId(course._id);
    setCourseForm({
      title: course.title,
      description: course.description,
      category: course.category,
      level: course.level,
      price: course.price,
      thumbnail: course.thumbnail || '',
      isPublished: course.isPublished,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLessonSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCourse) return;
    setUploadingLesson(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('title', lessonForm.title);
      formData.append('description', lessonForm.description);
      formData.append('content', lessonForm.content);
      formData.append('contentType', lessonForm.contentType);
      formData.append('videoUrl', lessonForm.videoUrl);
      formData.append('durationMinutes', String(lessonForm.durationMinutes));
      if (lessonFile) {
        formData.append('lessonFile', lessonFile);
      }

      const res = await addLesson(selectedCourse._id, formData);

      addToast(res.data.message, 'success');
      setLessonForm(EMPTY_LESSON);
      setLessonFile(null);
      const fileInput = document.getElementById('lesson-file-input');
      if (fileInput) fileInput.value = '';
      await loadInstructorCourses();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to upload lesson.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setUploadingLesson(false);
    }
  };

  const executeConfirmedDelete = async () => {
    const { type, courseId, lessonId } = confirmState;
    setConfirmState((prev) => ({ ...prev, open: false }));

    try {
      if (type === 'course') {
        const res = await deleteCourse(courseId);
        addToast(res.data.message, 'success');
        if (editingCourseId === courseId) {
          setEditingCourseId(null);
          setCourseForm(EMPTY_COURSE);
        }
      } else if (type === 'lesson') {
        const res = await deleteLesson(courseId, lessonId);
        addToast(res.data.message, 'success');
      }
      await loadInstructorCourses();
    } catch (err) {
      const msg = getErrorMessage(err, 'Delete operation failed.');
      setError(msg);
      addToast(msg, 'error');
    }
  };

  return (
    <div className="container page-section">
      <h1>Instructor Studio</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Create, update, and delete courses, and upload lessons with files, video links, or reading
        notes.
      </p>

      <AlertBanner type="error" message={error} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '1.75rem',
          alignItems: 'start',
          marginBottom: '2rem',
        }}
      >
        {/* Course Create / Edit Form */}
        <section className="card" aria-labelledby="course-form-heading">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <BookPlus size={20} color="var(--primary)" aria-hidden="true" />
            <h2 id="course-form-heading" style={{ margin: 0 }}>
              {editingCourseId ? 'Edit Course' : 'Create New Course'}
            </h2>
          </div>

          <form className="form-stack" onSubmit={handleCourseSubmit}>
            <div className="form-group">
              <label htmlFor="course-title">Course title</label>
              <input
                id="course-title"
                name="title"
                type="text"
                className="form-control"
                required
                minLength={3}
                value={courseForm.title}
                onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="course-desc">Description</label>
              <textarea
                id="course-desc"
                name="description"
                className="form-control"
                required
                minLength={10}
                value={courseForm.description}
                onChange={(e) => setCourseForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '0.85rem',
              }}
            >
              <div className="form-group">
                <label htmlFor="course-cat">Category</label>
                <select
                  id="course-cat"
                  name="category"
                  className="form-control"
                  value={courseForm.category}
                  onChange={(e) => setCourseForm((p) => ({ ...p, category: e.target.value }))}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="course-lvl">Level</label>
                <select
                  id="course-lvl"
                  name="level"
                  className="form-control"
                  value={courseForm.level}
                  onChange={(e) => setCourseForm((p) => ({ ...p, level: e.target.value }))}
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="course-price">Price ($ USD)</label>
                <input
                  id="course-price"
                  name="price"
                  type="number"
                  min={0}
                  step="1"
                  className="form-control"
                  value={courseForm.price}
                  onChange={(e) => setCourseForm((p) => ({ ...p, price: Number(e.target.value) }))}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="course-thumb">Thumbnail image URL (optional)</label>
              <input
                id="course-thumb"
                name="thumbnail"
                type="url"
                className="form-control"
                placeholder="https://..."
                value={courseForm.thumbnail}
                onChange={(e) => setCourseForm((p) => ({ ...p, thumbnail: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <input
                id="course-published"
                name="isPublished"
                type="checkbox"
                checked={courseForm.isPublished}
                onChange={(e) => setCourseForm((p) => ({ ...p, isPublished: e.target.checked }))}
                style={{ width: '1.15rem', height: '1.15rem', accentColor: 'var(--primary)' }}
              />
              <label htmlFor="course-published" style={{ fontWeight: 600 }}>
                Publish course immediately
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" disabled={savingCourse}>
                {savingCourse
                  ? 'Saving...'
                  : editingCourseId
                  ? 'Save Course Changes'
                  : 'Create Course'}
              </button>
              {editingCourseId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingCourseId(null);
                    setCourseForm(EMPTY_COURSE);
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Lesson Upload Form */}
        <section className="card" aria-labelledby="lesson-form-heading">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <Upload size={20} color="var(--accent)" aria-hidden="true" />
            <h2 id="lesson-form-heading" style={{ margin: 0 }}>
              Upload Lesson
            </h2>
          </div>

          {courses.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>
              Create a course first to start uploading lessons.
            </p>
          ) : (
            <form className="form-stack" onSubmit={handleLessonSubmit}>
              <div className="form-group">
                <label htmlFor="target-course">Target course</label>
                <select
                  id="target-course"
                  className="form-control"
                  value={selectedCourse?._id || ''}
                  onChange={(e) => {
                    const found = courses.find((c) => c._id === e.target.value);
                    setSelectedCourse(found || null);
                  }}
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title} ({c.lessons?.length || 0} lessons)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="lesson-title">Lesson title</label>
                <input
                  id="lesson-title"
                  name="title"
                  type="text"
                  className="form-control"
                  required
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '0.85rem',
                }}
              >
                <div className="form-group">
                  <label htmlFor="lesson-type">Lesson type</label>
                  <select
                    id="lesson-type"
                    name="contentType"
                    className="form-control"
                    value={lessonForm.contentType}
                    onChange={(e) => setLessonForm((p) => ({ ...p, contentType: e.target.value }))}
                  >
                    <option value="video">Video</option>
                    <option value="article">Article / Notes</option>
                    <option value="document">Document / Slides</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="lesson-duration">Duration (min)</label>
                  <input
                    id="lesson-duration"
                    name="durationMinutes"
                    type="number"
                    min={1}
                    className="form-control"
                    value={lessonForm.durationMinutes}
                    onChange={(e) =>
                      setLessonForm((p) => ({ ...p, durationMinutes: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="lesson-desc">Short summary</label>
                <input
                  id="lesson-desc"
                  name="description"
                  type="text"
                  className="form-control"
                  value={lessonForm.description}
                  onChange={(e) => setLessonForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="lesson-video-url">Video embed / external URL (optional)</label>
                <input
                  id="lesson-video-url"
                  name="videoUrl"
                  type="url"
                  className="form-control"
                  placeholder="https://www.youtube.com/embed/..."
                  value={lessonForm.videoUrl}
                  onChange={(e) => setLessonForm((p) => ({ ...p, videoUrl: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="lesson-file-input">Upload lesson file (video, PDF, slides, zip)</label>
                <input
                  id="lesson-file-input"
                  type="file"
                  className="form-control"
                  style={{ paddingBlock: '0.55rem' }}
                  onChange={(e) => setLessonFile(e.target.files?.[0] || null)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="lesson-content">Written lesson content / notes</label>
                <textarea
                  id="lesson-content"
                  name="content"
                  className="form-control"
                  rows={3}
                  value={lessonForm.content}
                  onChange={(e) => setLessonForm((p) => ({ ...p, content: e.target.value }))}
                />
              </div>

              <button type="submit" className="btn btn-success" disabled={uploadingLesson}>
                <PlusCircle size={18} aria-hidden="true" />
                <span>{uploadingLesson ? 'Uploading...' : 'Upload Lesson to Course'}</span>
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Instructor Course List & Curriculum Management */}
      <section aria-labelledby="my-taught-courses">
        <h2 id="my-taught-courses">Your Courses ({courses.length})</h2>
        {loading ? (
          <LoadingState message="Loading your courses..." />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No courses created yet"
            description="Use the Create New Course form above to publish your first course and add lessons."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {courses.map((course) => (
              <article key={course._id} className="card">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.45rem' }}>
                      <span className="badge badge-blue">{course.category}</span>
                      <span className="badge badge-slate">{course.level}</span>
                      <span className={`badge ${course.isPublished ? 'badge-green' : 'badge-amber'}`}>
                        {course.isPublished ? 'Published' : 'Draft'}
                      </span>
                      <span className="badge badge-slate">{course.enrollmentCount || 0} students</span>
                    </div>
                    <h3 style={{ marginBottom: '0.3rem' }}>{course.title}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: 0 }}>
                      {course.description}
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <Link to={`/courses/${course._id}`} className="btn btn-secondary btn-sm">
                      <Eye size={15} aria-hidden="true" />
                      <span>Preview</span>
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleEditCourse(course)}
                    >
                      <Edit3 size={15} aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        setConfirmState({
                          open: true,
                          type: 'course',
                          courseId: course._id,
                          lessonId: null,
                          title: 'Delete this course?',
                          message: `Deleting "${course.title}" will permanently remove all its lessons and student enrollments.`,
                        })
                      }
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '1.1rem',
                    paddingTop: '1rem',
                    borderTop: '1px solid var(--border-light)',
                  }}
                >
                  <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                    Lessons ({course.lessons?.length || 0})
                  </strong>
                  {!course.lessons || course.lessons.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      No lessons uploaded yet.
                    </p>
                  ) : (
                    <ul
                      style={{
                        listStyle: 'none',
                        padding: 0,
                        margin: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                      }}
                    >
                      {course.lessons.map((lesson, idx) => (
                        <li
                          key={lesson._id}
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.55rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--surface-subtle)',
                            fontSize: '0.9rem',
                          }}
                        >
                          <span>
                            <strong>{idx + 1}.</strong> {lesson.title}{' '}
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                              ({lesson.contentType}, {lesson.durationMinutes} min
                              {lesson.fileName ? `, file: ${lesson.fileName}` : ''})
                            </span>
                          </span>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            aria-label={`Delete lesson ${lesson.title}`}
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                type: 'lesson',
                                courseId: course._id,
                                lessonId: lesson._id,
                                title: 'Delete this lesson?',
                                message: `Remove "${lesson.title}" from "${course.title}"?`,
                              })
                            }
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Confirm Delete"
        onConfirm={executeConfirmedDelete}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
