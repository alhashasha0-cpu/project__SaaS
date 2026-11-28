import "../App.css";

function Pricing({
  plans,
  plansLoading,
  checkoutLoading,
  paymentMethods,
  selectedPaymentMethod,
  setSelectedPaymentMethod,
  selectedPlan,
  selectedSubscriptionId,
  showCheckout,
  checkoutError,
  alreadySubscribed,
  onChoosePlan,
  onExecutePayment,
  onBackToHome,
  onBackToPlans,
  onGoToDashboard,
}) {
  const planDescription = (name) => {
    if (name === "basic") {
      return "Perfect for small businesses getting started.";
    }

    if (name === "pro") {
      return "More powerful tools for growing businesses.";
    }

    if (name === "free") {
      return "Try CorePulse and get started with the essentials.";
    }

    return "Digital tools to help your business grow.";
  };

  const planFeatures = (name) => {
    if (name === "basic") {
      return ["QR Menu", "1 Business Profile", "Basic Analytics"];
    }

    if (name === "pro") {
      return [
        "QR Menu",
        "QR Business Card",
        "Loyalty Stamps",
        "Advanced Analytics",
        "Priority Support",
      ];
    }

    if (name === "free") {
      return ["Get started with CorePulse", "Explore digital services"];
    }

    const matchingPlan = plans.find(
      (plan) => plan.name?.toLowerCase() === name,
    );

    return Array.isArray(matchingPlan?.features)
      ? matchingPlan.features
      : ["CorePulse digital services"];
  };

  return (
    <div className="app dark pricing-page">
      {/* NAVBAR */}
      <nav className="navbar">
        <div
          className="logo"
          onClick={onBackToHome}
          style={{ cursor: "pointer" }}
        >
          <span className="logo-pulse">✦</span> Core
          <span>Pulse</span>
        </div>

        <div className="nav-links">
          <button onClick={onBackToHome}>Home</button>
          <button onClick={onBackToHome}>Services</button>
          <button className="active" type="button">
            Pricing
          </button>
          <button onClick={onBackToHome}>About</button>
        </div>

        <div className="nav-actions">
          <button className="login-btn" onClick={onBackToHome}>
            Back to Home
          </button>
        </div>
      </nav>

      <main className="pricing-page-content">
        <section className="pricing-section">
          <div className="section-header">
            <div className="section-label">
              {showCheckout ? "CHECKOUT" : "PRICING"}
            </div>

            <h2>
              {showCheckout
                ? "Complete your subscription"
                : "Choose the plan that fits your business"}
            </h2>

            <p>
              {showCheckout
                ? "Review your plan and choose a payment method."
                : "Flexible plans for businesses of all sizes."}
            </p>
          </div>

          {showCheckout ? (
            <div className="checkout-panel">
              <button
                className="secondary-btn checkout-back"
                onClick={onBackToPlans}
              >
                ← Back to plans
              </button>

              {selectedPlan && (
                <div className="checkout-summary">
                  <div className="checkout-summary-label">SELECTED PLAN</div>

                  <h3>
                    {selectedPlan.name?.charAt(0).toUpperCase() +
                      selectedPlan.name?.slice(1)}
                  </h3>

                  <div className="price">
                    <span>$</span> {selectedPlan.price}
                    <small>/month</small>
                  </div>

                  <p>{planDescription(selectedPlan.name?.toLowerCase())}</p>
                </div>
              )}

              {alreadySubscribed ? (
                <div className="checkout-status">
                  <h3>You're already subscribed!</h3>
                  <p>
                    You already have an active subscription to this plan. You
                    don't need to pay again.
                  </p>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={onGoToDashboard}
                  >
                    Go to Dashboard
                  </button>
                </div>
              ) : checkoutLoading && paymentMethods.length === 0 ? (
                <div className="checkout-status">
                  <h3>Preparing checkout...</h3>
                  <p>
                    Please wait while we prepare your subscription and payment
                    methods.
                  </p>
                </div>
              ) : Number(selectedPlan?.price) === 0 &&
                selectedSubscriptionId ? (
                <div className="checkout-status">
                  <h3>Free plan selected</h3>

                  <p>
                    Your subscription was created. No payment is required for
                    this plan.
                  </p>

                  <button className="primary-btn" onClick={onGoToDashboard}>
                    Continue to Dashboard
                  </button>
                </div>
              ) : (
                <div className="checkout-payment">
                  <h3>Choose your payment method</h3>

                  <p>Select one of the available methods below to continue.</p>

                  {paymentMethods.length > 0 ? (
                    <div className="payment-methods-grid">
                      {paymentMethods.map((method) => (
                        <button
                          type="button"
                          key={method.PaymentMethodId}
                          className={`payment-method-card ${
                            selectedPaymentMethod?.PaymentMethodId ===
                            method.PaymentMethodId
                              ? "selected"
                              : ""
                          }`}
                          onClick={() => setSelectedPaymentMethod(method)}
                        >
                          <div className="payment-method-name">
                            {method.PaymentMethodEn}
                          </div>

                          <span className="payment-method-currency">
                            {method.PaymentCurrencyIso}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : !checkoutLoading ? (
                    <p className="checkout-message">
                      Payment methods are not available yet. Please go back and
                      choose the plan again, or try again shortly.
                    </p>
                  ) : null}

                  {checkoutError && (
                    <p className="checkout-message">{checkoutError}</p>
                  )}

                  <div className="payment-action">
                    <button
                      className="primary-btn"
                      disabled={
                        checkoutLoading ||
                        !selectedPaymentMethod ||
                        !!checkoutError
                      }
                      onClick={onExecutePayment}
                    >
                      {checkoutLoading
                        ? "Processing Payment..."
                        : "Continue to Payment"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="pricing-grid pricing-grid-modern">
              {plansLoading ? (
                <div className="pricing-loading">Loading plans...</div>
              ) : plans.length === 0 ? (
                <div className="pricing-loading">
                  No plans available. Please check the backend connection.
                </div>
              ) : (
                [...plans]
                  .sort((a, b) => {
                    const order = {
                      free: 1,
                      basic: 2,
                      pro: 3,
                    };

                    return (
                      (order[(a.name || "").toLowerCase()] ?? 99) -
                      (order[(b.name || "").toLowerCase()] ?? 99)
                    );
                  })
                  .map((plan) => {
                    const name = (plan.name || "Plan").toLowerCase();
                    const isPro = name === "pro";
                    const isFree = Number(plan.price) === 0;

                    const description =
                      {
                        free: "Explore the essential digital tools for your business.",
                        basic:
                          "Everything you need to get your business started.",
                        pro: "Powerful tools for growing businesses.",
                      }[name] || "Digital tools designed for your business.";

                    const features = {
                      free: [
                        "Access to the free plan",
                        "Explore CorePulse services",
                        "Manage your account",
                      ],
                      basic: [
                        "QR Menu",
                        "Business profile",
                        "Essential digital tools",
                      ],
                      pro: [
                        "QR Menu",
                        "QR Business Card",
                        "Loyalty Stamps",
                        "More business tools",
                      ],
                    }[name] || ["CorePulse digital services"];

                    return (
                      <article
                        className={[
                          "modern-price-card",
                          isPro ? "modern-price-popular" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        key={plan.id}
                      >
                        {isPro && (
                          <div className="modern-popular-badge">
                            ★ Most Popular
                          </div>
                        )}

                        <div className="modern-plan-heading">
                          <h3>{plan.name}</h3>
                          <p>{description}</p>
                        </div>

                        <div className="modern-price">
                          <span className="modern-currency">$</span>
                          <strong>{Number(plan.price).toFixed(2)}</strong>
                          <span className="modern-period">/month</span>
                        </div>

                        <div className="modern-price-divider" />

                        <p className="modern-features-title">What's included</p>

                        <ul className="modern-features-list">
                          {features.map((feature, index) => (
                            <li key={`${plan.id}-${index}`}>
                              <span className="modern-check">✓</span>
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>

                        <button
                          type="button"
                          className={`modern-price-button ${
                            isPro ? "modern-price-button-primary" : ""
                          }`}
                          disabled={checkoutLoading}
                          onClick={() => onChoosePlan(plan)}
                        >
                          Choose Plan
                          <span aria-hidden="true"> →</span>
                        </button>

                        <p className="modern-price-note">
                          {isFree ? "No payment required" : "Subscription plan"}
                        </p>
                      </article>
                    );
                  })
              )}
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer id="about">
        <div className="footer-top">
          <div
            className="logo"
            onClick={onBackToHome}
            style={{ cursor: "pointer" }}
          >
            <span className="logo-pulse">✦</span> Core
            <span>Pulse</span>
          </div>

          <div className="footer-links">
            <button onClick={onBackToHome}>Home</button>
            <button onClick={onBackToHome}>Services</button>
            <button type="button">Pricing</button>
            <button onClick={onBackToHome}>About</button>
          </div>

          <div className="socials">
            <span>𝕏</span>
            <span>in</span>
            <span>◎</span>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 CorePulse. All rights reserved.</span>
          <span>Smart Tools • Better Business.</span>
        </div>
      </footer>
    </div>
  );
}

export default Pricing;
