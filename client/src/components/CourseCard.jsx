import { Link } from 'react-router-dom';
import { BookOpen, Users } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';

export default function CourseCard({ course, progress }) {
  const lessonCount = course.lessons?.length || 0;
  const priceLabel = course.price > 0 ? `$${course.price}` : 'Free';
  const thumbnailUrl = resolveAssetUrl(course.thumbnail);

  return (
    <article className="course-card">
      {thumbnailUrl ? (
        <img
          src={thumbnailUrl}
          alt={`${course.title} thumbnail`}
          className="course-thumb"
          loading="lazy"
        />
      ) : (
        <div className="course-thumb-placeholder" aria-hidden="true">
          {course.category}
        </div>
      )}

      <div className="course-body">
        <div className="course-meta-row">
          <span className="badge badge-blue">{course.category}</span>
          <span className="badge badge-slate">{course.level}</span>
        </div>

        <h3 style={{ marginBlock: '0.25rem 0' }}>
          <Link to={`/courses/${course._id}`} style={{ color: 'inherit' }}>
            {course.title}
          </Link>
        </h3>

        <p
          style={{
            color: 'var(--text-muted)',
            fontSize: '0.9rem',
            marginBottom: '0.25rem',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {course.description}
        </p>

        <div
          style={{
            fontSize: '0.84rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            marginTop: 'auto',
          }}
        >
          <span>By {course.instructor?.name || 'LearnHub Instructor'}</span>
          <span style={{ fontWeight: 700, color: 'var(--text)' }}>{priceLabel}</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            fontSize: '0.82rem',
            color: 'var(--text-muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <BookOpen size={15} aria-hidden="true" />
            {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Users size={15} aria-hidden="true" />
            {course.enrollmentCount || 0} enrolled
          </span>
        </div>

        {typeof progress === 'number' && (
          <div style={{ marginTop: '0.25rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.82rem',
                fontWeight: 600,
                marginBottom: '0.25rem',
              }}
            >
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <progress
              className="progress-bar"
              max={100}
              value={progress}
              aria-label={`${course.title} completion progress: ${progress}%`}
            />
          </div>
        )}

        <Link
          to={`/courses/${course._id}`}
          className="btn btn-secondary"
          style={{ marginTop: '0.35rem', width: '100%' }}
        >
          {typeof progress === 'number' ? 'Continue Learning' : 'View Course'}
        </Link>
      </div>
    </article>
  );
}
