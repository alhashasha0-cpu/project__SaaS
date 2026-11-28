import { useEffect, useState } from "react";
import "./Payments.css";
import { apiFetch } from "../api";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

function Payments({ onBack }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchPayments() {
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
          throw new Error("Failed to load payment history.");
        }

        const data = await response.json();
        console.log("Payments API response:", data);
        console.log("First Payments fields:", data[0]);

        if (!Array.isArray(data)) {
          throw new Error("Unexpected payments response.");
        }

        if (!cancelled) {
          setPayments(
            [...data].sort(
              (a, b) =>
                new Date(b.created_at || b.date || 0) -
                new Date(a.created_at || a.date || 0),
            ),
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load payments.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchPayments();

    return () => {
      cancelled = true;
    };
  }, []);

  const paidPayments = payments.filter((payment) => payment.status === "paid");

  const totalPaid = paidPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0,
  );

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (amount) => `$${Number(amount || 0).toFixed(2)}`;

  const getStatusClass = (status) => {
    switch (String(status || "").toLowerCase()) {
      case "paid":
        return "cp-payment-status paid";
      case "pending":
        return "cp-payment-status pending";
      case "failed":
        return "cp-payment-status failed";
      default:
        return "cp-payment-status";
    }
  };

  return (
    <div className="cp-payments-page">
      <header className="cp-payments-header">
        <button type="button" className="cp-payments-back" onClick={onBack}>
          ← Dashboard
        </button>

        <div className="cp-payments-brand">
          Core<span>Pulse</span>
        </div>
      </header>

      <main className="cp-payments-content">
        <div className="cp-payments-heading">
          <div>
            <span className="cp-payments-eyebrow">ACCOUNT & BILLING</span>
            <h1>Payment History</h1>
            <p>Review your transactions and payment status.</p>
          </div>
        </div>

        <section className="cp-payments-summary">
          <div className="cp-payments-summary-card">
            <span>Total Paid</span>
            <strong>{formatAmount(totalPaid)}</strong>
            <small>Successfully paid transactions</small>
          </div>

          <div className="cp-payments-summary-card">
            <span>Total Transactions</span>
            <strong>{payments.length}</strong>
            <small>All recorded payments</small>
          </div>

          <div className="cp-payments-summary-card">
            <span>Successful Payments</span>
            <strong>{paidPayments.length}</strong>
            <small>Transactions marked as paid</small>
          </div>
        </section>

        <section className="cp-payments-history">
          <div className="cp-payments-history-heading">
            <div>
              <h2>Recent Transactions</h2>
              <p>Your payment records</p>
            </div>
          </div>

          {loading ? (
            <div className="cp-payments-message">Loading payments...</div>
          ) : error ? (
            <div className="cp-payments-message error">{error}</div>
          ) : payments.length === 0 ? (
            <div className="cp-payments-message">No payment records found.</div>
          ) : (
            <div className="cp-payments-table-wrap">
              <table className="cp-payments-table">
                <thead>
                  <tr>
                    <th>Payment</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>
                        <div className="cp-payment-name">
                          <span className="cp-payment-icon">$</span>
                          <div>
                            <strong>Payment #{payment.id}</strong>
                            <small>
                              {payment.myfatoorah_invoice
                                ? `Invoice #${payment.myfatoorah_invoice}`
                                : "CorePulse transaction"}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        {formatDate(
                          payment.created_at || payment.date || payment.created,
                        )}
                      </td>

                      <td className="cp-payment-amount">
                        {formatAmount(payment.amount)}
                      </td>

                      <td>
                        <span className={getStatusClass(payment.status)}>
                          {payment.status || "Unknown"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="cp-payments-footer">
          Payment information is based on your account records.
        </div>
      </main>
    </div>
  );
}

export default Payments;
