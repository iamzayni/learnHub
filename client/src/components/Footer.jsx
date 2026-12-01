import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { isAuthenticated, user } = useAuth();

  return (
    <footer className="site-footer">
      <div
        className="container"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <p style={{ margin: 0 }}>
          <strong>LearnHub</strong> &mdash; Full-Stack MERN Learning Management System
        </p>
        <nav aria-label="Footer" style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
          <Link to="/">Home</Link>
          <Link to="/courses">Courses</Link>
          {isAuthenticated && user?.role === 'student' && (
            <Link to="/my-courses">My Courses</Link>
          )}
          {isAuthenticated && user?.role === 'instructor' && (
            <Link to="/instructor">Instructor Studio</Link>
          )}
          {isAuthenticated && user?.role === 'admin' && (
            <Link to="/admin">Admin Panel</Link>
          )}
          {!isAuthenticated && (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
