import { useEffect, useState } from "react";
import Register from "./pages/Register";
import QRMenu from "./pages/QRMenu";
import "./App.css";
import Login from "./pages/login";
import Dashboard from "./pages/Dashboard";
import BusinessCard from "./pages/BusinessCard";
import LoyaltyCard from "./pages/LoyaltyCard";
import PublicMenu from "./pages/PublicMenu";
import PublicBusinessCard from "./pages/PublicBusinessCard";
import PublicLoyalty from "./pages/PublicLoyalty";
import { apiFetch } from "./api";
import Pricing from "./pages/Pricing";
import Subscription from "./pages/Subscription";
import Payments from "./pages/Payments";
import Settings from "./pages/Settings";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

function App() {
  const path = window.location.pathname;

  const publicMenuId = path.match(/^\/menu\/(\d+)\/?$/)?.[1] ?? null;

  const publicBusinessCardId =
    path.match(/^\/business-card\/(\d+)\/?$/)?.[1] ?? null;

  const publicLoyaltyId = path.match(/^\/loyalty\/(\d+)\/?$/)?.[1] ?? null;

  const paymentSuccess = path === "/payment-success";
  const paymentError = path === "/payment-error";

  const [currentPage, setCurrentPage] = useState(() => {
    if (paymentSuccess) return "payment-success";
    if (paymentError) return "payment-error";
    if (publicMenuId) return "public-menu";
    if (publicBusinessCardId) return "public-business-card";
    if (publicLoyaltyId) return "public-loyalty";

    const savedPage = localStorage.getItem("current_page");

    if (savedPage === "business-card") {
      return "business-card";
    }

    if (
      ["public-menu", "public-business-card", "public-loyalty"].includes(
        savedPage,
      )
    ) {
      return "home";
    }

    return savedPage || "home";
  });

  const openPayments = () => {
    setCurrentPage("payments");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const openSubscription = () => {
    setCurrentPage("subscription");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    if (currentPage !== "payment-success" && currentPage !== "payment-error") {
      localStorage.setItem("current_page", currentPage);
    }
  }, [currentPage]);

  // Fetch subscription plans from Django.
  useEffect(() => {
    let cancelled = false;

    const fetchPlans = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/plans/`);

        if (!response.ok) {
          throw new Error("Failed to fetch plans");
        }

        const data = await response.json();

        if (!cancelled) {
          setPlans(Array.isArray(data) ? data : data.results || []);
        }
      } catch (error) {
        console.error("Plans error:", error);

        if (!cancelled) {
          setPlans([]);
        }
      } finally {
        if (!cancelled) {
          setPlansLoading(false);
        }
      }
    };

    fetchPlans();

    return () => {
      cancelled = true;
    };
  }, []);

  // Navigate to the separate Pricing page or a home section.
  const scrollToSection = (sectionId) => {
    if (sectionId === "pricing") {
      setCurrentPage("pricing");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setCurrentPage("home");

    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  };

  const openLogin = () => {
    setCurrentPage("login");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const backToHome = () => {
    setCurrentPage("home");

    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 50);
  };

  const handleComingSoon = (feature) => {
    alert(`${feature} will be connected soon.`);
  };

  // Execute the selected MyFatoorah payment.
  const handleExecutePayment = async () => {
    if (!selectedPlan) {
      alert("Please choose a plan first.");
      return;
    }

    if (!selectedPaymentMethod) {
      alert("Please select a payment method.");
      return;
    }

    const token = localStorage.getItem("access_token");

    if (!token) {
      alert("Please login again.");
      openLogin();
      return;
    }

    try {
      setCheckoutLoading(true);
      setCheckoutError("");

      const response = await apiFetch(
        `${API_BASE_URL}/api/payments/execute_payment/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            subscription_id: selectedSubscriptionId,
            amount: Number(selectedPlan.price),
            payment_method_id: selectedPaymentMethod.PaymentMethodId,
          }),
        },
      );

      const data = await response.json();

      console.log("EXECUTE PAYMENT DATA:", data);
      console.log("PAYMENT URL:", data.myFatoorah?.Data?.PaymentURL);

      if (!response.ok || !data.myFatoorah?.IsSuccess) {
        throw new Error(
          data.myFatoorah?.Message ||
            data.detail ||
            "Failed to create payment.",
        );
      }

      const paymentUrl = data.myFatoorah?.Data?.PaymentURL;

      if (!paymentUrl) {
        throw new Error("Payment URL was not returned.");
      }

      window.location.href = paymentUrl;
    } catch (error) {
      console.error("Payment error:", error);

      setCheckoutError(error.message || "Payment could not be started.");

      alert(error.message || "Payment could not be started.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Select a plan, create its subscription, and load payment methods.
  const handleChoosePlan = async (plan) => {
    setCurrentPage("pricing");

    const token = localStorage.getItem("access_token");

    setSelectedPlan(plan);
    setSelectedPaymentMethod(null);
    setPaymentMethods([]);
    setCheckoutError("");
    setShowCheckout(true);

    if (!token) {
      localStorage.setItem("pending_plan_id", String(plan.id));

      openLogin();
      return;
    }

    try {
      setCheckoutLoading(true);

      // Verify the logged-in user.
      const userResponse = await apiFetch(`${API_BASE_URL}/api/users/me/`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!userResponse.ok) {
        throw new Error("Your login session has expired. Please login again.");
      }

      const user = await userResponse.json();

      // Check existing subscriptions before creating a new one.
      const subsResponse = await apiFetch(
        `${API_BASE_URL}/api/subscriptions/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!subsResponse.ok) {
        throw new Error("Could not verify your current subscription.");
      }

      const subsPayload = await subsResponse.json();
      const subs = Array.isArray(subsPayload)
        ? subsPayload
        : subsPayload.results || [];

      const activeSubscription = subs.find(
        (sub) => sub.status?.toLowerCase() === "active",
      );

      const getPlanId = (sub) => {
        if (typeof sub.plan === "object" && sub.plan !== null) {
          return sub.plan.id;
        }
        return sub.plan;
      };

      const currentPlanId = activeSubscription
        ? Number(getPlanId(activeSubscription))
        : null;

      const currentPlan = plans.find(
        (item) => Number(item.id) === currentPlanId,
      );

      const planRank = {
        free: 0,
        basic: 1,
        pro: 2,
      };

      const currentRank = planRank[currentPlan?.name?.toLowerCase()] ?? -1;
      const selectedRank = planRank[plan.name?.toLowerCase()] ?? -1;

      if (activeSubscription && currentPlanId === Number(plan.id)) {
        setAlreadySubscribed(true);
        setCheckoutError(
          "You already have an active subscription to this plan.",
        );
        setPaymentMethods([]);
        setSelectedPaymentMethod(null);
        setSelectedSubscriptionId(null);
        return;
      }

      if (activeSubscription && selectedRank < currentRank) {
        setAlreadySubscribed(true);
        setCheckoutError(
          "You cannot select a lower plan while you have an active subscription.",
        );
        setPaymentMethods([]);
        setSelectedPaymentMethod(null);
        setSelectedSubscriptionId(null);
        return;
      }

      setAlreadySubscribed(false);

      // Step 1: Reuse a pending subscription or create a new one.

      const pendingSubscriptions = subs
        .filter((sub) => sub.status?.toLowerCase() === "pending")
        .sort((a, b) => {
          if (a.start_date !== b.start_date) {
            return new Date(b.start_date) - new Date(a.start_date);
          }

          return Number(b.id) - Number(a.id);
        });

      const pendingSubscription = pendingSubscriptions.find(
        (sub) => Number(getPlanId(sub)) === Number(plan.id),
      );

      let subscriptionData;

      if (pendingSubscription) {
        const pendingPlanId = Number(getPlanId(pendingSubscription));

        if (pendingPlanId !== Number(plan.id)) {
          throw new Error(
            "You already have a pending subscription. Please finish that checkout first.",
          );
        }

        // Reuse the existing pending subscription.
        subscriptionData = pendingSubscription;
      } else {
        const subscriptionResponse = await apiFetch(
          `${API_BASE_URL}/api/subscriptions/`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              plan: plan.id,
            }),
          },
        );

        const responseData = await subscriptionResponse.json();

        if (!subscriptionResponse.ok) {
          throw new Error(
            responseData.detail ||
              JSON.stringify(responseData) ||
              "Failed to create subscription.",
          );
        }

        subscriptionData = responseData;
      }

      setSelectedSubscriptionId(subscriptionData.id);

      // Free plans do not require MyFatoorah checkout.
      if (Number(plan.price) === 0) {
        setPaymentMethods([]);

        setCheckoutError(
          "Your free plan has been selected. You can continue to your dashboard.",
        );

        console.log(
          "Created free subscription:",
          subscriptionData,
          "User:",
          user,
        );

        return;
      }

      // Step 2: Fetch available payment methods.
      const paymentResponse = await apiFetch(
        `${API_BASE_URL}/api/payments/initiate_payment/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: Number(plan.price),
          }),
        },
      );

      const paymentData = await paymentResponse.json();

      if (!paymentResponse.ok || !paymentData.IsSuccess) {
        throw new Error(paymentData.Message || "Failed to initiate payment.");
      }

      const methods = paymentData.Data?.PaymentMethods || [];

      setPaymentMethods(methods);

      if (methods.length === 0) {
        setCheckoutError("No payment methods were returned. Please try again.");
      }

      console.log("Available Payment Methods:", methods);
      console.log("Created Subscription:", subscriptionData);
      console.log("Logged-in User:", user);
    } catch (error) {
      console.error("Checkout error:", error);

      setCheckoutError(error.message || "Checkout could not be started.");

      if (
        (error.message || "")
          .toLowerCase()
          .includes("login session has expired")
      ) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");

        localStorage.setItem("pending_plan_id", String(plan.id));

        openLogin();
      }
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Return to the plan cards.
  const resetCheckout = () => {
    setShowCheckout(false);
    setSelectedPlan(null);
    setSelectedSubscriptionId(null);
    setSelectedPaymentMethod(null);
    setPaymentMethods([]);
    setCheckoutError("");
  };

  // Separate Pricing page.
  if (currentPage === "pricing") {
    return (
      <Pricing
        plans={plans}
        plansLoading={plansLoading}
        alreadySubscribed={alreadySubscribed}
        checkoutLoading={checkoutLoading}
        paymentMethods={paymentMethods}
        selectedPaymentMethod={selectedPaymentMethod}
        setSelectedPaymentMethod={setSelectedPaymentMethod}
        selectedPlan={selectedPlan}
        selectedSubscriptionId={selectedSubscriptionId}
        showCheckout={showCheckout}
        checkoutError={checkoutError}
        onChoosePlan={handleChoosePlan}
        onExecutePayment={handleExecutePayment}
        onBackToHome={backToHome}
        onBackToPlans={resetCheckout}
        onGoToDashboard={() => setCurrentPage("dashboard")}
      />
    );
  }

  if (currentPage === "subscription") {
    return (
      <Subscription
        plans={plans}
        onBack={() => setCurrentPage("dashboard")}
        onOpenPricing={() => setCurrentPage("pricing")}
      />
    );
  }

  if (currentPage === "payments") {
    return <Payments onBack={() => setCurrentPage("dashboard")} />;
  }

  if (currentPage === "settings") {
    return <Settings onBackToDashboard={() => setCurrentPage("dashboard")} />;
  }

  // Public pages.
  if (currentPage === "public-menu" && publicMenuId) {
    return <PublicMenu menuId={publicMenuId} />;
  }

  if (currentPage === "public-business-card" && publicBusinessCardId) {
    return <PublicBusinessCard cardId={publicBusinessCardId} />;
  }

  if (currentPage === "public-loyalty" && publicLoyaltyId) {
    return <PublicLoyalty cardId={publicLoyaltyId} />;
  }

  // QR Menu.
  if (currentPage === "qr-menu") {
    return (
      <div className="app dark">
        <QRMenu onBack={() => setCurrentPage("dashboard")} />
      </div>
    );
  }

  // Business Card.
  if (currentPage === "business-card") {
    return (
      <div className="app dark">
        <BusinessCard onBack={() => setCurrentPage("dashboard")} />
      </div>
    );
  }

  // Loyalty Card.
  if (currentPage === "loyalty-card") {
    return (
      <div className="app dark">
        <LoyaltyCard onBack={() => setCurrentPage("dashboard")} />
      </div>
    );
  }

  // Payment success.
  if (currentPage === "payment-success") {
    return (
      <div className="app dark payment-result-page">
        <div className="payment-result-card">
          <h1>Payment Successful</h1>
          <p>Your payment callback was received.</p>

          <button
            className="primary-btn"
            onClick={() => {
              window.history.replaceState({}, "", "/");
              window.location.reload();
            }}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Payment error.
  if (currentPage === "payment-error") {
    return (
      <div className="app dark payment-result-page">
        <div className="payment-result-card">
          <h1>Payment Failed</h1>
          <p>The payment was not completed. You can return and try again.</p>

          <button
            className="primary-btn"
            onClick={() => {
              window.history.replaceState({}, "", "/");
              backToHome();
            }}
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // Dashboard.
  if (currentPage === "dashboard") {
    return (
      <div className="app dark">
        <Dashboard
          plans={plans}
          onOpenSettings={() => setCurrentPage("settings")}
          onOpenPayments={openPayments}
          onOpenSubscription={openSubscription}
          onOpenQRMenu={() => setCurrentPage("qr-menu")}
          onOpenBusinessCard={() => setCurrentPage("business-card")}
          onOpenLoyaltyCard={() => setCurrentPage("loyalty-card")}
          onLogout={() => {
            localStorage.removeItem("access_token");
            localStorage.removeItem("refresh_token");
            localStorage.removeItem("user_email");
            localStorage.removeItem("current_page");

            resetCheckout();
            setCurrentPage("home");
          }}
        />
      </div>
    );
  }

  // Register.
  if (currentPage === "register") {
    return (
      <div className="app dark">
        <Register onBackToLogin={() => setCurrentPage("login")} />
      </div>
    );
  }

  // Login.
  if (currentPage === "login") {
    return (
      <div className="app dark">
        <Login
          onLogin={async (data) => {
            console.log("JWT Login successful:", data);

            localStorage.setItem("user_email", data.email || "");

            const pendingPlanId = localStorage.getItem("pending_plan_id");

            if (pendingPlanId) {
              const pendingPlan = plans.find(
                (plan) => String(plan.id) === String(pendingPlanId),
              );

              localStorage.removeItem("pending_plan_id");

              if (pendingPlan) {
                setCurrentPage("pricing");

                await handleChoosePlan(pendingPlan);

                window.scrollTo({
                  top: 0,
                  behavior: "smooth",
                });

                return;
              }
            }

            setCurrentPage("dashboard");

            window.scrollTo({
              top: 0,
              behavior: "smooth",
            });
          }}
          onRegister={() => setCurrentPage("register")}
          onBack={backToHome}
        />
      </div>
    );
  }

  // HOME PAGE
  return (
    <div className="app dark">
      {/* NAVBAR */}
      <nav className="navbar">
        <div
          className="logo"
          onClick={() => scrollToSection("home")}
          style={{ cursor: "pointer" }}
        >
          <span className="logo-pulse">✦</span> Core
          <span>Pulse</span>
        </div>

        <div className="nav-links">
          <button onClick={() => scrollToSection("home")}>Home</button>

          <button onClick={() => scrollToSection("services")}>Services</button>

          <button onClick={() => scrollToSection("pricing")}>Pricing</button>

          <button onClick={() => scrollToSection("about")}>About</button>
        </div>

        <div className="nav-actions">
          <button className="login-btn" onClick={openLogin}>
            Login
          </button>

          <button
            className="signup-btn"
            onClick={() => scrollToSection("pricing")}
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section id="home" className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">DIGITAL SERVICES PLATFORM</div>

          <h1>
            Build your business.
            <br />
            Make it <span>smarter.</span>
          </h1>

          <p className="hero-description">
            Powerful digital tools to help businesses grow, connect with
            customers, and manage their services from one simple platform.
          </p>

          <div className="hero-buttons">
            <button
              className="primary-btn"
              onClick={() => scrollToSection("pricing")}
            >
              Get Started <span>→</span>
            </button>

            <button
              className="secondary-btn"
              onClick={() => scrollToSection("services")}
            >
              Explore Services
            </button>
          </div>

          <div className="hero-features">
            <div>
              <span>◈</span> Secure &amp; Reliable
            </div>

            <div>
              <span>ϟ</span> Fast Setup
            </div>

            <div>
              <span>♧</span> 24/7 Support
            </div>
          </div>

          {/* NEW HERO TRUST STRIP */}
          <div className="hero-trust-strip">
            <div>
              <strong>01</strong>
              <span>One simple platform</span>
            </div>

            <div>
              <strong>03</strong>
              <span>Digital business tools</span>
            </div>

            <div>
              <strong>24/7</strong>
              <span>Access your services</span>
            </div>
          </div>
        </div>

        {/* DASHBOARD PREVIEW */}
        <div className="dashboard-preview">
          <div className="dashboard-glow" />

          <div className="dashboard-window">
            <div className="dashboard-sidebar">
              <div className="mini-logo">
                <span>✦</span> CorePulse
              </div>

              <div className="sidebar-item active">▣ Dashboard</div>

              <div className="sidebar-item">▧ QR Menu</div>
              <div className="sidebar-item">▤ Business Card</div>
              <div className="sidebar-item">☆ Loyalty Stamps</div>
              <div className="sidebar-item">⚙ Settings</div>
            </div>

            <div className="dashboard-main">
              <div className="dashboard-top">
                <div>
                  <h3>Good morning!</h3>
                  <p>Here's what's happening with your business today.</p>
                </div>

                <div className="profile-circle">A</div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span>Total Scans</span>
                  <strong>1,248</strong>
                  <small>+12%</small>
                </div>

                <div className="stat-card">
                  <span>Active Customers</span>
                  <strong>892</strong>
                  <small>+8%</small>
                </div>

                <div className="stat-card">
                  <span>Revenue</span>
                  <strong>$1,240</strong>
                  <small>+15%</small>
                </div>
              </div>

              <div className="chart-card">
                <div className="chart-header">
                  <span>Business Overview</span>
                  <small>Last 7 days</small>
                </div>

                <div className="chart">
                  <div className="chart-line" />
                  <div className="chart-dot dot-1" />
                  <div className="chart-dot dot-2" />
                  <div className="chart-dot dot-3" />
                  <div className="chart-dot dot-4" />
                  <div className="chart-dot dot-5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="services-section">
        <div className="section-header">
          <div className="section-label">OUR SERVICES</div>
          <h2>Everything your business needs</h2>
          <p>Simple digital solutions designed to help your business grow.</p>
        </div>

        <div className="services-grid">
          <div className="service-card">
            <div className="service-icon">▦</div>
            <h3>QR Menu</h3>

            <p>
              Create a modern digital menu for your restaurant with QR codes.
              Display food and drink items, prices, and images in one convenient
              place. Let customers browse your menu instantly from their phones,
              while you manage and update your menu with ease
            </p>
          </div>

          <div className="service-card">
            <div className="service-icon">▤</div>
            <h3>QR Business Card</h3>

            <p>
              Create a professional digital business card that makes sharing
              your business information simple. Bring your contact details and
              essential business information together in one place, making it
              easy for customers to discover and contact you through a QR code.
            </p>
          </div>

          <div className="service-card">
            <div className="service-icon">☆</div>
            <h3>Loyalty Stamps</h3>

            <p>
              Build stronger customer relationships with a digital stamp card.
              Reward customers for repeat purchases, track their stamp progress,
              and let them unlock rewards when they reach your required stamp
              goal—all through a simple digital loyalty experience.
            </p>
          </div>
        </div>
      </section>

      {/* NEW WHY COREPULSE SECTION */}
      <section id="why-corepulse" className="why-section">
        <div className="section-header">
          <div className="section-label">WHY COREPULSE</div>

          <h2>Everything connected. Business made simpler.</h2>

          <p>
            Manage your digital customer experience from one place, without
            juggling separate tools.
          </p>
        </div>

        <div className="why-grid">
          <article className="why-card">
            <div className="why-icon">◈</div>

            <h3>One Central Dashboard</h3>

            <p>
              Keep your digital services together and access the tools you need
              from one workspace.
            </p>

            <span className="why-number">01</span>
          </article>

          <article className="why-card">
            <div className="why-icon">ϟ</div>

            <h3>Simple Customer Access</h3>

            <p>
              Let customers reach your menu and business information quickly
              with QR-powered experiences.
            </p>

            <span className="why-number">02</span>
          </article>

          <article className="why-card">
            <div className="why-icon">☆</div>

            <h3>Build Customer Loyalty</h3>

            <p>
              Use digital stamp cards to encourage repeat visits and make
              rewards easier to manage.
            </p>

            <span className="why-number">03</span>
          </article>
        </div>

        <div className="why-cta">
          <div>
            <h3>Ready to make your business smarter?</h3>

            <p>
              Choose the tools that fit your business and get started with
              CorePulse.
            </p>
          </div>

          <button
            className="primary-btn"
            onClick={() => scrollToSection("pricing")}
          >
            View Plans <span>→</span>
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="about">
        <div className="footer-top">
          <div
            className="logo"
            onClick={() => scrollToSection("home")}
            style={{ cursor: "pointer" }}
          >
            <span className="logo-pulse">✦</span> Core
            <span>Pulse</span>
          </div>

          <div className="footer-links">
            <button onClick={() => scrollToSection("home")}>Home</button>

            <button onClick={() => scrollToSection("services")}>
              Services
            </button>

            <button onClick={() => scrollToSection("pricing")}>Pricing</button>

            <button onClick={() => scrollToSection("about")}>About</button>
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

export default App;
