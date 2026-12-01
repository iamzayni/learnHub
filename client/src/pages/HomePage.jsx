import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, ShieldCheck, Users } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { getCourses } from '../services/courseService';
import { useAuth } from '../context/AuthContext';
import CourseCard from '../components/CourseCard';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Home | LearnHub';
    let active = true;
    async function loadFeatured() {
      try {
        const res = await getCourses();
        if (active) {
          setCourses((res.data.courses || []).slice(0, 3));
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load featured courses.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-blue" style={{ marginBottom: '1rem' }}>
              MERN Learning Management System
            </span>
            <h1>Master modern tech skills with structured, hands-on courses.</h1>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-muted)', maxWidth: '58ch' }}>
              LearnHub connects ambitious learners with expert instructors. Track lesson-by-lesson
              progress, upload and manage rich curricula, and oversee platform analytics in one
              unified workspace.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '1.5rem' }}>
              <Link to="/courses" className="btn btn-primary">
                <span>Explore Courses</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              {isAuthenticated ? (
                <Link
                  to={
                    user.role === 'admin'
                      ? '/admin'
                      : user.role === 'instructor'
                      ? '/instructor'
                      : '/my-courses'
                  }
                  className="btn btn-secondary"
                >
                  Go to Your Dashboard
                </Link>
              ) : (
                <Link to="/register" className="btn btn-secondary">
                  Create Free Account
                </Link>
              )}
            </div>
          </div>

          <div className="card" style={{ boxShadow: 'var(--shadow-lg)' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Built for Every Role</h2>
            <div className="form-stack" style={{ gap: '0.85rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <BookOpen size={20} color="var(--primary)" aria-hidden="true" style={{ flexShrink: 0, marginTop: '3px' }} />
                <div>
                  <strong>Students</strong>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Browse courses, enroll with one click, and track completion progress.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <Award size={20} color="var(--accent)" aria-hidden="true" style={{ flexShrink: 0, marginTop: '3px' }} />
                <div>
                  <strong>Instructors</strong>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Create, edit, and delete courses and upload video or document lessons.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <ShieldCheck size={20} color="var(--warning)" aria-hidden="true" style={{ flexShrink: 0, marginTop: '3px' }} />
                <div>
                  <strong>Admins</strong>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Manage platform users, moderate courses, and inspect real-time analytics.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container page-section">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div>
            <h2 style={{ marginBottom: '0.25rem' }}>Featured Courses</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              Start learning right away or sign in to track your progress.
            </p>
          </div>
          <Link to="/courses" className="btn btn-secondary">
            <span>View All Courses</span>
            <Users size={16} aria-hidden="true" />
          </Link>
        </div>

        <AlertBanner type="error" message={error} />

        {loading ? (
          <LoadingState message="Loading featured courses..." />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No published courses yet"
            description="Courses created by instructors will appear here as soon as they are published."
            action={
              !isAuthenticated ? (
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="grid-cards">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
