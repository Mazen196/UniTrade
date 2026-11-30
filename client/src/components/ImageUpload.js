import { useEffect, useState } from "react";
import { API_URL } from "../utils/api";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export function resolveImageUrl(url) {
  if (!url) return "";
  if (url.startsWith("http") || url.startsWith("blob:") || url.startsWith("data:")) {
    return url;
  }
  const origin = API_URL.replace(/\/api\/?$/, "");
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function ImageUpload({ currentImageUrl = "", onFileSelect, error = "", disabled = false }) {
  const [preview, setPreview] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      setLocalError("");
      setPreview("");
      onFileSelect(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setLocalError("Only JPG, PNG, and WEBP images are allowed");
      setPreview("");
      onFileSelect(null);
      e.target.value = "";
      return;
    }

    if (file.size > MAX_SIZE) {
      setLocalError("Image size must be 5MB or less");
      setPreview("");
      onFileSelect(null);
      e.target.value = "";
      return;
    }

    setLocalError("");
    setPreview(URL.createObjectURL(file));
    onFileSelect(file);
  };

  const displaySrc = preview || resolveImageUrl(currentImageUrl);
  const shownError = localError || error;

  return (
    <div className="field">
      <label htmlFor="item-image">Item Image (JPG, PNG, WEBP — max 5MB)</label>
      <input
        id="item-image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        disabled={disabled}
        className={shownError ? "input-error" : ""}
      />
      {shownError && <span className="error-text">{shownError}</span>}
      {displaySrc && (
        <div style={{ marginTop: "10px" }}>
          <img
            src={displaySrc}
            alt="Item preview"
            style={{
              maxWidth: "240px",
              maxHeight: "180px",
              objectFit: "cover",
              borderRadius: "8px",
              border: "1px solid var(--line)",
              display: "block",
            }}
          />
        </div>
      )}
    </div>
  );
}