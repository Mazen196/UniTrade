import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "./StarRating";

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function SellerReviews({ sellerId, onStats }) {
  const { user } = useAuth();
  const userId = String(user?.id || user?._id || "");
  const isAdmin = user?.role === "admin";
  const isOwner = !!sellerId && !!userId && String(sellerId) === userId;

  const [reviews, setReviews] = useState([]);
  const [average, setAverage] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadReviews() {
    if (!sellerId) return;
    try {
      setError("");
      const data = await api(`/users/${sellerId}/reviews`);
      const list = Array.isArray(data) ? data : data.reviews || [];
      const avg =
        typeof data?.average === "number"
          ? data.average
          : list.length
          ? Math.round((list.reduce((s, r) => s + Number(r.rating || 0), 0) / list.length) * 10) / 10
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
  }, [sellerId]);

  const isMine = (review) => {
    const authorId = String(review.author?.id || review.author?._id || "");
    return !!authorId && !!userId && authorId === userId;
  };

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
            <StarRating rating={average} count={count} size="medium" />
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
        <p className="state-message">No reviews yet. Reviews appear after a purchase is completed.</p>
      ) : (
        <div className="reviews-list">
          {reviews.map((review) => {
            const reviewId = review.id || review._id;
            const canDeleteReview = isMine(review) || isAdmin;
            const isAdminOnly = isAdmin && !isMine(review);

            return (
              <article className="review-card" key={reviewId}>
                <div className="review-header">
                  <strong>
                    {review.author?.id ? (
                      <Link to={`/users/${review.author.id}`}>{review.author.name}</Link>
                    ) : (
                      review.author?.name || "Student"
                    )}
                  </strong>
                  <StarRating rating={review.rating} size="small" />
                </div>

                {review.comment && <p>{review.comment}</p>}

                <p className="review-meta">
                  {review.item?.title ? `Bought: ${review.item.title} · ` : ""}
                  {review.createdAt ? formatDate(review.createdAt) : ""}
                </p>

                {canDeleteReview && (
                  <button
                    type="button"
                    className="btn-delete"
                    onClick={() => handleDelete(reviewId)}
                  >
                    {isAdminOnly ? "Delete review (Admin)" : "Delete my review"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {!isOwner && (
        <div className="review-form-section">
          {!user ? (
            <p>
              <Link to="/login" className="btn btn-outline btn-sm">
                Login to review
              </Link>
            </p>
          ) : (
            <p className="state-message">
              Bought an item from this seller?{" "}
              <Link to="/requests">Go to Requests</Link> to rate your completed purchase.
            </p>
          )}
        </div>
      )}
    </section>
  );
}