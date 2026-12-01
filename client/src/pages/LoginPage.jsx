import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import AlertBanner from '../components/AlertBanner';

const DEMO_USERS = [
  { label: 'Student Demo', email: 'student@learnhub.com', password: 'Password123!' },
  { label: 'Instructor Demo', email: 'instructor@learnhub.com', password: 'Password123!' },
  { label: 'Admin Demo', email: 'admin@learnhub.com', password: 'Password123!' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Login | LearnHub';
  }, []);

  const isRouteAllowedForRole = (path, role) => {
    if (!path) return false;
    if (path.startsWith('/admin')) return role === 'admin';
    if (path.startsWith('/instructor')) return role === 'instructor';
    if (path.startsWith('/my-courses')) return role === 'student';
    return true;
  };

  const redirectByRole = (role) => {
    const from = location.state?.from;
    if (isRouteAllowedForRole(from, role)) return from;
    if (role === 'admin') return '/admin';
    if (role === 'instructor') return '/instructor';
    return '/my-courses';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await login({ email, password });
      addToast(`Welcome back, ${data.user.name}!`, 'success');
      navigate(redirectByRole(data.user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="card auth-card">
        <h1>Log In to LearnHub</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Access your courses, track progress, or manage your curriculum.
        </p>

        <AlertBanner type="error" message={error} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              name="email"
              type="email"
              className="form-control"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="password-wrap">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                autoComplete="current-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Log In'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.5rem',
            paddingTop: '1.15rem',
            borderTop: '1px solid var(--border-light)',
          }}
        >
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            Quick fill seeded demo accounts:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {DEMO_USERS.map((demo) => (
              <button
                key={demo.label}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword(demo.password);
                  setError('');
                }}
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>

        <p style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.92rem' }}>
          New to LearnHub? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
