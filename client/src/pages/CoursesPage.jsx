import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { getCourses } from '../services/courseService';
import CourseCard from '../components/CourseCard';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

const CATEGORIES = [
  'All',
  'Web Development',
  'Data Science',
  'UI/UX Design',
  'Cloud & DevOps',
  'Mobile Development',
  'Cybersecurity',
  'Business & Product',
];

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [hasActiveFilters, setHasActiveFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCourses = useCallback(async (params = {}) => {
    setLoading(true);
    setError('');
    setHasActiveFilters(Boolean(params.search || params.category || params.level));
    try {
      const res = await getCourses(params);
      setCourses(res.data.courses || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load courses.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Courses | LearnHub';
    fetchCourses({});
  }, [fetchCourses]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchCourses({
      search: search.trim() || undefined,
      category: category !== 'All' ? category : undefined,
      level: level !== 'All' ? level : undefined,
    });
  };

  const handleReset = () => {
    setSearch('');
    setCategory('All');
    setLevel('All');
    fetchCourses({});
  };

  return (
    <div className="container page-section">
      <h1>Course Catalog</h1>
      <p style={{ color: 'var(--text-muted)', maxWidth: '62ch', marginBottom: '1.5rem' }}>
        Browse all published courses on LearnHub. Filter by topic or skill level to find your next
        learning milestone.
      </p>

      <search>
        <form className="filter-bar" onSubmit={handleFilterSubmit}>
          <div className="form-group">
            <label htmlFor="course-search">Search courses</label>
            <input
              id="course-search"
              name="search"
              type="search"
              className="form-control"
              placeholder="Search by title, topic, or keyword"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="course-category">Category</label>
            <select
              id="course-category"
              name="category"
              className="form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="course-level">Level</label>
            <select
              id="course-level"
              name="level"
              className="form-control"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-primary">
              Apply Filters
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Reset
            </button>
          </div>
        </form>
      </search>

      <AlertBanner type="error" message={error} />

      {loading ? (
        <LoadingState message="Loading courses..." />
      ) : courses.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={Search}
            title="No courses found"
            description="No courses matched your current filters. Try resetting or searching another keyword."
            action={
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
                Reset Filters
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No published courses yet"
            description="Courses created by instructors will appear here as soon as they are published."
          />
        )
      ) : (
        <>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            Showing {courses.length} {courses.length === 1 ? 'course' : 'courses'}
          </p>
          <div className="grid-cards">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
