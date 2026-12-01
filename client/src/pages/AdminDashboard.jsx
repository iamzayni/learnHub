import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, BookOpen, Eye, Trash2, UserCog, Users } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import {
  deleteUser,
  getAdminCourses,
  getAnalytics,
  getUsers,
  updateUser,
} from '../services/adminService';
import { deleteCourse, updateCourse } from '../services/courseService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AlertBanner from '../components/AlertBanner';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingState from '../components/LoadingState';
import ProfileSettings from '../components/ProfileSettings';

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [confirmState, setConfirmState] = useState({
    open: false,
    kind: null,
    id: null,
    title: '',
    message: '',
  });

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, usersRes, coursesRes] = await Promise.all([
        getAnalytics(),
        getUsers(),
        getAdminCourses(),
      ]);
      setAnalytics(analyticsRes.data.analytics);
      setUsers(usersRes.data.users || []);
      setCourses(coursesRes.data.courses || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load admin dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Admin Dashboard | LearnHub';
    loadAdminData();
  }, [loadAdminData]);

  const handleUserUpdate = async (userId, patch) => {
    try {
      const res = await updateUser(userId, patch);
      addToast(res.data.message, 'success');
      await loadAdminData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to update user.'), 'error');
    }
  };

  const handleToggleCoursePublish = async (course) => {
    try {
      const res = await updateCourse(course._id, {
        isPublished: !course.isPublished,
      });
      addToast(res.data.message, 'success');
      await loadAdminData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to update course visibility.'), 'error');
    }
  };

  const executeConfirmedDelete = async () => {
    const { kind, id } = confirmState;
    setConfirmState((prev) => ({ ...prev, open: false }));

    try {
      if (kind === 'user') {
        const res = await deleteUser(id);
        addToast(res.data.message, 'success');
      } else if (kind === 'course') {
        const res = await deleteCourse(id);
        addToast(res.data.message, 'success');
      }
      await loadAdminData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Delete operation failed.'), 'error');
    }
  };

  return (
    <div className="container page-section">
      <h1>Admin Control Center</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        Monitor platform-wide analytics, manage user accounts and roles, and moderate courses.
      </p>

      <AlertBanner type="error" message={error} />

      <div className="tabs-bar" role="tablist" aria-label="Admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analytics'}
          className="tab-btn"
          onClick={() => setActiveTab('analytics')}
        >
          <BarChart3 size={16} aria-hidden="true" style={{ marginInlineEnd: '0.35rem', verticalAlign: '-2px' }} />
          Analytics
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          className="tab-btn"
          onClick={() => setActiveTab('users')}
        >
          <Users size={16} aria-hidden="true" style={{ marginInlineEnd: '0.35rem', verticalAlign: '-2px' }} />
          Users ({users.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'courses'}
          className="tab-btn"
          onClick={() => setActiveTab('courses')}
        >
          <BookOpen size={16} aria-hidden="true" style={{ marginInlineEnd: '0.35rem', verticalAlign: '-2px' }} />
          Courses ({courses.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          className="tab-btn"
          onClick={() => setActiveTab('profile')}
        >
          <UserCog size={16} aria-hidden="true" style={{ marginInlineEnd: '0.35rem', verticalAlign: '-2px' }} />
          Admin Profile
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading platform analytics..." />
      ) : (
        <>
          {activeTab === 'analytics' && analytics && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-value">{analytics.totalUsers}</div>
                  <div className="stat-label">
                    Total Users ({analytics.roles.student} students, {analytics.roles.instructor}{' '}
                    instructors, {analytics.roles.admin} admins)
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{analytics.totalCourses}</div>
                  <div className="stat-label">
                    Total Courses ({analytics.publishedCourses} published)
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{analytics.totalEnrollments}</div>
                  <div className="stat-label">
                    Total Enrollments ({analytics.completedEnrollments} completed)
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{analytics.avgProgress}%</div>
                  <div className="stat-label">Platform Average Progress</div>
                </div>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-labelledby="top-courses-caption"
                className="table-wrapper"
              >
                <table className="data-table">
                  <caption id="top-courses-caption">Top Courses by Enrollment</caption>
                  <thead>
                    <tr>
                      <th scope="col">Course</th>
                      <th scope="col">Category</th>
                      <th scope="col">Level</th>
                      <th scope="col">Enrollments</th>
                      <th scope="col">Avg Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.topCourses.length === 0 ? (
                      <tr>
                        <td colSpan={5}>No enrollment data yet.</td>
                      </tr>
                    ) : (
                      analytics.topCourses.map((item) => (
                        <tr key={item._id}>
                          <td data-label="Course">
                            <Link to={`/courses/${item._id}`} style={{ fontWeight: 600 }}>
                              {item.title}
                            </Link>
                          </td>
                          <td data-label="Category">{item.category}</td>
                          <td data-label="Level">{item.level}</td>
                          <td data-label="Enrollments">{item.enrollments}</td>
                          <td data-label="Avg Progress">{item.avgProgress}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-labelledby="recent-enrollments-caption"
                className="table-wrapper"
              >
                <table className="data-table">
                  <caption id="recent-enrollments-caption">Recent Enrollments</caption>
                  <thead>
                    <tr>
                      <th scope="col">Student</th>
                      <th scope="col">Course</th>
                      <th scope="col">Progress</th>
                      <th scope="col">Enrolled Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.recentEnrollments.length === 0 ? (
                      <tr>
                        <td colSpan={4}>No recent enrollments recorded.</td>
                      </tr>
                    ) : (
                      analytics.recentEnrollments.map((enr) => (
                        <tr key={enr._id}>
                          <td data-label="Student">{enr.student?.name}</td>
                          <td data-label="Course">{enr.course?.title}</td>
                          <td data-label="Progress">{enr.progress}%</td>
                          <td data-label="Enrolled Date">
                            {new Date(enr.enrolledAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="users-table-caption"
              className="table-wrapper"
            >
              <table className="data-table">
                <caption id="users-table-caption">Manage Registered Users</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No registered users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isSelf = String(u._id) === String(currentUser?._id);
                      return (
                        <tr key={u._id}>
                          <td data-label="Name">
                            <strong>{u.name}</strong> {isSelf && <span className="badge badge-blue">You</span>}
                          </td>
                          <td data-label="Email">{u.email}</td>
                          <td data-label="Role">
                            <label className="visually-hidden" htmlFor={`role-select-${u._id}`}>
                              Role for {u.name}
                            </label>
                            <select
                              id={`role-select-${u._id}`}
                              className="form-control"
                              style={{ minBlockSize: '38px', padding: '0.25rem 0.5rem' }}
                              value={u.role}
                              disabled={isSelf}
                              onChange={(e) => handleUserUpdate(u._id, { role: e.target.value })}
                            >
                              <option value="student">Student</option>
                              <option value="instructor">Instructor</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td data-label="Status">
                            <span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>
                              {u.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td data-label="Actions">
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={isSelf}
                                onClick={() => handleUserUpdate(u._id, { isActive: !u.isActive })}
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={isSelf}
                                aria-label={`Delete user ${u.name}`}
                                onClick={() =>
                                  setConfirmState({
                                    open: true,
                                    kind: 'user',
                                    id: u._id,
                                    title: 'Delete this user?',
                                    message: `Permanently delete ${u.name} (${u.email}) and their associated enrollments or courses?`,
                                  })
                                }
                              >
                                <Trash2 size={14} aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'courses' && (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="admin-courses-caption"
              className="table-wrapper"
            >
              <table className="data-table">
                <caption id="admin-courses-caption">Manage Platform Courses</caption>
                <thead>
                  <tr>
                    <th scope="col">Course Title</th>
                    <th scope="col">Instructor</th>
                    <th scope="col">Category</th>
                    <th scope="col">Enrollments</th>
                    <th scope="col">Visibility</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No courses available on the platform yet.
                      </td>
                    </tr>
                  ) : (
                    courses.map((c) => (
                      <tr key={c._id}>
                        <td data-label="Course Title">
                          <strong>{c.title}</strong>
                        </td>
                        <td data-label="Instructor">{c.instructor?.name || 'Unknown'}</td>
                        <td data-label="Category">{c.category}</td>
                        <td data-label="Enrollments">{c.enrollmentCount || 0}</td>
                        <td data-label="Visibility">
                          <span className={`badge ${c.isPublished ? 'badge-green' : 'badge-amber'}`}>
                            {c.isPublished ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                            <Link to={`/courses/${c._id}`} className="btn btn-secondary btn-sm">
                              <Eye size={14} aria-hidden="true" />
                              <span>View</span>
                            </Link>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleToggleCoursePublish(c)}
                            >
                              {c.isPublished ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              aria-label={`Delete course ${c.title}`}
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  kind: 'course',
                                  id: c._id,
                                  title: 'Delete this course?',
                                  message: `Permanently delete "${c.title}" and all associated student enrollments?`,
                                })
                              }
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'profile' && (
            <ProfileSettings
              onProfileUpdated={async () => {
                await loadAdminData();
              }}
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Confirm Delete"
        onConfirm={executeConfirmedDelete}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
