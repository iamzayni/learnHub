import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AlertBanner from './AlertBanner';
import LoadingState from './LoadingState';

function getRoleDashboard(role) {
  if (role === 'admin') return '/admin';
  if (role === 'instructor') return '/instructor';
  return '/my-courses';
}

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-section">
        <LoadingState message="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="container page-section">
        <div className="card" style={{ maxWidth: '600px', marginInline: 'auto' }}>
          <h1>Access Denied</h1>
          <AlertBanner
            type="error"
            message={`Your current role (${user.role}) does not have permission to view this page. Required role: ${allowedRoles.join(' or ')}.`}
          />
          <Link to={getRoleDashboard(user.role)} className="btn btn-primary">
            Go to Your Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
