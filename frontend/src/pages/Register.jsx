import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    course: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.name || !formData.email || !formData.password || !formData.course) {
      return setError("All fields are required.");
    }

    if (formData.password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    setLoading(true);
    try {
      const res = await api.post("/register", formData);
      setSuccess(res.data.message + " Redirecting to login...");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-shapes">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
      </div>

      <div className="container d-flex justify-content-center align-items-center min-vh-100">
        <div className="auth-card animate-in">
          {/* Header */}
          <div className="auth-header">
            <div className="auth-icon">
              <i className="bi bi-person-plus-fill"></i>
            </div>
            <h1 className="auth-title">Create Account</h1>
            <p className="auth-subtitle">Join our student portal today</p>
          </div>

          {/* Alerts */}
          {error && (
            <div className="alert alert-danger d-flex align-items-center gap-2" role="alert">
              <i className="bi bi-exclamation-triangle-fill"></i>
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="alert alert-success d-flex align-items-center gap-2" role="alert">
              <i className="bi bi-check-circle-fill"></i>
              <span>{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-floating mb-3">
              <input
                type="text"
                className="form-control"
                id="reg-name"
                name="name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleChange}
                required
              />
              <label htmlFor="reg-name">
                <i className="bi bi-person me-2"></i>Full Name
              </label>
            </div>

            <div className="form-floating mb-3">
              <input
                type="email"
                className="form-control"
                id="reg-email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                required
              />
              <label htmlFor="reg-email">
                <i className="bi bi-envelope me-2"></i>Email Address
              </label>
            </div>

            <div className="form-floating mb-3">
              <input
                type="password"
                className="form-control"
                id="reg-password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <label htmlFor="reg-password">
                <i className="bi bi-lock me-2"></i>Password (min 6 chars)
              </label>
            </div>

            <div className="form-floating mb-4">
              <select
                className="form-select"
                id="reg-course"
                name="course"
                value={formData.course}
                onChange={handleChange}
                required
              >
                <option value="">Choose your course...</option>
                {COURSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <label htmlFor="reg-course">
                <i className="bi bi-book me-2"></i>Course
              </label>
            </div>

            <button
              type="submit"
              id="reg-submit-btn"
              className="btn btn-primary auth-btn w-100"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  Creating Account...
                </>
              ) : (
                <>
                  <i className="bi bi-person-plus me-2"></i>Register
                </>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Already have an account? <Link to="/login" className="auth-link">Sign In</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
