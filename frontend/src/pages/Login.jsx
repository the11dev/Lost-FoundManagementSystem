import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.email || !formData.password) {
      return setError("Email and password are required.");
    }

    setLoading(true);
    try {
      const res = await api.post("/login", formData);
      const { token, student } = res.data;

      localStorage.setItem("token", token);
      localStorage.setItem("student", JSON.stringify(student));

      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Login failed. Please try again.";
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
              <i className="bi bi-search-heart-fill"></i>
            </div>
            <h1 className="auth-title">Welcome Back</h1>
            <p className="auth-subtitle">Sign in to Lost &amp; Found portal</p>
          </div>

          {/* Alert */}
          {error && (
            <div className="alert alert-danger d-flex align-items-center gap-2" role="alert">
              <i className="bi bi-exclamation-triangle-fill"></i>
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-floating mb-3">
              <input
                type="email"
                className="form-control"
                id="login-email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                required
              />
              <label htmlFor="login-email">
                <i className="bi bi-envelope me-2"></i>Email Address
              </label>
            </div>

            <div className="form-floating mb-4">
              <input
                type="password"
                className="form-control"
                id="login-password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <label htmlFor="login-password">
                <i className="bi bi-lock me-2"></i>Password
              </label>
            </div>

            <button
              type="submit"
              id="login-submit-btn"
              className="btn btn-primary auth-btn w-100"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" />
                  Signing In...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2"></i>Sign In
                </>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Don&apos;t have an account? <Link to="/register" className="auth-link">Register here</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
