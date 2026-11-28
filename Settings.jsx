import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import "./Settings.css";

const API_URL = "https://thereafter-covered-columns-bookmark.trycloudflare.com";

const tabs = [
  { id: "profile", icon: "♙", label: "Profile" },
  { id: "security", icon: "♙", label: "Security" },
  { id: "preferences", icon: "☷", label: "Preferences" },
];

export default function Settings({ onBackToDashboard }) {
  const [activeTab, setActiveTab] = useState("profile");
  const [theme, setTheme] = useState(
    localStorage.getItem("settings_theme") || "dark",
  );

  const [profile, setProfile] = useState({
    username: "",
    email: "",
    role: "Customer",
    status: "Active",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });

  const [passwordMessage, setPasswordMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

        const response = await apiFetch(`${API_URL}/api/users/me/`);
        const contentType = response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
          throw new Error("The server returned an invalid response.");
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Could not load account details.");
        }

        if (!cancelled) {
          setProfile({
            username: data.username || data.email || "",
            email: data.email || "",
            role: data.role || "Customer",
            status: data.status || "Active",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load account details.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  function selectTheme(value) {
    setTheme(value);
    localStorage.setItem("settings_theme", value);
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordMessage("");

    if (passwords.next !== passwords.confirm) {
      setPasswordMessage("New passwords do not match.");
      return;
    }

    if (passwords.next.length < 8) {
      setPasswordMessage("Password must be at least 8 characters.");
      return;
    }

    try {
      const response = await apiFetch(`${API_URL}/api/change-password/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          current_password: passwords.current,
          new_password: passwords.next,
          confirm_password: passwords.confirm,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Failed to change password.",
        );
      }

      setPasswordMessage("Password changed successfully.");

      setPasswords({
        current: "",
        next: "",
        confirm: "",
      });
    } catch (error) {
      setPasswordMessage(
        error.message || "Something went wrong. Please try again.",
      );
    }
  }

  return (
    <div className={`settings-page theme-${theme}`}>
      <div className="settings-heading">
        <button
          className="settings-back"
          onClick={onBackToDashboard}
          type="button"
        >
          <span>←</span> Back to Dashboard
        </button>
        <h1>Settings</h1>
        <p>Manage your account, security, and preferences.</p>
      </div>

      {error && <div className="settings-alert">{error}</div>}

      <div className="settings-layout">
        <aside className="settings-tabs">
          <p className="settings-overline">YOUR ACCOUNT</p>

          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`settings-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="settings-tab-icon">{tab.icon}</span>
              <span>{tab.label}</span>
              <span className="settings-chevron">›</span>
            </button>
          ))}

          <div className="settings-account-label">
            <span className="settings-status-dot" />
            <div>
              <strong>CorePulse Account</strong>
              <small>Account preferences</small>
            </div>
          </div>
        </aside>

        <main className="settings-content">
          {activeTab === "profile" && (
            <section className="settings-card">
              <div className="settings-card-heading">
                <div>
                  <span className="settings-overline">PROFILE INFORMATION</span>
                  <h2>Account Details</h2>
                  <p>View and manage your account information.</p>
                </div>

                <div className="settings-small-avatar">
                  {(profile.username || "A").charAt(0).toUpperCase()}
                </div>
              </div>

              {loading ? (
                <p className="settings-loading">Loading account details...</p>
              ) : (
                <>
                  <div className="settings-user">
                    <div className="settings-avatar">
                      {(profile.username || "A").charAt(0).toUpperCase()}
                    </div>

                    <div className="settings-user-info">
                      <h3>{profile.username || "User"}</h3>
                      <span className="settings-role-badge">
                        {profile.role}
                      </span>
                      <p>CorePulse account member</p>
                    </div>
                  </div>

                  <div className="settings-fields">
                    <div className="settings-field">
                      <label>Username</label>
                      <div className="settings-value">
                        <span className="settings-field-icon">♙</span>
                        <span>{profile.username || "—"}</span>
                      </div>
                    </div>

                    <div className="settings-field">
                      <label>Email address</label>
                      <div className="settings-value">
                        <span className="settings-field-icon">✉</span>
                        <span>{profile.email || "—"}</span>
                      </div>
                    </div>

                    <div className="settings-field">
                      <label>Account role</label>
                      <div className="settings-value">
                        <span className="settings-field-icon">♕</span>
                        <span>{profile.role}</span>
                      </div>
                    </div>

                    <div className="settings-field">
                      <label>Account status</label>
                      <div className="settings-value">
                        <span className="settings-status-dot" />
                        <span>{profile.status}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="settings-card-footer">
                Your account information is managed securely by CorePulse.
              </div>
            </section>
          )}

          {activeTab === "security" && (
            <section className="settings-card">
              <span className="settings-overline">SECURITY</span>
              <h2>Change Password</h2>
              <p>Keep your account secure by using a strong password.</p>

              <form
                className="settings-password-form"
                onSubmit={handlePasswordSubmit}
              >
                <div className="settings-password-fields">
                  <div className="settings-field">
                    <label htmlFor="current-password">Current Password</label>
                    <input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter current password"
                      value={passwords.current}
                      onChange={(e) =>
                        setPasswords({
                          ...passwords,
                          current: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="new-password">New Password</label>
                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter new password"
                      value={passwords.next}
                      onChange={(e) =>
                        setPasswords({
                          ...passwords,
                          next: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="settings-field">
                    <label htmlFor="confirm-password">
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                      value={passwords.confirm}
                      onChange={(e) =>
                        setPasswords({
                          ...passwords,
                          confirm: e.target.value,
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <button className="settings-primary-button" type="submit">
                  Update Password
                </button>

                {passwordMessage && (
                  <p
                    className={`settings-message ${
                      passwordMessage !== "Password changed successfully."
                        ? "error"
                        : ""
                    }`}
                    role="status"
                  >
                    {passwordMessage}
                  </p>
                )}
              </form>

              <div className="settings-password-requirements">
                <h3>♧ Password Requirements</h3>
                <p>○ At least 8 characters</p>
                <p>○ Include uppercase letter</p>
                <p>○ Include lowercase letter</p>
                <p>○ Include a number</p>
                <p>○ Include a special character</p>
              </div>
            </section>
          )}

          {activeTab === "preferences" && (
            <section className="settings-card">
              <span className="settings-overline">PREFERENCES</span>
              <h2>Appearance</h2>
              <p>Choose your preferred interface theme and display settings.</p>

              <div className="settings-theme-grid">
                <button
                  type="button"
                  className={`settings-theme-option ${
                    theme === "dark" ? "selected" : ""
                  }`}
                  onClick={() => selectTheme("dark")}
                >
                  <span className="settings-theme-icon">☾</span>
                  <span className="settings-theme-copy">
                    <strong>Dark Theme</strong>
                    <small>A modern dark interface (recommended)</small>
                  </span>
                  <span className="settings-theme-check">
                    {theme === "dark" ? "✓" : "○"}
                  </span>
                </button>

                <button
                  type="button"
                  className={`settings-theme-option ${
                    theme === "light" ? "selected" : ""
                  }`}
                  onClick={() => selectTheme("light")}
                >
                  <span className="settings-theme-icon">☼</span>
                  <span className="settings-theme-copy">
                    <strong>Light Theme</strong>
                    <small>A clean light interface</small>
                  </span>
                  <span className="settings-theme-check">
                    {theme === "light" ? "✓" : "○"}
                  </span>
                </button>
              </div>
            </section>
          )}

          <div className="settings-security-summary">
            <div className="settings-summary-heading">
              <div>
                <span className="settings-overline">ACCOUNT SECURITY</span>
                <h2>Security Overview</h2>
                <p>Keep your account protected.</p>
              </div>
              <span className="settings-security-check">✓</span>
            </div>

            <div className="settings-security-row">
              <div>
                <strong>Password protection</strong>
                <p>Authentication is handled by your account login.</p>
              </div>
              <span className="settings-auth-badge">JWT AUTH</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
