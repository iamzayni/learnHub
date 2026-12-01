import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  PlayCircle,
  Users,
} from 'lucide-react';
import { getErrorMessage, resolveAssetUrl } from '../services/api';
import { getCourseById } from '../services/courseService';
import { enrollInCourse, updateLessonProgress } from '../services/enrollmentService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';

export default function CourseDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [updatingLessonId, setUpdatingLessonId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCourseById(id);
      const loadedCourse = res.data.course;
      setCourse(loadedCourse);
      setEnrollment(res.data.enrollment || null);
      document.title = `${loadedCourse.title} | LearnHub`;
      if (loadedCourse.lessons?.length > 0) {
        setActiveLessonId((prev) => prev || loadedCourse.lessons[0]._id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load course details.'));
      document.title = 'Course Not Found | LearnHub';
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/courses/${id}` } });
      return;
    }

    setEnrolling(true);
    setError('');
    setFeedback('');
    try {
      const res = await enrollInCourse(course._id);
      setEnrollment(res.data.enrollment);
      setCourse((prev) =>
        prev ? { ...prev, enrollmentCount: (prev.enrollmentCount || 0) + 1 } : prev
      );
      setFeedback(res.data.message);
      addToast(res.data.message, 'success');
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to enroll in this course.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleToggleLesson = async (lessonId, currentlyDone) => {
    setUpdatingLessonId(lessonId);
    setError('');
    try {
      const res = await updateLessonProgress(course._id, {
        lessonId,
        completed: !currentlyDone,
      });
      setEnrollment(res.data.enrollment);
      addToast(res.data.message, 'success');
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to update lesson progress.');
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setUpdatingLessonId(null);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <LoadingState message="Loading course details..." />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container page-section">
        <AlertBanner type="error" message={error || 'Course not found.'} />
        <Link to="/courses" className="btn btn-secondary">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Courses
        </Link>
      </div>
    );
  }

  const isOwnerOrAdmin =
    user && (user.role === 'admin' || String(course.instructor?._id) === String(user._id));
  const canViewContent = Boolean(enrollment || isOwnerOrAdmin);
  const completedSet = new Set((enrollment?.completedLessons || []).map(String));
  const activeLesson =
    course.lessons?.find((l) => String(l._id) === String(activeLessonId)) ||
    course.lessons?.[0] ||
    null;

  return (
    <div className="container page-section">
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/courses" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Courses
        </Link>
      </div>

      <AlertBanner type="error" message={error} />
      <AlertBanner type="success" message={feedback} />

      <section
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '1.75rem',
          alignItems: 'center',
          marginBottom: '2rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
            <span className="badge badge-blue">{course.category}</span>
            <span className="badge badge-slate">{course.level}</span>
            <span className="badge badge-green">
              {course.price > 0 ? `$${course.price}` : 'Free'}
            </span>
          </div>

          <h1>{course.title}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.02rem' }}>{course.description}</p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1.25rem',
              fontSize: '0.9rem',
              color: 'var(--text-muted)',
              marginBottom: '1.25rem',
            }}
          >
            <span>
              Instructor: <strong style={{ color: 'var(--text)' }}>{course.instructor?.name}</strong>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <BookOpen size={16} aria-hidden="true" />
              {course.lessons?.length || 0} lessons
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Users size={16} aria-hidden="true" />
              {course.enrollmentCount || 0} enrolled
            </span>
          </div>

          {enrollment ? (
            <div style={{ maxWidth: '420px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  marginBottom: '0.35rem',
                }}
              >
                <span>Your Course Progress</span>
                <span>{enrollment.progress}%</span>
              </div>
              <progress
                className="progress-bar"
                max={100}
                value={enrollment.progress}
                aria-label={`${course.title} completion progress: ${enrollment.progress}%`}
              />
              <p style={{ fontSize: '0.85rem', color: 'var(--accent)', marginTop: '0.5rem', marginBottom: 0 }}>
                {enrollment.progress === 100
                  ? 'Congratulations! You have completed all lessons.'
                  : `${completedSet.size} of ${course.lessons?.length || 0} lessons completed`}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              {(!isAuthenticated || user?.role === 'student') && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleEnroll}
                  disabled={enrolling}
                >
                  {enrolling
                    ? 'Enrolling...'
                    : isAuthenticated
                    ? 'Enroll in This Course'
                    : 'Log In to Enroll'}
                </button>
              )}
              {user?.role === 'instructor' &&
                String(course.instructor?._id) === String(user._id) && (
                  <Link to="/instructor" className="btn btn-secondary">
                    Manage Course &amp; Lessons
                  </Link>
                )}
              {user?.role === 'admin' && (
                <Link to="/admin" className="btn btn-secondary">
                  Manage in Admin Panel
                </Link>
              )}
            </div>
          )}
        </div>

        <div>
          {course.thumbnail ? (
            <img
              src={resolveAssetUrl(course.thumbnail)}
              alt={`${course.title} preview`}
              className="course-thumb"
              style={{ borderRadius: 'var(--radius-md)' }}
            />
          ) : (
            <div
              className="course-thumb-placeholder"
              style={{ borderRadius: 'var(--radius-md)' }}
              aria-hidden="true"
            >
              {course.title}
            </div>
          )}
        </div>
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '1.75rem',
          alignItems: 'start',
        }}
      >
        <div className="card">
          <h2>Course Curriculum ({course.lessons?.length || 0})</h2>
          {!course.lessons || course.lessons.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>
              No lessons have been uploaded for this course yet.
            </p>
          ) : (
            <ol
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
              }}
            >
              {course.lessons.map((lesson, idx) => {
                const isDone = completedSet.has(String(lesson._id));
                const isActive = String(activeLesson?._id) === String(lesson._id);
                return (
                  <li
                    key={lesson._id}
                    style={{
                      border: isActive
                        ? '1.5px solid var(--primary)'
                        : '1px solid var(--border-light)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.75rem 0.9rem',
                      background: isActive ? 'var(--primary-soft)' : 'var(--surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveLessonId(lesson._id)}
                      style={{
                        background: 'transparent',
                        border: 0,
                        padding: 0,
                        textAlign: 'start',
                        cursor: 'pointer',
                        flex: 1,
                        font: 'inherit',
                        color: 'inherit',
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>
                        {idx + 1}. {lesson.title}
                      </div>
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.65rem',
                          marginTop: '0.2rem',
                        }}
                      >
                        <span style={{ textTransform: 'capitalize' }}>{lesson.contentType}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                          <Clock size={13} aria-hidden="true" />
                          {lesson.durationMinutes || 10} min
                        </span>
                      </div>
                    </button>

                    {enrollment && (
                      <button
                        type="button"
                        className={`btn btn-sm ${isDone ? 'btn-success' : 'btn-secondary'}`}
                        onClick={() => handleToggleLesson(lesson._id, isDone)}
                        disabled={updatingLessonId === lesson._id}
                        aria-label={
                          isDone
                            ? `Mark ${lesson.title} incomplete`
                            : `Mark ${lesson.title} complete`
                        }
                      >
                        {isDone ? (
                          <CheckCircle2 size={16} aria-hidden="true" />
                        ) : (
                          <Circle size={16} aria-hidden="true" />
                        )}
                        <span>{isDone ? 'Done' : 'Complete'}</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="card">
          <h2>Lesson Viewer</h2>
          {!activeLesson ? (
            <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>
              Select a lesson from the curriculum to view details.
            </p>
          ) : !canViewContent ? (
            <div>
              <h3 style={{ marginBottom: '0.5rem' }}>{activeLesson.title}</h3>
              <p style={{ color: 'var(--text-muted)' }}>
                {activeLesson.description || 'Enroll in this course to unlock full lesson materials.'}
              </p>
              <AlertBanner
                type="info"
                message="Enroll in this course to watch videos, read full lesson notes, download uploaded files, and track your completion progress."
              />
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                {activeLesson.contentType === 'video' ? (
                  <PlayCircle size={20} color="var(--primary)" aria-hidden="true" />
                ) : (
                  <FileText size={20} color="var(--primary)" aria-hidden="true" />
                )}
                <h3 style={{ margin: 0 }}>{activeLesson.title}</h3>
              </div>

              {activeLesson.description && (
                <p style={{ color: 'var(--text-muted)' }}>{activeLesson.description}</p>
              )}

              {activeLesson.videoUrl && (
                <div style={{ marginBlock: '1rem' }}>
                  {activeLesson.videoUrl.includes('youtube.com/embed') ||
                  activeLesson.videoUrl.includes('player.vimeo.com') ? (
                    <iframe
                      title={`${activeLesson.title} video`}
                      src={activeLesson.videoUrl}
                      style={{
                        width: '100%',
                        aspectRatio: '16 / 9',
                        border: 0,
                        borderRadius: 'var(--radius-sm)',
                      }}
                      allowFullScreen
                    />
                  ) : (
                    <a
                      href={activeLesson.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                    >
                      Open Video Resource
                    </a>
                  )}
                </div>
              )}

              {activeLesson.fileUrl && (
                <div style={{ marginBlock: '1rem' }}>
                  {/\.(mp4|webm|mov)$/i.test(activeLesson.fileUrl) ? (
                    <video
                      controls
                      src={resolveAssetUrl(activeLesson.fileUrl)}
                      style={{
                        width: '100%',
                        borderRadius: 'var(--radius-sm)',
                        background: '#000',
                      }}
                    />
                  ) : /\.(png|jpg|jpeg|webp)$/i.test(activeLesson.fileUrl) ? (
                    <img
                      src={resolveAssetUrl(activeLesson.fileUrl)}
                      alt={activeLesson.fileName || activeLesson.title}
                      style={{ maxWidth: '100%', borderRadius: 'var(--radius-sm)' }}
                    />
                  ) : (
                    <a
                      href={resolveAssetUrl(activeLesson.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                    >
                      <FileText size={16} aria-hidden="true" />
                      Download Material ({activeLesson.fileName || 'Attachment'})
                    </a>
                  )}
                </div>
              )}

              {activeLesson.content && (
                <div
                  style={{
                    background: 'var(--surface-subtle)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {activeLesson.content}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
