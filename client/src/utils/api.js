// One place for talking to the Express server.
const viteApiUrl =
  typeof import.meta !== "undefined" && import.meta.env
    ? (import.meta.env.VITE_API_URL || "").trim()
    : "";

const craApiUrl =
  typeof process !== "undefined" && process.env
    ? (process.env.REACT_APP_API_URL || "").trim()
    : "";

const fallbackProductionUrl = "https://unitrade-244cf.containers.snapdeploy.app/api";

const rawApiUrl = viteApiUrl || craApiUrl || fallbackProductionUrl;

// Normalize so API_URL always points cleanly to ".../api" without trailing slash
const normalizedBase = rawApiUrl.replace(/\/+$/, "");
export const API_URL = normalizedBase.endsWith("/api")
  ? normalizedBase
  : `${normalizedBase}/api`;

export const getToken = () => localStorage.getItem("unitrade_token");
export const setToken = (t) =>
  t ? localStorage.setItem("unitrade_token", t) : localStorage.removeItem("unitrade_token");

function handleUnauthorized() {
  setToken(null);
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
    window.location.assign("/login");
  }
}

function buildEndpointUrl(path) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  // Avoid duplicating "/api" if caller already passed "/api/..."
  if (API_URL.endsWith("/api") && cleanPath.startsWith("/api/")) {
    return `${API_URL}${cleanPath.slice(4)}`;
  }
  return `${API_URL}${cleanPath}`;
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(buildEndpointUrl(path), {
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
