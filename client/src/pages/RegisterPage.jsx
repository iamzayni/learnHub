import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import AlertBanner from '../components/AlertBanner';

export default function RegisterPage() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [bio, setBio] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Register | LearnHub';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await register({ name, email, password, role, bio });
      addToast('Account created! Welcome to LearnHub.', 'success');
      navigate(data.user.role === 'instructor' ? '/instructor' : '/my-courses', {
        replace: true,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please verify your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="card auth-card">
        <h1>Create Your Account</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Join LearnHub as a Student or Instructor to start learning or teaching.
        </p>

        <AlertBanner type="error" message={error} />

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              name="name"
              type="text"
              className="form-control"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email address</label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-password">Password</label>
            <span id="reg-password-hint" className="form-hint">
              Minimum 6 characters.
            </span>
            <div className="password-wrap">
              <input
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                autoComplete="new-password"
                aria-describedby="reg-password-hint"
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

          <fieldset className="radio-group">
            <legend style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '0.45rem' }}>
              Account role
            </legend>
            <label className="radio-card" htmlFor="role-student">
              <input
                id="role-student"
                type="radio"
                name="role"
                value="student"
                checked={role === 'student'}
                onChange={(e) => setRole(e.target.value)}
              />
              <span>Student</span>
            </label>
            <label className="radio-card" htmlFor="role-instructor">
              <input
                id="role-instructor"
                type="radio"
                name="role"
                value="instructor"
                checked={role === 'instructor'}
                onChange={(e) => setRole(e.target.value)}
              />
              <span>Instructor</span>
            </label>
          </fieldset>

          <div className="form-group">
            <label htmlFor="reg-bio">Short bio (optional)</label>
            <textarea
              id="reg-bio"
              name="bio"
              className="form-control"
              rows={2}
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.92rem' }}>
          Already registered? <Link to="/login">Log in instead</Link>
        </p>
      </div>
    </div>
  );
}
