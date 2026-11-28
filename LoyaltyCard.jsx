import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { apiFetch } from "../api";
import "./LoyaltyCard.css";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

const FRONTEND_BASE_URL = "https://pulse-fought-powerful-mel.trycloudflare.com";

function LoyaltyCard({ onBack }) {
  const [stampLimit, setStampLimit] = useState("");
  const [reward, setReward] = useState("");
  const [description, setDescription] = useState("");
  const [cardId, setCardId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerPhoneError, setCustomerPhoneError] = useState("");
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // FETCH LOYALTY CARD
  useEffect(() => {
    const fetchLoyaltyCard = async () => {
      try {
        const token = localStorage.getItem("access_token");

        const response = await apiFetch(`${API_BASE_URL}/api/loyalty-cards/`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch loyalty card");
        }

        const data = await response.json();

        console.log("Loyalty Card data:", data);

        if (data.length > 0) {
          const card = data[0];

          console.log("SETTING CARD ID:", card.id);

          setCardId(card.id);
          setStampLimit(card.stamp_limit ?? "");
          setReward(card.reward_details?.reward || "");
          setDescription(card.reward_details?.description || "");
        }
      } catch (error) {
        console.error("Loyalty Card error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchLoyaltyCard();
  }, []);

  // FETCH CUSTOMERS
  const fetchCustomers = async () => {
    if (!cardId) return;

    try {
      setCustomersLoading(true);

      const token = localStorage.getItem("access_token");

      const response = await apiFetch(
        `${API_BASE_URL}/api/loyalty-customers/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch customers");
      }

      const data = await response.json();

      console.log("Loyalty Customers:", data);

      setCustomers(data);
    } catch (error) {
      console.error("Customers error:", error);
    } finally {
      setCustomersLoading(false);
    }
  };

  // LOAD CUSTOMERS
  useEffect(() => {
    if (cardId) {
      fetchCustomers();
    }
  }, [cardId]);

  // ADD CUSTOMER
  const handleAddCustomer = async (event) => {
    event.preventDefault();

    const phone = customerPhone.trim();

    if (!phone) {
      setCustomerPhoneError("Please enter the Customer phone number.");
      return;
    }

    setCustomerPhoneError("");

    try {
      setAddingCustomer(true);

      const token = localStorage.getItem("access_token");

      const response = await apiFetch(
        `${API_BASE_URL}/api/loyalty-customers/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customer_phone: phone,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        const duplicateError =
          (typeof data.customer_phone === "string"
            ? data.customer_phone
            : data.customer_phone?.[0]) ||
          data.detail ||
          data.error ||
          "Failed to add customer.";

        setCustomerPhoneError(duplicateError);
        console.log("DUPLICATE ERROR:", duplicateError);
        console.log("ERROR RESPONSE:", data);
        return;
      }

      setCustomerPhone("");
      setCustomerPhoneError("");
      await fetchCustomers();
    } catch (error) {
      console.error("Add Customer error:", error);
      setCustomerPhoneError("Something went wrong while adding the customer.");
    } finally {
      setAddingCustomer(false);
    }
  };

  // ADD STAMP
  const handleAddStamp = async (customerId) => {
    try {
      const token = localStorage.getItem("access_token");

      const response = await apiFetch(
        `${API_BASE_URL}/api/loyalty-customers/${customerId}/add-stamp/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();

      console.log("Add Stamp response:", data);

      if (!response.ok) {
        alert(data.error || "Failed to add stamp");
        return;
      }

      await fetchCustomers();
    } catch (error) {
      console.error("Add Stamp error:", error);
      alert("Something went wrong while adding the stamp.");
    }
  };

  // REDEEM REWARD
  const handleRedeemReward = async (customerId) => {
    try {
      const token = localStorage.getItem("access_token");

      const response = await apiFetch(
        `${API_BASE_URL}/api/loyalty-customers/${customerId}/redeem-reward/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      console.log("REDEEM CLICKED - customerId:", customerId);
      console.log("REDEEM STATUS:", response.status);

      const data = await response.json();

      console.log("REDEEM DATA:", data);

      if (!response.ok) {
        alert(data.error || "Failed to redeem reward");
        return;
      }

      await fetchCustomers();
    } catch (error) {
      console.error("Redeem Reward error:", error);
      alert("Something went wrong while redeeming the reward.");
    }
  };

  // SAVE LOYALTY CARD
  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    try {
      const token = localStorage.getItem("access_token");

      const payload = {
        stamp_limit: Number(stampLimit),
        reward_details: {
          reward,
          description,
        },
      };

      console.log("Loyalty Card payload:", payload);

      const url = cardId
        ? `${API_BASE_URL}/api/loyalty-cards/${cardId}/`
        : `${API_BASE_URL}/api/loyalty-cards/`;

      const response = await apiFetch(url, {
        method: cardId ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      console.log("Loyalty Card save response:", data);

      if (!response.ok) {
        throw new Error(data.detail || "Failed to save loyalty card");
      }

      if (!cardId && data.id) {
        setCardId(data.id);
      }

      setMessage("Loyalty Card saved successfully.");
    } catch (error) {
      console.error("Loyalty Card save error:", error);
      setMessage("Failed to save Loyalty Card.");
    } finally {
      setSaving(false);
    }
  };

  // PUBLIC LOYALTY LINK
  const publicLoyaltyUrl = `${FRONTEND_BASE_URL}/loyalty/${cardId}`;

  const handleOpenPublicCard = () => {
    if (!cardId) return;

    window.open(publicLoyaltyUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyPublicLink = async () => {
    if (!cardId) return;

    try {
      await navigator.clipboard.writeText(publicLoyaltyUrl);
      setLinkCopied(true);

      setTimeout(() => {
        setLinkCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Copy public loyalty link error:", error);
      alert("Could not copy the link.");
    }
  };

  // LOADING
  if (loading) {
    return (
      <div className="cp-loyalty-page">
        <div className="cp-loyalty-loading">Loading Loyalty Card...</div>
      </div>
    );
  }

  // MAIN UI
  return (
    <>
      <style>{`
        .cp-loyalty-public-card {
          margin-top: 24px;
          padding: 24px 26px;
          border: 1px solid rgba(22, 224, 181, 0.16);
          border-radius: 18px;
          background: linear-gradient(135deg, rgba(22,224,181,0.07), rgba(255,255,255,0.025));
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 28px;
        }

        .cp-loyalty-public-info {
          min-width: 0;
          flex: 1;
        }

        .cp-loyalty-public-info h2 {
          margin: 6px 0;
          font-size: 20px;
          color: #fff;
        }

        .cp-loyalty-public-info p {
          margin: 0 0 14px;
          color: rgba(255,255,255,0.55);
          font-size: 14px;
        }

        .cp-loyalty-public-url {
          max-width: 680px;
          padding: 11px 13px;
          border-radius: 10px;
          background: #080e16;
          border: 1px solid rgba(255,255,255,0.08);
          color: rgba(255,255,255,0.65);
          font-size: 12px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .cp-loyalty-public-actions {
          display: flex;
          gap: 10px;
          flex-shrink: 0;
        }

        .cp-loyalty-public-actions button {
          min-width: 145px;
          padding: 12px 16px;
          border-radius: 10px;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.2s ease, opacity 0.2s ease;
        }

        .cp-loyalty-public-actions button:hover {
          transform: translateY(-1px);
        }

        .cp-loyalty-public-primary {
          border: 1px solid rgba(22,224,181,0.35);
          background: #16e0b5;
          color: #06110f;
        }

        .cp-loyalty-public-secondary {
          border: 1px solid rgba(255,255,255,0.12);
          background: #0b111a;
          color: #fff;
        }

        @media (max-width: 800px) {
          .cp-loyalty-public-card {
            flex-direction: column;
            align-items: stretch;
          }

          .cp-loyalty-public-actions {
            width: 100%;
          }

          .cp-loyalty-public-actions button {
            flex: 1;
          }
        }
      `}</style>

      <div className="cp-loyalty-page">
        {/* TOP BAR */}
        <div className="cp-loyalty-topbar">
          <button className="cp-loyalty-back" onClick={onBack}>
            ← Back to Dashboard
          </button>

          <div className="cp-loyalty-brand">
            <span>✦</span>
            Core<span>Pulse</span>
          </div>
        </div>

        <main className="cp-loyalty-content">
          {/* HEADER */}
          <div className="cp-loyalty-header">
            <div>
              <div className="cp-loyalty-label">LOYALTY STAMPS</div>
              <h1>Build your loyalty program</h1>
              <p>Reward your customers and keep them coming back.</p>
            </div>

            <div className="cp-loyalty-status">
              {cardId ? "Program Active" : "Not Set Up"}
            </div>
          </div>

          {/* SETTINGS + PREVIEW */}
          <div className="cp-loyalty-layout">
            {/* SETTINGS */}
            <form className="cp-loyalty-form" onSubmit={handleSubmit}>
              <section className="cp-loyalty-card">
                <h2>Loyalty Settings</h2>
                <p>Configure how customers earn and redeem stamps.</p>

                <div className="cp-loyalty-fields">
                  {/* STAMP LIMIT */}
                  <div className="cp-loyalty-field">
                    <label>Stamp Limit</label>

                    <input
                      type="number"
                      min="1"
                      value={stampLimit}
                      onChange={(event) => setStampLimit(event.target.value)}
                      placeholder="10"
                      required
                    />

                    <small>
                      Number of stamps required to receive the reward.
                    </small>
                  </div>

                  {/* REWARD */}
                  <div className="cp-loyalty-field">
                    <label>Reward</label>

                    <input
                      type="text"
                      value={reward}
                      onChange={(event) => setReward(event.target.value)}
                      placeholder="Free coffee"
                      required
                    />
                  </div>

                  {/* DESCRIPTION */}
                  <div className="cp-loyalty-field cp-loyalty-field-full">
                    <label>Reward Description</label>

                    <textarea
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="Get a free coffee after collecting 10 stamps"
                      rows="5"
                    />
                  </div>
                </div>
              </section>

              {/* SAVE */}
              <div className="cp-loyalty-actions">
                {message && <div className="cp-loyalty-message">{message}</div>}

                <button
                  type="submit"
                  className="cp-loyalty-save"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : cardId
                      ? "Update Loyalty Program"
                      : "Create Loyalty Program"}
                </button>
              </div>
            </form>

            {/* LIVE PREVIEW */}
            <aside className="cp-loyalty-preview">
              <div className="cp-loyalty-preview-label">LIVE PREVIEW</div>

              <div className="cp-loyalty-preview-card">
                {cardId && (
                  <div className="cp-loyalty-qr">
                    <QRCodeSVG
                      value={publicLoyaltyUrl}
                      size={110}
                      bgColor="#ffffff"
                      fgColor="#000000"
                      level="H"
                    />
                  </div>
                )}

                <div className="cp-loyalty-preview-icon">☆</div>
                <h3>Loyalty Rewards</h3>
                <p>Collect stamps and earn rewards.</p>

                <div className="cp-loyalty-stamps">
                  {Array.from({
                    length: Number(stampLimit) || 10,
                  }).map((_, index) => (
                    <div className="cp-loyalty-stamp" key={index}>
                      {index + 1}
                    </div>
                  ))}
                </div>

                <div className="cp-loyalty-reward">
                  <span>Reward</span>
                  <strong>{reward || "Your reward"}</strong>
                  <small>{description || "Your reward description"}</small>
                </div>
              </div>
            </aside>
          </div>

          {/* PUBLIC LOYALTY CARD */}
          {cardId && (
            <section className="cp-loyalty-public-card">
              <div className="cp-loyalty-public-info">
                <div className="cp-loyalty-preview-label">PUBLIC CARD</div>
                <h2>Share your loyalty card</h2>

                <p>
                  Customers can open this page to check their stamps and
                  rewards.
                </p>

                <div className="cp-loyalty-public-url">{publicLoyaltyUrl}</div>
              </div>

              <div className="cp-loyalty-public-actions">
                <button
                  type="button"
                  className="cp-loyalty-public-primary"
                  onClick={handleOpenPublicCard}
                >
                  Open Public Card
                </button>

                <button
                  type="button"
                  className="cp-loyalty-public-secondary"
                  onClick={handleCopyPublicLink}
                >
                  {linkCopied ? "✓ Copied" : "Copy link"}
                </button>
              </div>
            </section>
          )}

          {/* CUSTOMERS */}
          <section className="cp-loyalty-customers">
            <div className="cp-loyalty-customers-header">
              <div>
                <div className="cp-loyalty-preview-label">CUSTOMERS</div>
                <h2>Loyalty Customers</h2>
                <p>Manage customer stamps and rewards.</p>
              </div>
            </div>

            {/* ADD CUSTOMER */}
            <form
              onSubmit={handleAddCustomer}
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "center",
                marginBottom: "24px",
                flexWrap: "wrap",
              }}
            >
              {customerPhoneError && (
                <div
                  style={{
                    width: "100%",
                    color: "#ff4d4f",
                    fontSize: "13px",
                    marginBottom: "-4px",
                  }}
                >
                  {customerPhoneError}
                </div>
              )}
              <input
                type="tel"
                value={customerPhone}
                onChange={(event) => {
                  setCustomerPhone(event.target.value);
                  setCustomerPhoneError("");
                }}
                placeholder="Customer phone number"
                style={{
                  flex: "1 1 260px",
                  minWidth: "220px",
                  padding: "13px 15px",
                  borderRadius: "10px",
                  border: customerPhoneError
                    ? "1px solid #ff4d4f"
                    : "1px solid rgba(255,255,255,0.12)",
                  background: "#0b111a",
                  color: "#fff",
                  outline: "none",
                }}
              />

              <button
                type="submit"
                disabled={addingCustomer}
                style={{
                  padding: "13px 20px",
                  border: "none",
                  borderRadius: "10px",
                  background: "#16e0b5",
                  color: "#06110f",
                  fontWeight: 700,
                  cursor: addingCustomer ? "not-allowed" : "pointer",
                  opacity: addingCustomer ? 0.7 : 1,
                }}
              >
                {addingCustomer ? "Adding..." : "+ Add Customer"}
              </button>
            </form>

            {/* LOADING */}
            {customersLoading ? (
              <div className="cp-loyalty-customer-empty">
                Loading customers...
              </div>
            ) : customers.length === 0 ? (
              <div className="cp-loyalty-customer-empty">No customers yet.</div>
            ) : (
              <div className="cp-loyalty-customer-list">
                {customers.map((customer) => {
                  const limit = Number(stampLimit) || 10;

                  const progress = Math.min(
                    (customer.stamps / limit) * 100,
                    100,
                  );

                  const rewardReady = customer.stamps >= limit;

                  return (
                    <div className="cp-loyalty-customer" key={customer.id}>
                      {/* CUSTOMER HEADER */}
                      <div className="cp-loyalty-customer-top">
                        <div>
                          <strong>{customer.customer_phone}</strong>

                          <span>
                            {customer.stamps} / {limit} stamps
                          </span>
                        </div>

                        {rewardReady && (
                          <span className="cp-loyalty-reward-ready">
                            Reward Ready
                          </span>
                        )}
                      </div>

                      {/* PROGRESS */}
                      <div className="cp-loyalty-progress">
                        <div
                          className="cp-loyalty-progress-bar"
                          style={{
                            width: `${progress}%`,
                          }}
                        />
                      </div>

                      {/* STAMP COUNT */}
                      <div className="cp-loyalty-stamp-count">
                        <span>{customer.stamps} stamps collected</span>

                        <span>
                          {rewardReady
                            ? "Reward unlocked"
                            : `${limit - customer.stamps} stamps left`}
                        </span>
                      </div>

                      {/* REWARD */}
                      <div className="cp-loyalty-customer-reward">
                        <div>
                          <small>REWARD</small>
                          <strong>{reward || "Not set"}</strong>
                        </div>

                        <span>
                          {customer.reward_redeemed
                            ? "Redeemed"
                            : rewardReady
                              ? "Available"
                              : "In progress"}
                        </span>
                      </div>

                      {/* ADD STAMP */}
                      {!rewardReady && (
                        <button
                          type="button"
                          className="cp-loyalty-add-stamp"
                          onClick={() => handleAddStamp(customer.id)}
                        >
                          + Add Stamp
                        </button>
                      )}

                      {/* REWARD READY */}
                      {rewardReady && !customer.reward_redeemed && (
                        <button
                          type="button"
                          className="cp-loyalty-redeem-btn"
                          onClick={() => handleRedeemReward(customer.id)}
                        >
                          Redeem Reward
                        </button>
                      )}

                      {/* REDEEMED */}
                      {customer.reward_redeemed && (
                        <div className="cp-loyalty-redeemed">
                          Reward Redeemed
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </>
  );
}

export default LoyaltyCard;
