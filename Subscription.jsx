import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import "./Subscription.css";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

function Subscription({ plans = [], onBack, onOpenPricing }) {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchSubscription() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("access_token");

        const response = await apiFetch(`${API_BASE_URL}/api/subscriptions/`, {
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Unable to load your subscription.");
        }

        const data = await response.json();
        const subscriptions = Array.isArray(data) ? data : data.results || [];

        const activeSubscription = subscriptions
          .filter((item) => item.status === "active")
          .sort((a, b) => new Date(b.start_date) - new Date(a.start_date))[0];

        if (!cancelled) {
          setSubscription(activeSubscription || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchSubscription();

    return () => {
      cancelled = true;
    };
  }, []);

  const planId = subscription?.plan?.id ?? subscription?.plan;

  const plan = plans.find((item) => String(item.id) === String(planId));

  const planName =
    plan?.name ||
    subscription?.plan_name ||
    (typeof subscription?.plan === "object" ? subscription.plan?.name : null) ||
    "Current Plan";

  const price =
    plan?.price ?? subscription?.plan?.price ?? subscription?.plan_price;

  const formattedDate = subscription?.start_date
    ? new Date(subscription.start_date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

  const planFeatures = {
    free: [
      { name: "QR Menu", limit: "1 menu" },
      { name: "QR Business Card", limit: "1 card" },
    ],
    basic: [
      { name: "QR Menu", limit: "Unlimited" },
      { name: "QR Business Card", limit: "Up to 3 cards" },
    ],
    pro: [
      { name: "QR Menu", limit: "Unlimited" },
      { name: "QR Business Card", limit: "Unlimited" },
      { name: "Loyalty Stamp Cards", limit: "Unlimited" },
    ],
  };

  const featureNames = planFeatures[planName.toLowerCase()] || [];
  return (
    <div className="cp-subscription-page">
      <header className="cp-subscription-header">
        <button className="cp-subscription-back" onClick={onBack} type="button">
          <span aria-hidden="true">←</span>
          Dashboard
        </button>

        <div className="cp-subscription-brand">
          Core<span>Pulse</span>
        </div>
      </header>

      <main className="cp-subscription-content">
        <div className="cp-subscription-heading">
          <div>
            <div className="cp-subscription-label">COREPULSE / BILLING</div>

            <h1>My Subscription</h1>

            <p>Manage your subscription and plan benefits.</p>
          </div>

          <div className="cp-subscription-heading-icon">
            <span aria-hidden="true">▤</span>
          </div>
        </div>

        {loading ? (
          <div className="cp-subscription-state">
            Loading your subscription...
          </div>
        ) : error ? (
          <div className="cp-subscription-state cp-subscription-error">
            {error}
          </div>
        ) : subscription ? (
          <>
            <div className="cp-subscription-grid">
              <section className="cp-subscription-details-card">
                <div className="cp-subscription-section-title">
                  <span className="cp-subscription-section-icon">▦</span>
                  <h2>Subscription Details</h2>
                </div>

                <div className="cp-subscription-info-row">
                  <span>Start Date</span>
                  <strong>{formattedDate}</strong>
                </div>

                <div className="cp-subscription-info-row">
                  <span>Billing Status</span>
                  <strong
                    className={
                      subscription.status === "active"
                        ? "cp-subscription-active"
                        : ""
                    }
                  >
                    {subscription.status}
                  </strong>
                </div>

                <div className="cp-subscription-info-row">
                  <span>Plan Type</span>
                  <strong>{planName}</strong>
                </div>
              </section>

              <section className="cp-subscription-plan-card">
                <div className="cp-subscription-plan-top">
                  <span className="cp-subscription-overline">CURRENT PLAN</span>

                  <span className="cp-subscription-status">
                    <span className="cp-subscription-status-dot" />
                    {subscription.status}
                  </span>
                </div>

                <h2>{planName}</h2>

                <div className="cp-subscription-price">
                  {price != null ? `$${Number(price).toFixed(2)}` : "—"}
                </div>

                <span className="cp-subscription-price-caption">
                  Plan price
                </span>

                <div className="cp-subscription-plan-description">
                  <span aria-hidden="true">✓</span>
                  Your current subscription
                </div>

                <div className="cp-subscription-plan-action">
                  <span>Manage your plan</span>

                  <button
                    className="cp-subscription-primary"
                    onClick={onOpenPricing}
                    type="button"
                  >
                    Explore Plans <span aria-hidden="true">→</span>
                  </button>
                </div>
              </section>
            </div>

            <section className="cp-subscription-features-card">
              <div className="cp-subscription-features-heading">
                <div>
                  <span className="cp-subscription-overline">
                    WHAT'S INCLUDED
                  </span>
                  <h2>Your Plan Benefits</h2>
                  <p>Features available with your current plan.</p>
                </div>

                <span className="cp-subscription-features-icon">✳</span>
              </div>
              {featureNames.length > 0 ? (
                <ul className="cp-subscription-feature-list">
                  {featureNames.map((feature) => (
                    <li key={feature.name}>
                      <span className="cp-subscription-feature-name">
                        <span className="cp-subscription-feature-icon">✓</span>
                        {feature.name}
                      </span>

                      <span className="cp-subscription-feature-check">
                        {feature.limit}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="cp-subscription-features-empty">
                  No plan features are configured.
                </div>
              )}
            </section>

            <div className="cp-subscription-footer-note">
              <span aria-hidden="true">ⓘ</span>
              Subscription details are based on your current account.
            </div>
          </>
        ) : (
          <section className="cp-subscription-empty">
            <div className="cp-subscription-empty-icon">▤</div>
            <h2>No active subscription</h2>
            <p>Choose a plan to access the services that fit your business.</p>
            <button
              className="cp-subscription-primary"
              onClick={onOpenPricing}
              type="button"
            >
              Explore Plans <span aria-hidden="true">→</span>
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default Subscription;
