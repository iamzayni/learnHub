import { useEffect, useId, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Save, UserCog } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import AlertBanner from './AlertBanner';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  autoComplete,
  hint,
  error,
  minLength,
  required = true,
  inputRef,
}) {
  const [visible, setVisible] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <span id={hintId} className="form-hint">
          {hint}
        </span>
      )}
      <div className="password-wrap">
        <input
          ref={inputRef}
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          className="form-control"
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : 'false'}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
        />
        <button
          type="button"
          className="password-toggle"
          aria-pressed={visible}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          onClick={() => setVisible((prev) => !prev)}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {error && (
        <span id={errorId} className="form-error">
          {error}
        </span>
      )}
    </div>
  );
}

export default function ProfileSettings({ onProfileUpdated }) {
  const { user, updateProfile, changePassword } = useAuth();
  const { addToast } = useToast();
  const uid = useId();

  const isAdmin = user?.role === 'admin';

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [profileTouched, setProfileTouched] = useState({});
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordTouched, setPasswordTouched] = useState({});
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFormKey, setPasswordFormKey] = useState(0);

  const nameInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const currentPassRef = useRef(null);
  const newPassRef = useRef(null);
  const confirmPassRef = useRef(null);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setBio(user?.bio || '');
  }, [user?.name, user?.email, user?.bio]);

  const validateProfileField = (field, nextValues = { name, email }) => {
    if (field === 'name') {
      const trimmed = nextValues.name.trim();
      if (!trimmed) return 'Please enter your full name.';
      if (trimmed.length < 2) return 'Name must be at least 2 characters.';
      if (trimmed.length > 80) return 'Name cannot exceed 80 characters.';
      return '';
    }
    if (field === 'email' && isAdmin) {
      const trimmed = nextValues.email.trim();
      if (!trimmed) return 'Please enter an email address.';
      if (!EMAIL_REGEX.test(trimmed)) return 'Enter an email address in the format you@example.com.';
      return '';
    }
    return '';
  };

  const handleProfileBlur = (field) => {
    setProfileTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateProfileField(field);
    setProfileFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileStatus({ type: '', message: '' });

    const nextErrors = {
      name: validateProfileField('name'),
      email: validateProfileField('email'),
    };
    setProfileTouched({ name: true, email: true });
    setProfileFieldErrors(nextErrors);

    if (nextErrors.name) {
      nameInputRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailInputRef.current?.focus();
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        name: name.trim(),
        bio: bio.trim(),
      };
      if (isAdmin) {
        payload.email = email.trim();
      }
      const data = await updateProfile(payload);
      setProfileStatus({ type: 'success', message: data.message || 'Profile updated successfully.' });
      addToast(data.message || 'Profile updated successfully.', 'success');
      if (onProfileUpdated) {
        await onProfileUpdated(data.user);
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to update profile.');
      setProfileStatus({ type: 'error', message: msg });
      addToast(msg, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const validatePasswordField = (field, values = { currentPassword, newPassword, confirmPassword }) => {
    if (field === 'currentPassword') {
      return values.currentPassword ? '' : 'Please enter your current password.';
    }
    if (field === 'newPassword') {
      if (!values.newPassword) return 'Please enter a new password.';
      if (values.newPassword.length < 6) return 'New password must be at least 6 characters.';
      return '';
    }
    if (field === 'confirmPassword') {
      if (!values.confirmPassword) return 'Please confirm your new password.';
      if (values.confirmPassword !== values.newPassword) return 'New passwords do not match.';
      return '';
    }
    return '';
  };

  const handlePasswordBlur = (field) => {
    setPasswordTouched((prev) => ({ ...prev, [field]: true }));
    const err = validatePasswordField(field);
    setPasswordFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordStatus({ type: '', message: '' });

    const nextErrors = {
      currentPassword: validatePasswordField('currentPassword'),
      newPassword: validatePasswordField('newPassword'),
      confirmPassword: validatePasswordField('confirmPassword'),
    };
    setPasswordTouched({ currentPassword: true, newPassword: true, confirmPassword: true });
    setPasswordFieldErrors(nextErrors);

    if (nextErrors.currentPassword) {
      currentPassRef.current?.focus();
      return;
    }
    if (nextErrors.newPassword) {
      newPassRef.current?.focus();
      return;
    }
    if (nextErrors.confirmPassword) {
      confirmPassRef.current?.focus();
      return;
    }

    setSavingPassword(true);
    try {
      const data = await changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordTouched({});
      setPasswordFieldErrors({});
      setPasswordFormKey((prev) => prev + 1);
      setPasswordStatus({ type: 'success', message: data.message || 'Password updated successfully.' });
      addToast(data.message || 'Password updated successfully.', 'success');
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to update password.');
      setPasswordStatus({ type: 'error', message: msg });
      addToast(msg, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const profileHeadingId = `${uid}-profile-heading`;
  const passwordHeadingId = `${uid}-password-heading`;
  const nameId = `${uid}-name`;
  const emailId = `${uid}-email`;
  const bioId = `${uid}-bio`;

  return (
    <div className="profile-grid">
      <section className="card" aria-labelledby={profileHeadingId}>
        <div className="profile-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <UserCog size={20} color="var(--primary)" aria-hidden="true" />
            <h2 id={profileHeadingId} style={{ margin: 0 }}>
              Profile Information
            </h2>
          </div>
          <span className="role-tag">{user?.role}</span>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          {isAdmin
            ? 'Update your administrator display name, email address, and bio.'
            : 'Update your display name and bio. Your email address is managed by an administrator.'}
        </p>

        <AlertBanner type={profileStatus.type || 'info'} message={profileStatus.message} />

        <form
          className="form-stack"
          method="post"
          aria-labelledby={profileHeadingId}
          noValidate
          onSubmit={handleProfileSubmit}
        >
          <div className="form-group">
            <label htmlFor={nameId}>Full name</label>
            <input
              ref={nameInputRef}
              id={nameId}
              name="name"
              type="text"
              className="form-control"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              aria-invalid={profileTouched.name && profileFieldErrors.name ? 'true' : 'false'}
              aria-describedby={profileFieldErrors.name ? `${nameId}-error` : undefined}
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                setName(next);
                if (profileTouched.name) {
                  setProfileFieldErrors((prev) => ({
                    ...prev,
                    name: validateProfileField('name', { name: next, email }),
                  }));
                }
              }}
              onBlur={() => handleProfileBlur('name')}
            />
            {profileTouched.name && profileFieldErrors.name && (
              <span id={`${nameId}-error`} className="form-error">
                {profileFieldErrors.name}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor={emailId}>Email address</label>
            <span id={`${emailId}-hint`} className="form-hint">
              {isAdmin
                ? 'Used to sign in to your administrator account.'
                : 'Read-only: only administrators can modify account email addresses.'}
            </span>
            <input
              ref={emailInputRef}
              id={emailId}
              name="email"
              type="email"
              className="form-control"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              readOnly={!isAdmin}
              required={isAdmin}
              aria-invalid={isAdmin && profileTouched.email && profileFieldErrors.email ? 'true' : 'false'}
              aria-describedby={
                [
                  `${emailId}-hint`,
                  isAdmin && profileFieldErrors.email ? `${emailId}-error` : '',
                ]
                  .filter(Boolean)
                  .join(' ')
              }
              value={email}
              onChange={(e) => {
                if (!isAdmin) return;
                const next = e.target.value;
                setEmail(next);
                if (profileTouched.email) {
                  setProfileFieldErrors((prev) => ({
                    ...prev,
                    email: validateProfileField('email', { name, email: next }),
                  }));
                }
              }}
              onBlur={() => {
                if (isAdmin) handleProfileBlur('email');
              }}
            />
            {isAdmin && profileTouched.email && profileFieldErrors.email && (
              <span id={`${emailId}-error`} className="form-error">
                {profileFieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor={bioId}>Short bio (optional)</label>
            <span id={`${bioId}-hint`} className="form-hint">
              Up to 400 characters.
            </span>
            <textarea
              id={bioId}
              name="bio"
              className="form-control"
              rows={3}
              maxLength={400}
              aria-describedby={`${bioId}-hint`}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} aria-hidden="true" />
              <span>{savingProfile ? 'Saving changes...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="card" aria-labelledby={passwordHeadingId}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.5rem' }}>
          <KeyRound size={20} color="var(--accent)" aria-hidden="true" />
          <h2 id={passwordHeadingId} style={{ margin: 0 }}>
            Change Password
          </h2>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Confirm your current password to set a new password for your account.
        </p>

        <AlertBanner type={passwordStatus.type || 'info'} message={passwordStatus.message} />

        <form
          key={passwordFormKey}
          className="form-stack"
          method="post"
          aria-labelledby={passwordHeadingId}
          noValidate
          onSubmit={handlePasswordSubmit}
        >
          <PasswordField
            inputRef={currentPassRef}
            id={`${uid}-current-password`}
            name="currentPassword"
            label="Current password"
            autoComplete="current-password"
            value={currentPassword}
            error={passwordTouched.currentPassword ? passwordFieldErrors.currentPassword : ''}
            onChange={(e) => {
              const next = e.target.value;
              setCurrentPassword(next);
              if (passwordTouched.currentPassword) {
                setPasswordFieldErrors((prev) => ({
                  ...prev,
                  currentPassword: validatePasswordField('currentPassword', {
                    currentPassword: next,
                    newPassword,
                    confirmPassword,
                  }),
                }));
              }
            }}
            onBlur={() => handlePasswordBlur('currentPassword')}
          />

          <PasswordField
            inputRef={newPassRef}
            id={`${uid}-new-password`}
            name="newPassword"
            label="New password"
            autoComplete="new-password"
            hint="Minimum 6 characters."
            minLength={6}
            value={newPassword}
            error={passwordTouched.newPassword ? passwordFieldErrors.newPassword : ''}
            onChange={(e) => {
              const next = e.target.value;
              setNewPassword(next);
              if (passwordTouched.newPassword || passwordTouched.confirmPassword) {
                setPasswordFieldErrors((prev) => ({
                  ...prev,
                  newPassword: passwordTouched.newPassword
                    ? validatePasswordField('newPassword', {
                        currentPassword,
                        newPassword: next,
                        confirmPassword,
                      })
                    : prev.newPassword,
                  confirmPassword: passwordTouched.confirmPassword
                    ? validatePasswordField('confirmPassword', {
                        currentPassword,
                        newPassword: next,
                        confirmPassword,
                      })
                    : prev.confirmPassword,
                }));
              }
            }}
            onBlur={() => handlePasswordBlur('newPassword')}
          />

          <PasswordField
            inputRef={confirmPassRef}
            id={`${uid}-confirm-password`}
            name="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            minLength={6}
            value={confirmPassword}
            error={passwordTouched.confirmPassword ? passwordFieldErrors.confirmPassword : ''}
            onChange={(e) => {
              const next = e.target.value;
              setConfirmPassword(next);
              if (passwordTouched.confirmPassword) {
                setPasswordFieldErrors((prev) => ({
                  ...prev,
                  confirmPassword: validatePasswordField('confirmPassword', {
                    currentPassword,
                    newPassword,
                    confirmPassword: next,
                  }),
                }));
              }
            }}
            onBlur={() => handlePasswordBlur('confirmPassword')}
          />

          <div>
            <button type="submit" className="btn btn-success" disabled={savingPassword}>
              <KeyRound size={16} aria-hidden="true" />
              <span>{savingPassword ? 'Updating password...' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
