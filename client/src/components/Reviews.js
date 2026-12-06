import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";

// Read-only stars
function Stars({ value, size = 16 }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span aria-label={`${rounded} out of 5`} style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} style={{ fontSize: size, lineHeight: 1, color: n <= rounded ? "#f59e0b" : "#d6d3cd" }}>
          ★
        </span>
      ))}
    </span>
  );
}

export default function Reviews({ itemId, sellerId, onStats }) {
  const { user } = useAuth();
  const userId = String(user?.id || user?._id || "");
  const isAdmin = user?.role === "admin";

  const [reviews, setReviews] = useState([]);
  const [average, setAverage] = useState(0);
  const [count, setCount] = useState(0);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadReviews() {
    try {
      const data = await api(`/items/${itemId}/reviews`);
      const list = Array.isArray(data) ? data : data.reviews || [];
      const avg =
        typeof data?.average === "number"
          ? data.average
          : list.length
          ? list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length
          : 0;
      const cnt = typeof data?.count === "number" ? data.count : list.length;

      setReviews(list);
      setAverage(avg);
      setCount(cnt);
      if (onStats) onStats({ average: avg, count: cnt });
    } catch (err) {
      setError(err.message || "Could not load reviews");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);

  const isMine = (review) => {
    const authorId = String(review.author?.id || review.author?._id || "");
    return !!authorId && !!userId && authorId === userId;
  };

  const myReview = reviews.find(isMine);
  const isOwner = !!sellerId && !!userId && String(sellerId) === userId;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!rating) {
      setError("Please choose a star rating (1 to 5).");
      return;
    }

    try {
      setSubmitting(true);
      await api(`/items/${itemId}/reviews`, {
        method: "POST",
        body: { rating, comment: comment.trim() },
      });
      setComment("");
      setRating(0);
      setMessage("Thanks! Your review was added.");
      await loadReviews();
    } catch (err) {
      setError(err.message || "Could not submit your review");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(reviewId) {
    setError("");
    setMessage("");
    try {
      await api(`/reviews/${reviewId}`, { method: "DELETE" });
      setMessage("Review deleted.");
      await loadReviews();
    } catch (err) {
      setError(err.message || "Could not delete review");
    }
  }

  return (
    <section className="reviews-section">
      <h2>Ratings &amp; Reviews</h2>

      <div className="reviews-summary">
        {count > 0 ? (
          <>
            <span className="avg-number">{Number(average).toFixed(1)}</span>
            <span className="avg-out-of">/ 5</span>
            <Stars value={average} size={22} />
            <span>({count} {count === 1 ? "review" : "reviews"})</span>
          </>
        ) : (
          <span>No ratings yet</span>
        )}
      </div>

      {error && <p className="state-error">{error}</p>}
      {message && <p className="state-success">{message}</p>}

      {loading ? (
        <p className="state-message">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="state-message">No reviews yet. Be the first to review this item.</p>
      ) : (
        <div className="reviews-list">
          {reviews.map((review) => {
            const canDeleteReview = isMine(review) || isAdmin;
            const isAdminOnly = isAdmin && !isMine(review);

            return (
              <article className="review-card" key={review.id || review._id}>
                <div className="review-header">
                  <strong>{review.author?.name || "Student"}</strong>
                  <Stars value={review.rating} size={15} />
                </div>

                {review.comment && <p>{review.comment}</p>}

                {canDeleteReview && (
                  <button
                    type="button"
                    className="btn-delete"
                    onClick={() => handleDelete(review.id || review._id)}
                  >
                    {isAdminOnly ? "Delete review (Admin)" : "Delete my review"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="review-form-section">
        <h3>Write a Review</h3>

        {!user ? (
          <p>
            <Link to="/login">Login to write a review</Link>
          </p>
        ) : isOwner ? (
          <p className="state-message">You can't review your own listing.</p>
        ) : myReview ? (
          <p className="state-message">
            You already reviewed this item. Delete your review above if you want to write a new one.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="review-form">
            <label>Your rating</label>
            <div className="star-picker" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`star-pick ${n <= (hover || rating) ? "on" : ""}`}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => setRating(n)}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                >
                  ★
                </button>
              ))}
              <span className="star-pick-text">{rating ? `${rating} / 5` : "Select a rating"}</span>
            </div>

            <label htmlFor="review-comment">Your comment (optional)</label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience..."
              rows="4"
              maxLength={500}
            />

            <button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}