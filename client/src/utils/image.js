import { API_URL } from "./api";

// Grey/cream picture used when an item has no photo (or the photo fails to load)
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
  '<rect width="400" height="300" fill="#F3EEE6"/>' +
  '<g fill="none" stroke="#C9BFAE" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">' +
  '<rect x="140" y="95" width="120" height="95" rx="10"/>' +
  '<circle cx="178" cy="128" r="9"/>' +
  '<path d="M148 182 L185 148 L212 170 L232 152 L252 182"/></g>' +
  '<text x="200" y="228" font-family="Arial" font-size="18" fill="#A99F8D" text-anchor="middle">No image</text>' +
  "</svg>";
export const PLACEHOLDER = "data:image/svg+xml;utf8," + encodeURIComponent(svg);

// "/uploads/abc.png" -> "http://localhost:5000/uploads/abc.png"
export function resolveImageUrl(url) {
  if (!url) return "";
  if (/^(https?:|blob:|data:)/.test(url)) return url;
  const origin = API_URL.replace(/\/api\/?$/, "");
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

// Works with whatever shape the item comes in
export function itemImage(item) {
  const raw = item?.imageUrl || item?.image || (Array.isArray(item?.images) ? item.images[0] : "");
  return resolveImageUrl(raw) || PLACEHOLDER;
}

// Use as <img onError={imgFallback} /> so a broken link never shows a broken icon
export function imgFallback(e) {
  if (e.target.src !== PLACEHOLDER) e.target.src = PLACEHOLDER;
}