import { useState } from "react";
import StarRating from "./StarRating";
import { api } from "../utils/api";

// Shown to the buyer on the "Sent" tab of Requests once the seller marks the
// sale as Done (item.status === "sold"). Posts to the same endpoint
// reviewController.createItemReview already exposes.
export default function ReviewForm({ itemId, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setError("Please choose a star rating");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      const data = await api(`/items/${itemId}/reviews`, {
        method: "POST",
        body: { rating, comment: comment.trim() },
      });
      onSubmitted(data.review);
    } catch (err) {
      setError(err.message || "Could not submit your review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="review-form-inline" onSubmit={handleSubmit}>
      <p className="review-form-label">Rate this purchase</p>
      <StarRating rating={rating} onChange={setRating} size="medium" />
      <textarea
        className="review-form-textarea"
        rows={3}
        placeholder="Leave a comment for the seller (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        disabled={submitting}
        maxLength={500}
      />
      {error && <span className="error-text">{error}</span>}
      <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
        {submitting ? "Submitting..." : "Submit review"}
      </button>
    </form>
  );
}