import { useEffect, useRef, useState } from "react";
const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";
import "./PublicBusinessCard.css";

function PublicBusinessCard({ cardId }) {
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestedCardId = useRef(null);

  useEffect(() => {
    if (!cardId || requestedCardId.current === cardId) {
      return;
    }

    requestedCardId.current = cardId;
    const fetchBusinessCard = async () => {
      try {
        // داخل fetchBusinessCard:
        const response = await fetch(
          `${API_BASE_URL}/api/business-cards/${cardId}/public/`,
        );

        const data = await response.json();

        console.log("Public Business Card:", data);

        if (!response.ok) {
          throw new Error(data.error || "Failed to load Business Card");
        }

        setCard(data);
      } catch (error) {
        console.error("Public Business Card error:", error);
        setError("Unable to load Business Card.");
      } finally {
        setLoading(false);
      }
    };

    fetchBusinessCard();
  }, [cardId]);

  if (loading) {
    return (
      <div className="cp-public-business-page">
        <div className="cp-public-business-loading">
          Loading Business Card...
        </div>
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="cp-public-business-page">
        <div className="cp-public-business-error">
          {error || "Business Card not found."}
        </div>
      </div>
    );
  }

  const contact = card.contact_data || {};

  const publicUrl = `https://pulse-fought-powerful-mel.trycloudflare.com/business-card/${card.id}`;
  const handleShare = async () => {
    const shareData = {
      title: contact.full_name || "Business Card",
      text: `Business Card - ${contact.full_name || ""}`,
      url: publicUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        console.log("Share cancelled");
      }
    } else {
      await navigator.clipboard.writeText(publicUrl);
      alert("Business Card link copied!");
    }
  };

  const handleAddToContacts = () => {
    const vcard = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${contact.full_name || ""}`,
      `TITLE:${contact.job_title || ""}`,
      `TEL:${contact.phone || ""}`,
      `EMAIL:${contact.email || ""}`,
      `URL:${contact.website || ""}`,
      `ADR:;;${contact.address || ""}`,
      "END:VCARD",
    ].join("\n");

    const blob = new Blob([vcard], { type: "text/vcard;charset=utf-8" });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${contact.full_name || "contact"}.vcf`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const firstLetter = contact.full_name
    ? contact.full_name.charAt(0).toUpperCase()
    : "C";

  return (
    <div className="cp-public-business-page">
      <div className="cp-public-business-wrapper">
        {/* Brand */}
        <div className="cp-public-business-brand">
          <span>✦</span>
          Core<span>Pulse</span>
        </div>

        {/* Card */}
        <div className="cp-public-business-card">
          {/* Avatar */}

          <div className="cp-public-business-avatar">
            {card.profile_image ? (
              <img
                src={card.profile_image}
                alt={contact.full_name || "Profile"}
                className="cp-public-business-avatar-image"
              />
            ) : (
              firstLetter
            )}
          </div>

          {/* Name */}
          <h1>{contact.full_name || "Your Name"}</h1>

          {/* Job */}
          <p className="cp-public-business-job">
            {contact.job_title || "Professional"}
          </p>

          <div className="cp-public-business-line"></div>

          {/* Contact Information */}
          <div className="cp-public-business-info">
            {contact.phone && (
              <div className="cp-public-business-info-row">
                <span>📞</span>
                <a href={`tel:${contact.phone}`}>{contact.phone}</a>
              </div>
            )}

            {contact.email && (
              <div className="cp-public-business-info-row">
                <span>✉</span>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </div>
            )}

            {contact.website && (
              <div className="cp-public-business-info-row">
                <span>🌐</span>
                <a
                  href={
                    contact.website.startsWith("http")
                      ? contact.website
                      : `https://${contact.website}`
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {contact.website}
                </a>
              </div>
            )}

            {contact.address && (
              <div className="cp-public-business-info-row">
                <span>📍</span>
                <span>{contact.address}</span>
              </div>
            )}
          </div>

          {/* Action */}

          {/* Action */}

          <button
            className="cp-public-business-share-btn"
            onClick={handleShare}
          >
            Share Business Card
          </button>
        </div>

        {/* Footer */}
        <div className="cp-public-business-footer">
          Powered by <strong>CorePulse</strong>
        </div>
      </div>
    </div>
  );
}

export default PublicBusinessCard;
