import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { QRCodeCanvas } from "qrcode.react";
import "./BusinessCard.css";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

const EMPTY_FORM = {
  full_name: "",
  job_title: "",
  phone: "",
  email: "",
  website: "",
  address: "",
};

function BusinessCard({ onBack }) {
  const [profileImage, setProfileImage] = useState(null);
  const [profileImagePreview, setProfileImagePreview] = useState("");

  const [cards, setCards] = useState([]);
  const [cardId, setCardId] = useState(null);

  const [visitsCount, setVisitsCount] = useState(null);
  const [visitsLoading, setVisitsLoading] = useState(false);

  const [formData, setFormData] = useState({ ...EMPTY_FORM });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [creatingNew, setCreatingNew] = useState(false);

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const getToken = () => localStorage.getItem("access_token");

  const fetchCardVisits = async (selectedCardId) => {
    if (!selectedCardId) {
      setVisitsCount(null);
      return;
    }

    const token = getToken();
    setVisitsLoading(true);

    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/business-cards/analytics/?card_id=${selectedCardId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to load Business Card visits.");
      }

      const data = await response.json();
      setVisitsCount(data.visits_count);
    } catch (error) {
      console.error("Business Card visits error:", error);
      setVisitsCount(null);
    } finally {
      setVisitsLoading(false);
    }
  };

  const loadCardIntoForm = (card) => {
    setCardId(card.id);
    setProfileImagePreview(
      card.profile_image || card.contact_data?.profile_image || "",
    );
    setProfileImage(null);
    fetchCardVisits(card.id);

    setFormData({
      full_name: card.contact_data?.full_name || "",
      job_title: card.contact_data?.job_title || "",
      phone: card.contact_data?.phone || "",
      email: card.contact_data?.email || "",
      website: card.contact_data?.website || "",
      address: card.contact_data?.address || "",
    });

    setCreatingNew(false);
    setMessage("");
  };

  const fetchCards = async () => {
    const token = getToken();

    if (!token) {
      throw new Error("Please log in again.");
    }

    const response = await apiFetch(`${API_BASE_URL}/api/business-cards/`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Your session has expired. Please log in again.");
      }

      throw new Error(`Failed to load Business Cards (${response.status}).`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Unexpected Business Cards response.");
    }

    setCards(data);

    if (data.length > 0) {
      const currentCard = data.find((card) => card.id === cardId);

      if (!creatingNew) {
        loadCardIntoForm(currentCard || data[0]);
      }
    } else {
      setCardId(null);
      setFormData({ ...EMPTY_FORM });
    }
  };

  useEffect(() => {
    const initialize = async () => {
      try {
        await fetchCards();
      } catch (error) {
        console.error("Business Card loading error:", error);
        showMessage(error.message, "error");
      } finally {
        setLoading(false);
      }
    };

    initialize();
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNewCard = () => {
    setCardId(null);
    setFormData({ ...EMPTY_FORM });
    setCreatingNew(true);
    setMessage("");
  };

  const selectCard = (event) => {
    const selectedId = Number(event.target.value);

    const selectedCard = cards.find((card) => card.id === selectedId);

    if (selectedCard) {
      loadCardIntoForm(selectedCard);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const token = getToken();

    if (!token) {
      showMessage("Please log in again.", "error");
      return;
    }

    if (!formData.full_name.trim()) {
      showMessage("Please enter your full name.", "error");
      return;
    }

    if (profileImage && cardId === null) {
      showMessage(
        "Save the Business Card first, then upload its picture.",
        "error",
      );
      return;
    }

    if (profileImage && cardId !== null && !creatingNew) {
      const imageFormData = new FormData();
      imageFormData.append("image", profileImage);

      const uploadResponse = await apiFetch(
        `${API_BASE_URL}/api/business-cards/${cardId}/upload-profile-image/`,
        {
          method: "POST",
          body: imageFormData,
        },
      );

      const imageData = await uploadResponse.json();

      if (!uploadResponse.ok) {
        showMessage(
          imageData.detail || "Failed to upload profile picture.",
          "error",
        );
        return;
      }

      setProfileImagePreview(imageData.profile_image);
      setProfileImage(null);
    }

    const isUpdating = cardId !== null && !creatingNew;

    const payload = {
      contact_data: formData,
      vcard_url: "",
    };

    const url = isUpdating
      ? `${API_BASE_URL}/api/business-cards/${cardId}/`
      : `${API_BASE_URL}/api/business-cards/`;

    setSaving(true);
    setMessage("");

    try {
      const response = await apiFetch(url, {
        method: isUpdating ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();

      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error(
          `Unexpected server response (HTTP ${response.status}).`,
        );
      }

      if (!response.ok) {
        const errorMessage =
          data.detail ||
          data.message ||
          Object.values(data).flat().filter(Boolean).join(" ") ||
          `Failed to save Business Card (${response.status}).`;

        throw new Error(errorMessage);
      }

      if (!data.id) {
        throw new Error(
          "The server did not return the saved Business Card ID.",
        );
      }

      setCardId(data.id);
      setCreatingNew(false);

      if (profileImage) {
        const imageFormData = new FormData();
        imageFormData.append("image", profileImage);

        const uploadResponse = await apiFetch(
          `${API_BASE_URL}/api/business-cards/${data.id}/upload-profile-image/`,
          {
            method: "POST",
            body: imageFormData,
          },
        );

        const imageData = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            imageData.detail || "Failed to upload profile picture.",
          );
        }

        setProfileImagePreview(imageData.profile_image);
        setProfileImage(null);
      }

      const refreshedResponse = await apiFetch(
        `${API_BASE_URL}/api/business-cards/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (refreshedResponse.ok) {
        const refreshedCards = await refreshedResponse.json();

        if (Array.isArray(refreshedCards)) {
          setCards(refreshedCards);

          const savedCard = refreshedCards.find((card) => card.id === data.id);

          if (savedCard) {
            loadCardIntoForm(savedCard);
          }
        }
      }

      showMessage(
        isUpdating
          ? "Business Card updated successfully."
          : "Business Card created successfully.",
      );
    } catch (error) {
      console.error("Business Card save error:", error);
      showMessage(error.message || "Failed to save Business Card.", "error");
    } finally {
      setSaving(false);
    }
  };

  const publicCardUrl =
    cardId && !creatingNew
      ? `${window.location.origin}/business-card/${cardId}`
      : "";

  const handleDownloadQR = () => {
    const canvas = document.getElementById("business-card-qr");
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `corepulse-business-card-${cardId}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleShareBusinessCard = async () => {
    if (!publicCardUrl) {
      showMessage("Save the Business Card first.", "error");
      return;
    }

    try {
      if (navigator.share) {
        await navigator.share({
          title: formData.full_name || "Business Card",
          text: `Business Card - ${formData.full_name || ""}`,
          url: publicCardUrl,
        });
      } else {
        await navigator.clipboard.writeText(publicCardUrl);
        showMessage("Business Card link copied.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        showMessage("Could not share the Business Card link.", "error");
      }
    }
  };

  const handleViewPublicCard = () => {
    if (!cardId || creatingNew) {
      showMessage("Save this Business Card first.", "error");
      return;
    }

    window.open(
      `${window.location.origin}/business-card/${cardId}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  if (loading) {
    return (
      <div className="cp-business-page">
        <div className="cp-business-loading">Loading Business Cards...</div>
      </div>
    );
  }

  return (
    <div className="cp-business-page">
      <div className="cp-business-topbar">
        <button className="cp-business-back" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <div className="cp-business-brand">
          <span>✦</span>
          Core<span>Pulse</span>
        </div>
      </div>

      <main className="cp-business-content">
        <div className="cp-business-header">
          <div>
            <div className="cp-business-label">QR BUSINESS CARD</div>

            <h1>Build your digital business card</h1>

            <p>Create and manage your digital business cards.</p>
          </div>

          <div className="cp-business-status">
            {cardId && !creatingNew ? "Card Active" : "New Card"}
          </div>
        </div>

        <section className="cp-business-card">
          <div className="cp-business-card-header">
            <div>
              <h2>Manage Business Cards</h2>
              <p>Select an existing card or create a new one.</p>
            </div>

            <button
              type="button"
              className="cp-business-view-public"
              onClick={startNewCard}
            >
              + Create New Business Card
            </button>
          </div>

          {cards.length > 0 && (
            <div className="cp-business-field">
              <label htmlFor="business-card-select">
                Select a Business Card
              </label>

              <select
                id="business-card-select"
                value={creatingNew ? "" : (cardId ?? "")}
                onChange={selectCard}
              >
                <option value="" disabled>
                  Select a card
                </option>

                {cards.map((card, index) => (
                  <option key={card.id} value={card.id}>
                    Card #{index + 1} — ID {card.id}
                    {card.contact_data?.full_name
                      ? ` — ${card.contact_data.full_name}`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!creatingNew && cardId && (
            <div className="cp-business-card-visits">
              <span>Visits for selected card</span>

              <strong>
                {visitsLoading
                  ? "Loading..."
                  : visitsCount !== null
                    ? visitsCount
                    : "—"}
              </strong>
            </div>
          )}

          {creatingNew && (
            <p>
              You are creating a new card. Saving creates a separate Business
              Card.
            </p>
          )}
        </section>

        <div className="cp-business-layout">
          <form className="cp-business-form" onSubmit={handleSubmit}>
            <section className="cp-business-card">
              <h2>Contact Information</h2>

              <p>This information will appear on your digital card.</p>

              <div className="cp-business-fields">
                <div className="cp-business-field">
                  <label htmlFor="full_name">Full Name</label>

                  <input
                    id="full_name"
                    type="text"
                    name="full_name"
                    placeholder="Your name"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="cp-business-field">
                  <label htmlFor="job_title">Job Title</label>

                  <input
                    id="job_title"
                    type="text"
                    name="job_title"
                    placeholder="Job title"
                    value={formData.job_title}
                    onChange={handleChange}
                  />
                </div>

                <div className="cp-business-field">
                  <label htmlFor="phone">Phone</label>

                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    placeholder="Phone number"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>

                <div className="cp-business-field">
                  <label htmlFor="email">Email</label>

                  <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="example@gmail.com"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>

                <div className="cp-business-field">
                  <label htmlFor="website">Website</label>

                  <input
                    id="website"
                    type="url"
                    name="website"
                    placeholder="https://example.com"
                    value={formData.website}
                    onChange={handleChange}
                  />
                </div>

                <div className="cp-business-field">
                  <label htmlFor="address">Address</label>

                  <input
                    id="address"
                    type="text"
                    name="address"
                    placeholder="Address"
                    value={formData.address}
                    onChange={handleChange}
                  />
                </div>
                <div className="cp-business-field">
                  <label htmlFor="profile_image">Profile Picture</label>
                  <input
                    id="profile_image"
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;

                      setProfileImage(file);
                      setProfileImagePreview(URL.createObjectURL(file));
                    }}
                  />
                </div>
              </div>
            </section>

            <div className="cp-business-actions">
              {message && (
                <div
                  className="cp-business-message"
                  role="status"
                  style={{
                    color: messageType === "error" ? "#ff6b6b" : "#16e0b5",
                  }}
                >
                  {message}
                </div>
              )}

              <button
                type="button"
                className="cp-business-view-public"
                onClick={handleViewPublicCard}
              >
                View Public Card ↗
              </button>

              <button
                type="submit"
                className="cp-business-save"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : cardId && !creatingNew
                    ? "Update Business Card"
                    : "Create Business Card"}
              </button>
            </div>
          </form>

          <aside className="cp-business-preview">
            <div className="cp-business-preview-label">LIVE PREVIEW</div>

            <div className="cp-business-preview-card">
              <div className="cp-business-avatar">
                {profileImagePreview ? (
                  <img
                    src={profileImagePreview}
                    alt="Profile"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "50%",
                    }}
                  />
                ) : formData.full_name ? (
                  formData.full_name.charAt(0).toUpperCase()
                ) : (
                  "A"
                )}
              </div>

              <h3>{formData.full_name || "Your Name"}</h3>

              <span>{formData.job_title || "Your Job Title"}</span>

              <div className="cp-business-preview-line" />

              <p>{formData.phone || "Your phone"}</p>
              <p>{formData.email || "Your email"}</p>
              <p>{formData.website || "Your website"}</p>
              <p>{formData.address || "Your address"}</p>
            </div>
          </aside>
          {cardId && !creatingNew && (
            <section className="cp-business-card cp-business-qr-section">
              <h2>Business Card QR Code</h2>
              <p>Download your QR code or share your digital business card.</p>

              <div className="cp-business-qr-preview">
                <QRCodeCanvas
                  id="business-card-qr"
                  value={publicCardUrl}
                  size={220}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="H"
                  includeMargin
                />
              </div>

              <div className="cp-business-qr-actions">
                <button
                  type="button"
                  className="cp-business-view-public"
                  onClick={handleDownloadQR}
                >
                  Download QR
                </button>

                <button
                  type="button"
                  className="cp-business-save"
                  onClick={handleShareBusinessCard}
                >
                  Share Business Card
                </button>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default BusinessCard;
