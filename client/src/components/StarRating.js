import React from "react";

export default function StarRating({ rating = 0, count, onChange, size = "medium" }) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));

  return (
    <div className={`star-rating star-rating-${size}`}>
      <div className="star-rating-stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={`star ${star <= value ? "active" : ""}`}
            onClick={() => onChange && onChange(star)}
            disabled={!onChange}
            aria-label={`${star} stars`}
          >
            ★
          </button>
        ))}
      </div>

      <span className="star-rating-value">{value.toFixed(1)}</span>
      {count !== undefined && (
        <span className="star-rating-count">({count})</span>
      )}
    </div>
  );
}