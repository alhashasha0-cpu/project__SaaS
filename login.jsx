import { useState } from "react";

function Login({ onLogin, onBack, onRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "https://thereafter-covered-columns-bookmark.trycloudflare.com/api/token/",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email: email,
            password: password,
          }),
        },
      );

      const data = await response.json();
      console.log("JWT RESPONSE:", data);

      if (!response.ok) {
        throw new Error(
          data.detail ||
            data.non_field_errors?.[0] ||
            "Invalid email or password.",
        );
      }
      // Save JWT tokens
      localStorage.setItem("access_token", data.access);
      localStorage.setItem("refresh_token", data.refresh);
      localStorage.setItem("user_email", email.trim());

      console.log("EMAIL INPUT:", JSON.stringify(email));
      console.log(
        "EMAIL STORED:",
        JSON.stringify(localStorage.getItem("user_email")),
      );
      console.log("Login successful:", data);

      // Tell App.jsx that login succeeded
      if (onLogin) {
        onLogin(data);
      }
    } catch (err) {
      console.error("Login error:", err);

      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Back */}

      <button className="back-btn" onClick={onBack}>
        ← Back to Home
      </button>

      {/* Login Card */}

      <div className="login-card">
        {/* Logo */}

        <div className="login-logo">
          <span>✦</span>
          Core<span>Pulse</span>
        </div>

        {/* Header */}

        <div className="login-header">
          <div className="login-label">WELCOME BACK</div>

          <h1>Sign in to your account</h1>

          <p>Manage your business and digital services from one place.</p>
        </div>

        {/* Error */}

        {error && <div className="login-error">{error}</div>}

        {/* Form */}

        <form onSubmit={handleSubmit}>
          {/* Email */}

          <div className="input-group">
            <label htmlFor="email">Email</label>

            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Password */}

          <div className="input-group">
            <div className="password-label">
              <label htmlFor="password">Password</label>

              <button
                type="button"
                className="forgot-btn"
                onClick={() => alert("Password recovery will be added soon.")}
              >
                Forgot password?
              </button>
            </div>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {/* Login Button */}

          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}

            {!loading && <span>→</span>}
          </button>
        </form>

        {/* Divider */}

        <div className="login-divider">
          <span></span>

          <p>OR</p>

          <span></span>
        </div>

        {/* Register */}

        <button className="register-link" onClick={() => onRegister()}>
          Don't have an account?
          <strong> Create one</strong>
        </button>
      </div>

      {/* Footer */}

      <p className="login-footer">© 2026 CorePulse. All rights reserved.</p>
    </div>
  );
}

export default Login;
