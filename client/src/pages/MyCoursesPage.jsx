import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { getMyCourses } from '../services/enrollmentService';
import CourseCard from '../components/CourseCard';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function MyCoursesPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'My Courses | LearnHub';
    let active = true;
    async function loadMyCourses() {
      try {
        const res = await getMyCourses();
        if (active) {
          setEnrollments(res.data.enrollments || []);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load your enrolled courses.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMyCourses();
    return () => {
      active = false;
    };
  }, []);

  const completedCount = enrollments.filter((e) => e.progress === 100).length;
  const avgProgress =
    enrollments.length > 0
      ? Math.round(enrollments.reduce((acc, item) => acc + (item.progress || 0), 0) / enrollments.length)
      : 0;

  const filtered = enrollments.filter((item) => {
    if (filter === 'completed') return item.progress === 100;
    if (filter === 'in-progress') return item.progress < 100;
    return true;
  });

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>My Enrolled Courses</h1>
          <p>Track your progress and jump back into your lessons.</p>
        </div>
        <Link to="/courses" className="btn btn-primary">
          Browse More Courses
        </Link>
      </div>

      <div className="stats-grid" style={{ marginBottom: '1.75rem' }}>
        <div className="stat-card">
          <div className="stat-value">{enrollments.length}</div>
          <div className="stat-label">Enrolled Courses</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{completedCount}</div>
          <div className="stat-label">Completed Courses</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{avgProgress}%</div>
          <div className="stat-label">Average Progress</div>
        </div>
      </div>

      <div className="tabs-bar" role="tablist" aria-label="Filter enrolled courses">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          className="tab-btn"
          onClick={() => setFilter('all')}
        >
          All ({enrollments.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'in-progress'}
          className="tab-btn"
          onClick={() => setFilter('in-progress')}
        >
          In Progress ({enrollments.length - completedCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'completed'}
          className="tab-btn"
          onClick={() => setFilter('completed')}
        >
          Completed ({completedCount})
        </button>
      </div>

      <AlertBanner type="error" message={error} />

      {loading ? (
        <LoadingState message="Loading your courses..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={enrollments.length === 0 ? 'No enrollments yet' : 'No courses in this view'}
          description={
            enrollments.length === 0
              ? 'You have not enrolled in any courses yet. Browse the catalog to start learning.'
              : 'No enrolled courses match the selected progress filter.'
          }
          action={
            enrollments.length === 0 ? (
              <Link to="/courses" className="btn btn-primary">
                Explore Course Catalog
              </Link>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => setFilter('all')}>
                Show All Enrolled
              </button>
            )
          }
        />
      ) : (
        <div className="grid-cards">
          {filtered.map((item) => (
            <CourseCard key={item._id} course={item.course} progress={item.progress} />
          ))}
        </div>
      )}
    </div>
  );
}
