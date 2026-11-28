import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { apiFetch } from "../api";
import "./QRMenu.css";

const API_BASE_URL =
  "https://thereafter-covered-columns-bookmark.trycloudflare.com";

const FRONTEND_BASE_URL = "https://pulse-fought-powerful-mel.trycloudflare.com";

const EMPTY_MENU = {
  categories: [],
  items: [{ name: "", price: "" }],
};

function QRMenu({ onBack }) {
  const [menus, setMenus] = useState([]);
  const [menuId, setMenuId] = useState(null);

  const [visitsCount, setVisitsCount] = useState(null);
  const [visitsLoading, setVisitsLoading] = useState(false);

  const [categories, setCategories] = useState([]);
  const [categoryInput, setCategoryInput] = useState("");
  const [items, setItems] = useState([{ name: "", price: "" }]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [creatingNew, setCreatingNew] = useState(false);

  const publicMenuUrl = menuId ? `${FRONTEND_BASE_URL}/menu/${menuId}` : "";

  const getToken = () => localStorage.getItem("access_token");

  const fetchMenuVisits = async (selectedMenuId) => {
    if (!selectedMenuId) {
      setVisitsCount(null);
      return;
    }

    const token = getToken();

    setVisitsLoading(true);

    try {
      const response = await apiFetch(
        `${API_BASE_URL}/api/qr-menus/analytics/?menu_id=${selectedMenuId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to load menu visits.");
      }

      const data = await response.json();
      setVisitsCount(data.visits_count);
    } catch (error) {
      console.error("Menu visits error:", error);
      setVisitsCount(null);
    } finally {
      setVisitsLoading(false);
    }
  };

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const loadMenuIntoForm = (menu) => {
    setMenuId(menu.id);
    localStorage.setItem("selected_qr_menu_id", String(menu.id));
    fetchMenuVisits(menu.id);
    setCategories(menu.categories || []);

    setItems(
      menu.items?.length
        ? menu.items.map((item) => ({
            id: item.id ?? crypto.randomUUID(),
            name: item.name || "",
            price: item.price ?? "",
            image_url: item.image_url || "",
            imagePreview: item.image_url || "",
          }))
        : [{ id: crypto.randomUUID(), name: "", price: "" }],
    );

    setCreatingNew(false);
    setMessage("");
  };

  const fetchMenus = async () => {
    const token = getToken();

    if (!token) {
      throw new Error("Please log in again.");
    }

    const response = await apiFetch(`${API_BASE_URL}/api/qr-menus/`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to load QR menus (${response.status}).`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("The server returned an unexpected menu list.");
    }

    setMenus(data);

    if (data.length > 0) {
      const savedMenuId = Number(localStorage.getItem("selected_qr_menu_id"));

      const currentMenu =
        data.find((menu) => menu.id === savedMenuId) ||
        data.find((menu) => menu.id === menuId) ||
        data[0];

      if (!creatingNew) {
        loadMenuIntoForm(currentMenu);
      }
    } else {
      setMenuId(null);
      setCategories([]);
      setItems([{ name: "", price: "" }]);
    }
  };

  useEffect(() => {
    const initialize = async () => {
      try {
        await fetchMenus();
      } catch (error) {
        console.error("QR Menu loading error:", error);
        showMessage(error.message, "error");
      } finally {
        setLoading(false);
      }
    };

    initialize();
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNewMenu = () => {
    setMenuId(null);
    setCategories([...EMPTY_MENU.categories]);
    setItems([{ name: "", price: "" }]);
    setCategoryInput("");
    setCreatingNew(true);
    setMessage("");
  };

  const selectMenu = (event) => {
    const selectedId = Number(event.target.value);
    const selectedMenu = menus.find((menu) => menu.id === selectedId);

    if (selectedMenu) {
      loadMenuIntoForm(selectedMenu);
      fetchMenuVisits(selectedId);
    }
  };

  const addCategory = () => {
    const value = categoryInput.trim();

    if (!value) return;

    if (
      categories.some(
        (category) => category.toLowerCase() === value.toLowerCase(),
      )
    ) {
      showMessage("This category already exists.", "error");
      return;
    }

    setCategories((previous) => [...previous, value]);
    setCategoryInput("");
    setMessage("");
  };

  const removeCategory = (index) => {
    setCategories((previous) =>
      previous.filter((_, categoryIndex) => categoryIndex !== index),
    );
  };

  const addItem = () => {
    setItems((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        name: "",
        price: "",
      },
    ]);
  };

  const removeItem = (index) => {
    if (items.length === 1) return;

    setItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index),
    );
  };

  const updateItem = (index, field, value) => {
    setItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const copyMenuLink = async () => {
    if (!publicMenuUrl) return;

    try {
      await navigator.clipboard.writeText(publicMenuUrl);
      showMessage("Public menu link copied.");
    } catch (error) {
      console.error("Copy menu link error:", error);
      showMessage("Could not copy the menu link.", "error");
    }
  };

  const downloadQRCode = () => {
    const svg = document.getElementById("corepulse-menu-qr");

    if (!svg) return;

    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);

    const blob = new Blob([source], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `corepulse-menu-${menuId}.svg`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const token = getToken();

    if (!token) {
      showMessage("Please log in again.", "error");
      return;
    }

    const cleanItems = [];

    for (const item of items) {
      if (item.name.trim() === "") continue;

      let image_url = item.image_url || "";

      if (item.imageFile) {
        const formData = new FormData();
        formData.append("image", item.imageFile);

        const uploadResponse = await apiFetch(
          `${API_BASE_URL}/api/qr-menus/upload-item-image/`,
          {
            method: "POST",
            body: formData,
          },
        );

        if (!uploadResponse.ok) {
          showMessage("Failed to upload item image.", "error");
          return;
        }

        const uploadData = await uploadResponse.json();
        image_url = uploadData.image_url;
      }

      cleanItems.push({
        id: item.id,
        name: item.name.trim(),
        price: Number(item.price || 0),
        image_url,
      });
    }

    if (cleanItems.length === 0) {
      showMessage("Please add at least one menu item.", "error");
      return;
    }

    if (
      cleanItems.some((item) => !Number.isFinite(item.price) || item.price < 0)
    ) {
      showMessage("Please enter valid item prices.", "error");
      return;
    }

    const payload = {
      categories,
      items: cleanItems,
    };

    const isUpdating = menuId !== null && !creatingNew;

    const url = isUpdating
      ? `${API_BASE_URL}/api/qr-menus/${menuId}/`
      : `${API_BASE_URL}/api/qr-menus/`;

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
        const errorText =
          data.detail ||
          data.message ||
          Object.values(data).flat().filter(Boolean).join(" ") ||
          `Failed to save QR Menu (${response.status}).`;

        throw new Error(errorText);
      }

      if (!data.id) {
        throw new Error(
          "The menu was submitted, but the server did not return its ID.",
        );
      }

      setMenuId(data.id);
      setCreatingNew(false);

      const refreshedResponse = await apiFetch(
        `${API_BASE_URL}/api/qr-menus/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (refreshedResponse.ok) {
        const refreshedMenus = await refreshedResponse.json();

        if (Array.isArray(refreshedMenus)) {
          setMenus(refreshedMenus);

          const savedMenu = refreshedMenus.find((menu) => menu.id === data.id);

          if (savedMenu) {
            loadMenuIntoForm(savedMenu);
          }
        }
      }

      showMessage(
        isUpdating
          ? "QR Menu updated successfully."
          : "QR Menu created successfully.",
      );
    } catch (error) {
      console.error("QR Menu save error:", error);
      showMessage(error.message || "Failed to save QR Menu.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="cp-qr-page">
        <div className="cp-qr-loading">Loading QR Menus...</div>
      </div>
    );
  }

  return (
    <div className="cp-qr-page">
      <div className="cp-qr-topbar">
        <button className="cp-qr-back" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <div className="cp-qr-brand">
          <span>✦</span> Core<span>Pulse</span>
        </div>
      </div>

      <main className="cp-qr-content">
        <div className="cp-qr-header">
          <div>
            <div className="cp-qr-label">QR MENU</div>
            <h1>Build your digital menu</h1>
            <p>Create and manage your digital menus.</p>
          </div>

          <div className="cp-qr-status">
            {menuId && !creatingNew ? "Menu Active" : "New Menu"}
          </div>
        </div>

        <section className="cp-qr-card">
          <div className="cp-qr-card-header">
            <div>
              <h2>Manage Menus</h2>
              <p>Select an existing menu or create a new one.</p>

              <div className="cp-qr-visits">
                <span>Visits for selected menu</span>
                <strong>
                  {visitsLoading
                    ? "Loading..."
                    : visitsCount !== null
                      ? visitsCount
                      : "—"}
                </strong>
              </div>
            </div>

            <button
              type="button"
              className="cp-qr-add-item"
              onClick={startNewMenu}
            >
              + Create New Menu
            </button>
          </div>

          {menus.length > 0 && (
            <div className="cp-qr-category-input">
              <select
                value={creatingNew ? "" : (menuId ?? "")}
                onChange={selectMenu}
                aria-label="Select a menu"
              >
                <option value="" disabled>
                  Select a menu
                </option>

                {menus.map((menu, index) => (
                  <option key={menu.id} value={menu.id}>
                    Menu #{index + 1} — ID {menu.id}
                  </option>
                ))}
              </select>
            </div>
          )}

          {creatingNew && (
            <p>
              You are creating a new menu. Saving will create a separate menu.
            </p>
          )}
        </section>

        <form className="cp-qr-form" onSubmit={handleSubmit}>
          <section className="cp-qr-card">
            <div className="cp-qr-card-header">
              <div>
                <h2>Categories</h2>
                <p>Organize your menu into categories.</p>
              </div>
            </div>

            <div className="cp-qr-category-input">
              <input
                type="text"
                placeholder="e.g. Main Dishes"
                value={categoryInput}
                onChange={(event) => setCategoryInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCategory();
                  }
                }}
              />

              <button type="button" onClick={addCategory}>
                Add
              </button>
            </div>

            <div className="cp-qr-category-list">
              {categories.map((category, index) => (
                <div
                  className="cp-qr-category-tag"
                  key={`${category}-${index}`}
                >
                  <span>{category}</span>

                  <button
                    type="button"
                    onClick={() => removeCategory(index)}
                    aria-label={`Remove ${category}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="cp-qr-card">
            <div className="cp-qr-card-header">
              <div>
                <h2>Menu Items</h2>
                <p>Add the items your customers will see.</p>
              </div>

              <button
                type="button"
                className="cp-qr-add-item"
                onClick={addItem}
              >
                + Add Item
              </button>
            </div>

            <div className="cp-qr-items">
              {items.map((item, index) => (
                <div className="cp-qr-item-row" key={item.id ?? index}>
                  <input
                    type="text"
                    placeholder="Item name"
                    value={item.name}
                    onChange={(event) =>
                      updateItem(index, "name", event.target.value)
                    }
                  />

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Price"
                    value={item.price}
                    onChange={(event) =>
                      updateItem(index, "price", event.target.value)
                    }
                  />

                  <label className="cp-qr-image-upload">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;

                        setItems((previous) =>
                          previous.map((current, i) =>
                            i === index
                              ? {
                                  ...current,
                                  imageFile: file,
                                  imagePreview: URL.createObjectURL(file),
                                }
                              : current,
                          ),
                        );

                        event.target.value = "";
                      }}
                    />
                    <span>＋ Add Image</span>
                  </label>

                  {item.imagePreview && (
                    <div className="cp-qr-image-preview">
                      <img
                        src={item.imagePreview}
                        alt={item.name || "Menu item"}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    className="cp-qr-remove-item"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                    aria-label="Remove menu item"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>

          <div className="cp-qr-actions">
            {message && (
              <div
                className="cp-qr-message"
                role="status"
                style={{
                  color: messageType === "error" ? "#ff6b6b" : "#16e0b5",
                }}
              >
                {message}
              </div>
            )}

            <button type="submit" className="cp-qr-save" disabled={saving}>
              {saving
                ? "Saving..."
                : menuId && !creatingNew
                  ? "Update QR Menu"
                  : "Create QR Menu"}
            </button>
          </div>
        </form>

        {menuId && !creatingNew && (
          <section className="cp-qr-card cp-qr-public-card">
            <div className="cp-qr-card-header">
              <div>
                <h2>Your QR Code</h2>
                <p>Customers can scan this QR code to open your public menu.</p>
              </div>
            </div>

            <div className="cp-qr-public-content">
              <div className="cp-qr-code-wrap">
                <QRCode
                  id="corepulse-menu-qr"
                  value={publicMenuUrl}
                  size={220}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="H"
                />
              </div>

              <div className="cp-qr-public-info">
                <div className="cp-qr-url-box">{publicMenuUrl}</div>

                <div className="cp-qr-public-actions">
                  <button
                    type="button"
                    className="cp-qr-link-btn"
                    onClick={copyMenuLink}
                  >
                    Copy Menu Link
                  </button>

                  <button
                    type="button"
                    className="cp-qr-download-btn"
                    onClick={downloadQRCode}
                  >
                    Download QR
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default QRMenu;
