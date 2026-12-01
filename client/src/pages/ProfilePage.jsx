import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProfileSettings from '../components/ProfileSettings';

function getDashboardLink(role) {
  if (role === 'admin') return { to: '/admin', label: 'Back to Admin Panel' };
  if (role === 'instructor') return { to: '/instructor', label: 'Back to Instructor Studio' };
  return { to: '/my-courses', label: 'Back to My Courses' };
}

export default function ProfilePage() {
  const { user } = useAuth();
  const backLink = getDashboardLink(user?.role);

  useEffect(() => {
    document.title = 'My Profile | LearnHub';
  }, []);

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Account Settings &amp; Profile</h1>
          <p>
            {user?.role === 'admin'
              ? 'Manage your administrator profile details, email address, and password.'
              : 'Manage your display name, bio, and account password.'}
          </p>
        </div>
        <Link to={backLink.to} className="btn btn-secondary">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{backLink.label}</span>
        </Link>
      </div>

      <ProfileSettings />
    </div>
  );
}
