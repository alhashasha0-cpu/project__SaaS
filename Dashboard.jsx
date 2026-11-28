import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import "./Dashboard.css";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

function Dashboard({
  onLogout,
  onOpenQRMenu,
  onOpenBusinessCard,
  onOpenLoyaltyCard,
  onOpenSubscription,
  onOpenPayments,
  onOpenSettings,
  plans = [],
}) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [subscription, setSubscription] = useState(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);

  const [activeServices, setActiveServices] = useState(0);
  const [servicesLoading, setServicesLoading] = useState(true);

  const [totalPaid, setTotalPaid] = useState(0);
  const [paymentsLoading, setPaymentsLoading] = useState(true);

  const [qrVisits, setQrVisits] = useState(0);
  const [qrVisitsLoading, setQrVisitsLoading] = useState(true);

  const [businessCardVisits, setBusinessCardVisits] = useState(0);
  const [businessCardVisitsLoading, setBusinessCardVisitsLoading] =
    useState(true);

  const [qrMenuActive, setQrMenuActive] = useState(false);
  const [businessCardActive, setBusinessCardActive] = useState(false);
  const [loyaltyCardActive, setLoyaltyCardActive] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const email = user?.email || "";
  const features = Array.isArray(user?.features) ? user.features : [];

  const canUseQRMenu = features.includes("qr_menu");
  const canUseBusinessCard = features.includes("business_card");
  const canUseLoyalty = features.includes("loyalty");

  const planName = user?.plan
    ? user.plan.charAt(0).toUpperCase() + user.plan.slice(1)
    : "Free";

  const currentPlan = plans.find(
    (plan) => plan.name?.toLowerCase() === user?.plan?.toLowerCase(),
  );

  const subscriptionStatus = subscription?.status
    ? subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)
    : "No Active Subscription";

  // -----------------------------------------------------
  // CURRENT USER
  // -----------------------------------------------------

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Please log in to continue.");
        }

        const response = await apiFetch(`${API_BASE_URL}/api/users/me/`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Your session has expired. Please log in again."
              : "Failed to fetch user data.",
          );
        }

        const data = await response.json();

        setUser(data);
        setErrorMessage("");
      } catch (error) {
        console.error("Dashboard user error:", error);
        setErrorMessage(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  // -----------------------------------------------------
  // SUBSCRIPTION
  // -----------------------------------------------------

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const token = localStorage.getItem("access_token");

        const response = await apiFetch(`${API_BASE_URL}/api/subscriptions/`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch subscription.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Unexpected subscription response.");
        }

        const activeSubscription = data
          .filter((item) => item.status === "active")
          .sort((a, b) => {
            if (a.start_date !== b.start_date) {
              return new Date(b.start_date) - new Date(a.start_date);
            }

            return b.id - a.id;
          })[0];

        setSubscription(activeSubscription || null);
      } catch (error) {
        console.error("Dashboard subscription error:", error);
      } finally {
        setSubscriptionLoading(false);
      }
    };

    fetchSubscription();
  }, []);

  // -----------------------------------------------------
  // SERVICES
  // -----------------------------------------------------

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const fetchServices = async () => {
      setServicesLoading(true);

      try {
        const token = localStorage.getItem("access_token");

        const headers = {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        };

        let qrActive = false;
        let businessActive = false;
        let loyaltyActive = false;

        if (canUseQRMenu) {
          const response = await apiFetch(`${API_BASE_URL}/api/qr-menus/`, {
            method: "GET",
            headers,
          });

          if (!response.ok) {
            throw new Error("Failed to fetch QR Menus.");
          }

          const data = await response.json();
          qrActive = Array.isArray(data) && data.length > 0;
        }

        if (canUseBusinessCard) {
          const response = await apiFetch(
            `${API_BASE_URL}/api/business-cards/`,
            {
              method: "GET",
              headers,
            },
          );

          if (!response.ok) {
            throw new Error("Failed to fetch Business Cards.");
          }

          const data = await response.json();
          businessActive = Array.isArray(data) && data.length > 0;
        }

        if (canUseLoyalty) {
          const response = await apiFetch(
            `${API_BASE_URL}/api/loyalty-cards/`,
            {
              method: "GET",
              headers,
            },
          );

          if (!response.ok) {
            throw new Error("Failed to fetch Loyalty Cards.");
          }

          const data = await response.json();
          loyaltyActive = Array.isArray(data) && data.length > 0;
        }

        if (!cancelled) {
          setQrMenuActive(qrActive);
          setBusinessCardActive(businessActive);
          setLoyaltyCardActive(loyaltyActive);

          setActiveServices(
            Number(qrActive) + Number(businessActive) + Number(loyaltyActive),
          );
        }
      } catch (error) {
        console.error("Dashboard services error:", error);

        if (!cancelled) {
          setQrMenuActive(false);
          setBusinessCardActive(false);
          setLoyaltyCardActive(false);
          setActiveServices(0);
        }
      } finally {
        if (!cancelled) {
          setServicesLoading(false);
        }
      }
    };

    fetchServices();

    return () => {
      cancelled = true;
    };
  }, [user, canUseQRMenu, canUseBusinessCard, canUseLoyalty]);

  // -----------------------------------------------------
  // PAYMENTS
  // -----------------------------------------------------

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const token = localStorage.getItem("access_token");

        const response = await apiFetch(`${API_BASE_URL}/api/payments/`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch payments.");
        }

        const data = await response.json();
        console.log("Payments API response:", data);

        if (!Array.isArray(data)) {
          throw new Error("Unexpected payments response.");
        }

        const paidTotal = data
          .filter((payment) => payment.status === "paid")
          .reduce((total, payment) => total + Number(payment.amount || 0), 0);

        setTotalPaid(paidTotal);
      } catch (error) {
        console.error("Dashboard payments error:", error);
        setTotalPaid(0);
      } finally {
        setPaymentsLoading(false);
      }
    };

    fetchPayments();
  }, []);

  // QR MENU ANALYTICS
  useEffect(() => {
    let cancelled = false;

    const fetchQRAnalytics = async () => {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Missing access token.");
        }

        const response = await apiFetch(
          `${API_BASE_URL}/api/qr-menus/analytics/`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error("Failed to fetch QR analytics.");
        }

        const data = await response.json();

        if (!cancelled) {
          setQrVisits(Number(data.visits_count) || 0);
        }
      } catch (error) {
        console.error("Dashboard QR analytics error:", error);

        if (!cancelled) {
          setQrVisits(0);
        }
      } finally {
        if (!cancelled) {
          setQrVisitsLoading(false);
        }
      }
    };

    fetchQRAnalytics();

    return () => {
      cancelled = true;
    };
  }, []);

  // BUSINESS CARD ANALYTICS
  useEffect(() => {
    let cancelled = false;

    const fetchBusinessCardAnalytics = async () => {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Missing access token.");
        }

        const response = await apiFetch(
          `${API_BASE_URL}/api/business-cards/analytics/`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error("Failed to fetch Business Card analytics.");
        }

        const data = await response.json();

        if (!cancelled) {
          setBusinessCardVisits(Number(data.visits_count) || 0);
        }
      } catch (error) {
        console.error("Dashboard Business Card analytics error:", error);

        if (!cancelled) {
          setBusinessCardVisits(0);
        }
      } finally {
        if (!cancelled) {
          setBusinessCardVisitsLoading(false);
        }
      }
    };

    fetchBusinessCardAnalytics();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="cp-dashboard-page">
        <main className="cp-dashboard-content">
          <p>Loading your dashboard...</p>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="cp-dashboard-page">
        <main className="cp-dashboard-content">
          <p>{errorMessage || "Unable to load your account."}</p>
          <button onClick={onLogout}>Back to Login</button>
        </main>
      </div>
    );
  }

  return (
    <div className="cp-dashboard-page">
      <aside className="cp-dashboard-sidebar">
        <div className="cp-dashboard-logo">
          <span>✦</span>
          Core<span>Pulse</span>
        </div>

        <nav className="cp-dashboard-nav">
          <button className="cp-dashboard-nav-item active">Dashboard</button>

          {canUseQRMenu && (
            <button className="cp-dashboard-nav-item" onClick={onOpenQRMenu}>
              QR Menu
            </button>
          )}

          {canUseBusinessCard && (
            <button
              className="cp-dashboard-nav-item"
              onClick={onOpenBusinessCard}
            >
              Business Card
            </button>
          )}

          {canUseLoyalty && (
            <button
              className="cp-dashboard-nav-item"
              onClick={onOpenLoyaltyCard}
            >
              Loyalty Stamps
            </button>
          )}

          <button
            className="cp-dashboard-nav-item"
            onClick={onOpenSubscription}
          >
            Subscription
          </button>

          <button className="cp-dashboard-nav-item" onClick={onOpenPayments}>
            Payments
          </button>
          <button className="cp-dashboard-nav-item" onClick={onOpenSettings}>
            ⚙ Settings
          </button>
        </nav>

        <button className="cp-dashboard-logout" onClick={onLogout}>
          ← Logout
        </button>
      </aside>

      <main className="cp-dashboard-content">
        <header className="cp-dashboard-header">
          <div>
            <div className="cp-dashboard-label">CUSTOMER DASHBOARD</div>

            <h1>Welcome back</h1>

            <p>Manage your CorePulse services from one place.</p>
          </div>

          <div className="cp-dashboard-profile">
            <div className="cp-profile-avatar">
              {(user.username || "A").charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user.username || "Customer"}</strong>
              <span>{email || "Customer"}</span>
            </div>
          </div>
        </header>

        <section className="cp-dashboard-stats">
          <div className="cp-dashboard-stat-card">
            <div className="cp-dashboard-stat-top">
              <span>Active Services</span>
            </div>
            <strong>{servicesLoading ? "..." : activeServices}</strong>
            <small>{servicesLoading ? "Loading..." : "Services enabled"}</small>
          </div>

          <div className="cp-dashboard-stat-card">
            <div className="cp-dashboard-stat-top">
              <span>Subscription</span>
            </div>
            <strong>{subscriptionLoading ? "..." : planName}</strong>
            <small>
              {subscriptionLoading
                ? "Loading..."
                : `${subscriptionStatus} plan`}
            </small>
          </div>

          <div className="cp-dashboard-stat-card">
            <div className="cp-dashboard-stat-top">
              <span>Total Payments</span>
            </div>
            <strong>
              {paymentsLoading ? "..." : `$${totalPaid.toFixed(2)}`}
            </strong>
            <small>Paid payments</small>
          </div>

          <div className="cp-dashboard-stat-card">
            <div className="cp-dashboard-stat-top">
              <span>QR Menu Visits</span>
            </div>
            <strong>{qrVisitsLoading ? "..." : qrVisits}</strong>
            <small>
              {qrVisitsLoading ? "Loading..." : "Total menu visits"}
            </small>
          </div>

          <div className="cp-dashboard-stat-card">
            <div className="cp-dashboard-stat-top">
              <span>Business Card Visits</span>
            </div>
            <strong>
              {businessCardVisitsLoading ? "..." : businessCardVisits}
            </strong>
            <small>
              {businessCardVisitsLoading
                ? "Loading..."
                : "Total business card visits"}
            </small>
          </div>

          <div className="cp-dashboard-stat-card">
            <div className="cp-dashboard-stat-top">
              <span>Account Status</span>
            </div>
            <strong>{user.status || "Unknown"}</strong>
            <small>
              {user.status
                ? `Your account is ${user.status}`
                : "Loading account status..."}
            </small>
          </div>
        </section>

        <section className="cp-dashboard-section">
          <div className="cp-dashboard-section-header">
            <div>
              <div className="cp-dashboard-label">YOUR SERVICES</div>
              <h2>Digital tools</h2>
            </div>
          </div>

          <div className="cp-dashboard-service-grid">
            {canUseQRMenu && (
              <div className="cp-dashboard-service-card">
                <div className="cp-dashboard-service-icon">▦</div>
                <h3>QR Menu</h3>
                <p>Manage your digital menu and QR code.</p>

                <small
                  style={{
                    display: "block",
                    marginBottom: "14px",
                    color: qrMenuActive ? "#16e0b5" : "#697582",
                  }}
                >
                  {servicesLoading
                    ? "Checking status..."
                    : qrMenuActive
                      ? "Active"
                      : "Not Active"}
                </small>

                <button onClick={onOpenQRMenu}>
                  {qrMenuActive ? "Manage →" : "Set Up →"}
                </button>
              </div>
            )}

            {canUseBusinessCard && (
              <div className="cp-dashboard-service-card">
                <div className="cp-dashboard-service-icon">▤</div>
                <h3>QR Business Card</h3>
                <p>Manage your digital business cards.</p>

                <small
                  style={{
                    display: "block",
                    marginBottom: "14px",
                    color: businessCardActive ? "#16e0b5" : "#697582",
                  }}
                >
                  {servicesLoading
                    ? "Checking status..."
                    : businessCardActive
                      ? "Active"
                      : "Not Active"}
                </small>

                <button onClick={onOpenBusinessCard}>
                  {businessCardActive ? "Manage →" : "Set Up →"}
                </button>
              </div>
            )}

            {canUseLoyalty && (
              <div className="cp-dashboard-service-card">
                <div className="cp-dashboard-service-icon">☆</div>
                <h3>Loyalty Stamps</h3>
                <p>Manage your customer loyalty program.</p>

                <small
                  style={{
                    display: "block",
                    marginBottom: "14px",
                    color: loyaltyCardActive ? "#16e0b5" : "#697582",
                  }}
                >
                  {servicesLoading
                    ? "Checking status..."
                    : loyaltyCardActive
                      ? "Active"
                      : "Not Active"}
                </small>

                <button onClick={onOpenLoyaltyCard}>
                  {loyaltyCardActive ? "Manage →" : "Set Up →"}
                </button>
              </div>
            )}

            {!canUseQRMenu && !canUseBusinessCard && !canUseLoyalty && (
              <div className="cp-dashboard-service-card">
                <h3>No services available</h3>
                <p>
                  Your current plan does not include these services. Review the
                  available plans to choose the right one.
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="cp-dashboard-section">
          <div className="cp-subscription-card">
            <div>
              <div className="cp-dashboard-label">CURRENT PLAN</div>

              <h2>{subscriptionLoading ? "Loading..." : `${planName} Plan`}</h2>

              <p>
                {subscriptionLoading
                  ? "Loading subscription details..."
                  : `Your subscription is currently ${subscriptionStatus.toLowerCase()}.`}
              </p>
            </div>

            <div className="cp-subscription-price">
              <strong>
                ${currentPlan ? Number(currentPlan.price).toFixed(2) : "0.00"}
              </strong>
              <span>/ month</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
