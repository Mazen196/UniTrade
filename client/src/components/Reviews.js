import React, { useEffect, useState } from "react";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "./StarRating";
import { Link } from "react-router-dom";

export default function Reviews({ itemId }) {
  const { user } = useAuth();

  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadReviews() {
    try {
      setLoading(true);
      setError("");

      const data = await api(`/items/${itemId}/reviews`);
      setReviews(Array.isArray(data) ? data : data.reviews || []);
    } catch (err) {
      setError(err.message || "Could not load reviews");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
  }, [itemId]);

  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
    : 0;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!comment.trim()) {
      setError("Please write a comment.");
      return;
    }

    try {
      setSubmitting(true);

      await api(`/items/${itemId}/reviews`, {
        method: "POST",
        body: {
          rating,
          comment: comment.trim(),
        },
      });

      setComment("");
      setRating(5);
      setMessage("Your review was added.");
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
      await api(`/reviews/${reviewId}`, {
        method: "DELETE",
      });

      setMessage("Review deleted.");
      await loadReviews();
    } catch (err) {
      setError(err.message || "Could not delete review");
    }
  }

  function isMyReview(review) {
    const reviewUserId = review.user?._id || review.user?.id || review.userId;
    const currentUserId = user?._id || user?.id;
    return reviewUserId && currentUserId && reviewUserId === currentUserId;
  }

  return (
    <section className="reviews-section">
      <h2>Reviews</h2>

      <div className="reviews-summary">
        <StarRating rating={averageRating} count={reviews.length} />
        <span>{reviews.length} review(s)</span>
      </div>

      {error && <p className="state-error">{error}</p>}
      {message && <p className="state-success">{message}</p>}

      {loading ? (
        <p className="state-message">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="state-message">No reviews yet.</p>
      ) : (
        <div className="reviews-list">
          {reviews.map((review) => (
            <article className="review-card" key={review._id || review.id}>
              <div className="review-header">
                <strong>
                  {review.user?.name || review.userName || "Student"}
                </strong>
                <StarRating rating={review.rating} size="small" />
              </div>

              <p>{review.comment}</p>

              {isMyReview(review) && (
                <button
                  type="button"
                  className="btn-delete"
                  onClick={() => handleDelete(review._id || review.id)}
                >
                  Delete my review
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="review-form-section">
        <h3>Write a Review</h3>

        {!user ? (
          <p>
            <Link to="/login">Login to write a review</Link>
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="review-form">
            <label>Your rating</label>
            <StarRating rating={rating} onChange={setRating} />

            <label htmlFor="review-comment">Your comment</label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience..."
              rows="4"
              required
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