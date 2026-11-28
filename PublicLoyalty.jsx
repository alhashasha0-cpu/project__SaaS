import { useEffect, useState } from "react";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

import "./publicLoyalty.css";

function PublicLoyalty({ cardId }) {
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [phone, setPhone] = useState("");
  const [customer, setCustomer] = useState(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerError, setCustomerError] = useState("");

  useEffect(() => {
    const fetchLoyaltyCard = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/loyalty-cards/${cardId}/public/`,
        );

        if (!response.ok) {
          throw new Error("Loyalty Card not found");
        }

        const data = await response.json();

        console.log("Public Loyalty Card:", data);

        setCard(data);

        // Get saved customer phone
        const savedPhone = localStorage.getItem(`loyalty_phone_${cardId}`);

        if (savedPhone) {
          setPhone(savedPhone);

          // Get saved customer's loyalty data
          const customerResponse = await fetch(
            `${API_BASE_URL}/api/loyalty-customers/public/?card_id=${cardId}&phone=${encodeURIComponent(savedPhone)}`,
          );

          const customerData = await customerResponse.json();

          console.log("Saved Public Loyalty Customer:", customerData);

          if (customerResponse.ok) {
            setCustomer(customerData);
          } else {
            // Saved phone is no longer valid
            localStorage.removeItem(`loyalty_phone_${cardId}`);
          }
        }
      } catch (error) {
        console.error("Public Loyalty error:", error);
        setError("Loyalty Card not found.");
      } finally {
        setLoading(false);
      }
    };

    if (cardId) {
      fetchLoyaltyCard();
    }
  }, [cardId]);

  const handleFindCustomer = async (event) => {
    event.preventDefault();

    if (!phone.trim()) {
      setCustomerError("Please enter your phone number.");
      return;
    }

    try {
      setCustomerLoading(true);
      setCustomerError("");

      const response = await fetch(
        `${API_BASE_URL}/api/loyalty-customers/public/?card_id=${cardId}&phone=${encodeURIComponent(phone.trim())}`,
      );

      const data = await response.json();

      console.log("Public Loyalty Customer:", data);

      if (!response.ok) {
        throw new Error(data.error || "Customer not found.");
      }

      // Save customer phone
      localStorage.setItem(`loyalty_phone_${cardId}`, phone.trim());

      setCustomer(data);
    } catch (error) {
      console.error("Public Loyalty Customer error:", error);
      setCustomer(null);
      setCustomerError(error.message);
    } finally {
      setCustomerLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="cp-public-loyalty-page">
        <div className="cp-public-loyalty-loading">Loading...</div>
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="cp-public-loyalty-page">
        <div className="cp-public-loyalty-error">
          {error || "Loyalty Card not found."}
        </div>
      </div>
    );
  }

  const stampLimit = Number(card.stamp_limit) || 0;

  const reward = card.reward_details?.reward || "Your reward";

  const description =
    card.reward_details?.description || "Collect stamps and earn your reward.";

  return (
    <div className="cp-public-loyalty-page">
      <div className="cp-public-loyalty-card">
        <div className="cp-public-loyalty-icon">☆</div>

        {!customer ? (
          <form onSubmit={handleFindCustomer}>
            <div className="cp-public-loyalty-label">LOYALTY PROGRAM</div>

            <h1>Loyalty Rewards</h1>

            <p className="cp-public-loyalty-subtitle">
              Enter your phone number to view your loyalty card.
            </p>

            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0790000000"
              required
            />

            {customerError && (
              <p className="cp-public-loyalty-error-message">{customerError}</p>
            )}

            <button type="submit" disabled={customerLoading}>
              {customerLoading ? "Loading..." : "View My Card"}
            </button>
          </form>
        ) : (
          <>
            <div className="cp-public-loyalty-label">LOYALTY PROGRAM</div>

            <h1>Loyalty Rewards</h1>

            <p className="cp-public-loyalty-subtitle">
              Welcome back, {customer.customer_phone}
            </p>

            <div className="cp-public-loyalty-progress-header">
              <span>STAMPS</span>

              <strong>
                {customer.stamps} / {customer.stamp_limit}
              </strong>
            </div>

            <div className="cp-public-loyalty-progress">
              <div
                className="cp-public-loyalty-progress-bar"
                style={{
                  width: `${Math.min(
                    (customer.stamps / customer.stamp_limit) * 100,
                    100,
                  )}%`,
                }}
              />
            </div>

            <div className="cp-public-loyalty-stamps">
              {Array.from({
                length: customer.stamp_limit,
              }).map((_, index) => {
                const stamped = index < customer.stamps;

                return (
                  <div
                    className={`cp-public-loyalty-stamp ${
                      stamped ? "is-stamped" : ""
                    }`}
                    key={index}
                  >
                    {stamped ? "✓" : index + 1}
                  </div>
                );
              })}
            </div>

            <div className="cp-public-loyalty-progress-text">
              {customer.stamps >= customer.stamp_limit
                ? "100% Complete"
                : `${customer.stamp_limit - customer.stamps} stamps left`}
            </div>

            <div className="cp-public-loyalty-reward">
              <span>REWARD</span>

              <strong>{customer.reward_details?.reward || reward}</strong>

              <p>{customer.reward_details?.description || description}</p>

              <p
                className={
                  customer.reward_redeemed
                    ? "is-redeemed"
                    : customer.stamps >= customer.stamp_limit
                      ? "is-ready"
                      : ""
                }
              >
                {customer.reward_redeemed
                  ? "Reward Redeemed"
                  : customer.stamps >= customer.stamp_limit
                    ? "Reward Ready"
                    : `${customer.stamp_limit - customer.stamps} stamps left`}
              </p>
            </div>

            <button
              type="button"
              className="cp-public-loyalty-change"
              onClick={() => {
                localStorage.removeItem(`loyalty_phone_${cardId}`);

                setPhone("");
                setCustomer(null);
                setCustomerError("");
              }}
            >
              Change Phone Number
            </button>
          </>
        )}
      </div>

      <div className="cp-public-loyalty-brand">
        ✦ Core<span>Pulse</span>
      </div>
    </div>
  );
}

export default PublicLoyalty;
