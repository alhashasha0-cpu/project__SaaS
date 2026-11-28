import { useState } from "react";
const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";
import "../Register.css";

function Register({ onBackToLogin }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    setLoading(true);

    const response = await fetch(`${API_BASE_URL}/api/register/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: username,
        email: email,
        password: password,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Registration failed.");
      setLoading(false);
      return;
    }
    console.log("Register response:", data);
    setLoading(false);
    onBackToLogin();
  };
  return (
    <div className="register-page">
      <div className="register-page-logo">
        <span>✦</span>
        Core<span>Pulse</span>
      </div>
      <div className="register-container">
        {" "}
        <form onSubmit={handleRegister}>
          <label htmlFor="username">username</label>
          <input
            id="username"
            type="text"
            placeholder="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="You@exampl.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="*********"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <label htmlFor="confirmPassword">confirm Password</label>
          <input
            id="confirmPassword"
            type="password"
            placeholder="**********"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          {error && <p>{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
          <button type="button" onClick={() => onBackToLogin()}>
            Back to Login
          </button>
        </form>
      </div>
    </div>
  );
}
export default Register;
