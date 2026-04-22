import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const COURSES = [
  "Computer Science",
  "Information Technology",
  "Data Science",
  "Artificial Intelligence",
  "Cybersecurity",
  "Software Engineering",
  "Electronics Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Business Administration",
];

const Dashboard = () => {
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);

  // Password update state
  const [pwForm, setPwForm] = useState({ oldPassword: "", newPassword: "" });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");

  // Course update state
  const [courseForm, setCourseForm] = useState({ course: "" });
  const [courseLoading, setCourseLoading] = useState(false);
  const [courseError, setCourseError] = useState("");
  const [courseSuccess, setCourseSuccess] = useState("");

  // Fetch student data on mount
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get("/dashboard");
        setStudent(res.data.student);
        setCourseForm({ course: res.data.student.course });
      } catch (err) {
        console.error("Dashboard fetch error:", err);
        // The axios interceptor handles 401 redirect
      } finally {
        setPageLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    navigate("/login");
  };

  const handlePwChange = (e) => {
    setPwForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setPwError("");
    setPwSuccess("");
  };

  const handlePwSubmit = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (!pwForm.oldPassword || !pwForm.newPassword) {
      return setPwError("Both password fields are required.");
    }
    if (pwForm.newPassword.length < 6) {
      return setPwError("New password must be at least 6 characters.");
    }

    setPwLoading(true);
    try {
      const res = await api.put("/update-password", pwForm);
      setPwSuccess(res.data.message);
      setPwForm({ oldPassword: "", newPassword: "" });
    } catch (err) {
      setPwError(err.response?.data?.message || "Failed to update password.");
    } finally {
      setPwLoading(false);
    }
  };

  const handleCourseChange = (e) => {
    setCourseForm({ course: e.target.value });
    setCourseError("");
    setCourseSuccess("");
  };

  const handleCourseSubmit = async (e) => {
    e.preventDefault();
    setCourseError("");
    setCourseSuccess("");

    if (!courseForm.course) {
      return setCourseError("Please select a course.");
    }

    setCourseLoading(true);
    try {
      const res = await api.put("/update-course", courseForm);
      setCourseSuccess(res.data.message);
      setStudent(res.data.student);
    } catch (err) {
      setCourseError(err.response?.data?.message || "Failed to update course.");
    } finally {
      setCourseLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100 dashboard-page">
        <div className="text-center">
          <div className="spinner-border text-primary" style={{ width: "3rem", height: "3rem" }} role="status" />
          <p className="mt-3 text-muted fw-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* Navbar */}
      <nav className="navbar navbar-expand-lg dashboard-navbar">
        <div className="container">
          <a className="navbar-brand d-flex align-items-center gap-2" href="#">
            <span className="navbar-logo-icon">
              <i className="bi bi-mortarboard-fill"></i>
            </span>
            <span className="navbar-brand-text">StudentPortal</span>
          </a>

          <div className="ms-auto d-flex align-items-center gap-3">
            <div className="navbar-student-info d-none d-md-flex align-items-center gap-2">
              <div className="student-avatar">
                {student?.name?.charAt(0).toUpperCase()}
              </div>
              <span className="student-name-nav">{student?.name}</span>
            </div>
            <button
              id="logout-btn"
              className="btn btn-outline-danger btn-sm logout-btn"
              onClick={handleLogout}
            >
              <i className="bi bi-box-arrow-right me-1"></i>Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container py-4">
        {/* Welcome Banner */}
        <div className="welcome-banner animate-in">
          <div className="welcome-content">
            <h2 className="welcome-title">
              Welcome back, <span className="highlight-name">{student?.name?.split(" ")[0]}</span>! 👋
            </h2>
            <p className="welcome-sub">Here&apos;s your student profile overview</p>
          </div>
          <div className="welcome-illustration">
            <i className="bi bi-mortarboard-fill"></i>
          </div>
        </div>

        {/* Profile Info Cards */}
        <div className="row g-4 mb-4">
          <div className="col-md-4">
            <div className="info-card animate-in" style={{ animationDelay: "0.1s" }}>
              <div className="info-icon-wrap" style={{ background: "rgba(99, 102, 241, 0.15)" }}>
                <i className="bi bi-person-fill" style={{ color: "#6366f1" }}></i>
              </div>
              <div>
                <p className="info-label">Full Name</p>
                <p className="info-value">{student?.name}</p>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="info-card animate-in" style={{ animationDelay: "0.2s" }}>
              <div className="info-icon-wrap" style={{ background: "rgba(16, 185, 129, 0.15)" }}>
                <i className="bi bi-envelope-fill" style={{ color: "#10b981" }}></i>
              </div>
              <div>
                <p className="info-label">Email Address</p>
                <p className="info-value">{student?.email}</p>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="info-card animate-in" style={{ animationDelay: "0.3s" }}>
              <div className="info-icon-wrap" style={{ background: "rgba(245, 158, 11, 0.15)" }}>
                <i className="bi bi-book-fill" style={{ color: "#f59e0b" }}></i>
              </div>
              <div>
                <p className="info-label">Current Course</p>
                <p className="info-value">{student?.course}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Cards Row */}
        <div className="row g-4">
          {/* Update Password */}
          <div className="col-lg-6">
            <div className="action-card animate-in" style={{ animationDelay: "0.4s" }}>
              <div className="action-card-header">
                <div className="action-icon-wrap">
                  <i className="bi bi-key-fill"></i>
                </div>
                <div>
                  <h5 className="action-title">Update Password</h5>
                  <p className="action-subtitle">Change your account password</p>
                </div>
              </div>

              {pwError && (
                <div className="alert alert-danger d-flex align-items-center gap-2 py-2">
                  <i className="bi bi-exclamation-triangle-fill"></i>
                  <small>{pwError}</small>
                </div>
              )}
              {pwSuccess && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2">
                  <i className="bi bi-check-circle-fill"></i>
                  <small>{pwSuccess}</small>
                </div>
              )}

              <form onSubmit={handlePwSubmit}>
                <div className="form-floating mb-3">
                  <input
                    type="password"
                    className="form-control"
                    id="old-password"
                    name="oldPassword"
                    placeholder="Old Password"
                    value={pwForm.oldPassword}
                    onChange={handlePwChange}
                  />
                  <label htmlFor="old-password">Current Password</label>
                </div>
                <div className="form-floating mb-3">
                  <input
                    type="password"
                    className="form-control"
                    id="new-password"
                    name="newPassword"
                    placeholder="New Password"
                    value={pwForm.newPassword}
                    onChange={handlePwChange}
                  />
                  <label htmlFor="new-password">New Password (min 6 chars)</label>
                </div>
                <button
                  type="submit"
                  id="update-password-btn"
                  className="btn btn-primary w-100"
                  disabled={pwLoading}
                >
                  {pwLoading ? (
                    <><span className="spinner-border spinner-border-sm me-2" />Updating...</>
                  ) : (
                    <><i className="bi bi-shield-lock me-2"></i>Update Password</>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Update Course */}
          <div className="col-lg-6">
            <div className="action-card animate-in" style={{ animationDelay: "0.5s" }}>
              <div className="action-card-header">
                <div className="action-icon-wrap" style={{ background: "rgba(245, 158, 11, 0.15)", color: "#f59e0b" }}>
                  <i className="bi bi-book-fill"></i>
                </div>
                <div>
                  <h5 className="action-title">Change Course</h5>
                  <p className="action-subtitle">Update your enrolled course</p>
                </div>
              </div>

              {courseError && (
                <div className="alert alert-danger d-flex align-items-center gap-2 py-2">
                  <i className="bi bi-exclamation-triangle-fill"></i>
                  <small>{courseError}</small>
                </div>
              )}
              {courseSuccess && (
                <div className="alert alert-success d-flex align-items-center gap-2 py-2">
                  <i className="bi bi-check-circle-fill"></i>
                  <small>{courseSuccess}</small>
                </div>
              )}

              <form onSubmit={handleCourseSubmit}>
                <div className="form-floating mb-3">
                  <select
                    className="form-select"
                    id="update-course"
                    name="course"
                    value={courseForm.course}
                    onChange={handleCourseChange}
                  >
                    <option value="">Choose a course...</option>
                    {COURSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <label htmlFor="update-course">Select New Course</label>
                </div>

                <div className="current-course-badge mb-3">
                  <i className="bi bi-info-circle me-2"></i>
                  Current: <strong>{student?.course}</strong>
                </div>

                <button
                  type="submit"
                  id="update-course-btn"
                  className="btn btn-warning w-100 text-dark"
                  disabled={courseLoading}
                >
                  {courseLoading ? (
                    <><span className="spinner-border spinner-border-sm me-2" />Updating...</>
                  ) : (
                    <><i className="bi bi-arrow-repeat me-2"></i>Update Course</>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
