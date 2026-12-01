import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    addToast('You have been logged out.', 'info');
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="container navbar-inner">
        <Link to="/" className="brand-link" onClick={closeMenu}>
          <span className="brand-badge" aria-hidden="true">
            <GraduationCap size={20} />
          </span>
          <span>LearnHub</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
        </button>

        <nav
          id="primary-navigation"
          aria-label="Primary"
          className={`nav-links-wrap ${menuOpen ? 'is-open' : ''}`}
        >
          <ul className="nav-list">
            <li>
              <NavLink to="/" end className="nav-link" onClick={closeMenu}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/courses" className="nav-link" onClick={closeMenu}>
                Courses
              </NavLink>
            </li>
            {isAuthenticated && user.role === 'student' && (
              <li>
                <NavLink to="/my-courses" className="nav-link" onClick={closeMenu}>
                  My Courses
                </NavLink>
              </li>
            )}
            {isAuthenticated && user.role === 'instructor' && (
              <li>
                <NavLink to="/instructor" className="nav-link" onClick={closeMenu}>
                  Instructor Studio
                </NavLink>
              </li>
            )}
            {isAuthenticated && user.role === 'admin' && (
              <li>
                <NavLink to="/admin" className="nav-link" onClick={closeMenu}>
                  Admin Panel
                </NavLink>
              </li>
            )}
            {isAuthenticated && (
              <li>
                <NavLink to="/profile" className="nav-link" onClick={closeMenu}>
                  Profile
                </NavLink>
              </li>
            )}
          </ul>

          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="user-pill user-pill-link"
                  aria-label={`Open profile settings for ${user.name}`}
                  onClick={closeMenu}
                >
                  <span>{user.name}</span>
                  <span className="role-tag">{user.role}</span>
                </Link>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  <LogOut size={16} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
