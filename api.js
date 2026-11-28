const API_BASE_URL = "https://thereafter-covered-columns-bookmark.trycloudflare.com";

export async function refreshAccessToken() {
  const refreshToken = localStorage.getItem("refresh_token");

  if (!refreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/token/refresh/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refresh: refreshToken,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.access) {
      return null;
    }

    localStorage.setItem("access_token", data.access);

    return data.access;
  } catch (error) {
    console.error("Token refresh error:", error);
    return null;
  }
}

export async function apiFetch(url, options = {}) {
  let accessToken = localStorage.getItem("access_token");

  const headers = new Headers(options.headers || {});

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  let response = await fetch(url, {
    ...options,
    headers,
  });

  // Access token is still valid
  if (response.status !== 401) {
    return response;
  }

  // Try to get a new access token
  accessToken = await refreshAccessToken();

  if (!accessToken) {
    return response;
  }

  // Retry the original request with the new token
  const retryHeaders = new Headers(options.headers || {});
  retryHeaders.set("Authorization", `Bearer ${accessToken}`);

  response = await fetch(url, {
    ...options,
    headers: retryHeaders,
  });

  return response;
}
