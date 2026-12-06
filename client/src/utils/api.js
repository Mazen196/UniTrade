// One place for talking to the Express server.
// If REACT_APP_API_URL is not configured, use the same host that served the
// frontend. This supports localhost and other devices on the same LAN without
// hard-coding a developer's private IP address into the source code.
const configuredApiUrl = (process.env.REACT_APP_API_URL || "").trim();
const browserHost = typeof window !== "undefined" ? window.location.hostname : "localhost";
const browserProtocol = typeof window !== "undefined" ? window.location.protocol : "http:";
const inferredApiUrl = `${browserProtocol}//${browserHost}:5000/api`;
export const API_URL = (configuredApiUrl || inferredApiUrl).replace(/\/$/, "");

export const getToken = () => localStorage.getItem("unitrade_token");
export const setToken = (t) =>
  t ? localStorage.setItem("unitrade_token", t) : localStorage.removeItem("unitrade_token");

function handleUnauthorized() {
  setToken(null);
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
    window.location.assign("/login");
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is it running?");
  }

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && token) {
    handleUnauthorized();
    throw new Error(data.message || "Session expired. Please login again.");
  }

  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("image", file);

  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}/upload`, {
      method: "POST",
      headers,
      body: formData,
    });
  } catch {
    throw new Error("Cannot reach the server. Is it running?");
  }

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && token) {
    handleUnauthorized();
    throw new Error(data.message || "Session expired. Please login again.");
  }

  if (!res.ok) throw new Error(data.message || "Image upload failed");
  return data;
}