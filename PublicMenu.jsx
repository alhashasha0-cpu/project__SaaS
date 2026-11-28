import { useEffect, useRef, useState } from "react";
import "./PublicMenu.css";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

function PublicMenu({ menuId }) {
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestedMenuId = useRef(null);

  useEffect(() => {
    const fetchMenu = async () => {
      setLoading(true);
      setError("");
      setMenu(null);

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/qr-menus/${menuId}/public/`,
        );

        if (!response.ok) {
          throw new Error(`Failed to load menu (${response.status})`);
        }

        const data = await response.json();
        setMenu(data);
      } catch (error) {
        console.error("Public menu error:", error);
        setError(error.message || "Unable to load this menu.");
      } finally {
        setLoading(false);
      }
    };

    if (menuId && requestedMenuId.current !== menuId) {
      requestedMenuId.current = menuId;
      fetchMenu();
    } else if (!menuId) {
      setError("Menu ID is missing.");
      setLoading(false);
    }
  }, [menuId]);

  if (loading) {
    return (
      <div className="public-menu-page">
        <div className="public-menu-loading">Loading menu...</div>
      </div>
    );
  }

  if (error || !menu) {
    return (
      <div className="public-menu-page">
        <div className="public-menu-error">
          <h2>Menu unavailable</h2>
          <p>{error || "Unable to load this menu."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="public-menu-page">
      <header className="public-menu-header">
        <div className="public-menu-logo">
          ✦ Core<span>Pulse</span>
        </div>
        <p>Digital Menu</p>
      </header>

      <main className="public-menu-content">
        <div className="public-menu-title">
          <span>OUR MENU</span>
          <h1>Menu</h1>
          <p>Fresh choices made for you.</p>
        </div>

        {menu.categories && menu.categories.length > 0 && (
          <div className="public-menu-categories">
            {menu.categories.map((category, index) => (
              <button type="button" key={index}>
                {category}
              </button>
            ))}
          </div>
        )}

        <div className="public-menu-items">
          {menu.items && menu.items.length > 0 ? (
            menu.items.map((item, index) => (
              <div className="public-menu-item" key={index}>
                <div className="public-menu-item-info">
                  {item.image_url && (
                    <img
                      className="public-menu-item-image"
                      src={item.image_url}
                      alt={item.name}
                    />
                  )}

                  <div>
                    <h3>{item.name}</h3>
                  </div>
                </div>

                <strong>JOD {Number(item.price || 0).toFixed(2)}</strong>
              </div>
            ))
          ) : (
            <div className="public-menu-empty">No menu items available.</div>
          )}
        </div>
      </main>

      <footer className="public-menu-footer">Powered by CorePulse</footer>
    </div>
  );
}

export default PublicMenu;
