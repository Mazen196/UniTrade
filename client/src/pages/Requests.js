import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import StarRating from "../components/StarRating";
import { itemImage, imgFallback } from "../utils/image";

export default function Requests() {
  const [tab, setTab] = useState("received");
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [reviewFor, setReviewFor] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const [s, r] = await Promise.all([api("/requests/sent"), api("/requests/received")]);
      setSent(s.requests || []);
      setReceived(r.requests || []);
    } catch (err) {
      setError(err.message || "Could not load requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function answer(request, status) {
    setBusyId(request.id);
    setError("");
    try {
      await api(`/requests/${request.id}`, { method: "PUT", body: { status } });
      await load();
    } catch (err) {
      setError(err.message || "Could not update the request");
    } finally {
      setBusyId(null);
    }
  }

  async function cancelRequest(request) {
    if (!window.confirm("Cancel this request?")) return;
    setBusyId(request.id);
    setError("");
    try {
      await api(`/requests/${request.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message || "Could not cancel the request");
    } finally {
      setBusyId(null);
    }
  }

  function openReview(request) {
    setReviewFor(request);
    setRating(5);
    setComment("");
    setReviewError("");
  }

  async function submitReview() {
    if (!comment.trim()) return setReviewError("Please write a short comment.");
    try {
      setSubmitting(true);
      setReviewError("");
      await api(`/items/${reviewFor.item.id}/reviews`, {
        method: "POST",
        body: { rating, comment: comment.trim() },
      });
      setReviewFor(null);
      await load();
    } catch (err) {
      setReviewError(err.message || "Could not submit your review");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="page-section"><p className="state-message">Loading requests...</p></div>;

  const list = tab === "received" ? received : sent;
  const pendingCount = received.filter((r) => r.status === "pending").length;

  return (
    <div className="page-section">
      <div className="my-header">
        <div>
          <h1>Requests</h1>
          <p className="my-sub">Purchase requests you sent and received.</p>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab ${tab === "received" ? "active" : ""}`} onClick={() => setTab("received")}>
          Received{pendingCount > 0 && <span className="tab-badge">{pendingCount}</span>}
        </button>
        <button type="button" className={`tab ${tab === "sent" ? "active" : ""}`} onClick={() => setTab("sent")}>
          Sent
        </button>
      </div>

      {error && <div className="alert">{error}</div>}

      {list.length === 0 ? (
        <div className="empty-box">
          <h2>No requests yet</h2>
          <p>
            {tab === "received"
              ? "When someone asks to buy your item, it appears here."
              : "Open an item and press \"Request to buy\"."}
          </p>
          {tab === "sent" && <Link to="/items" className="btn btn-primary">Browse items</Link>}
        </div>
      ) : (
        <div className="req-list">
          {list.map((r) => (
            <div className="req-card" key={r.id}>
              <Link to={`/items/${r.item?.id}`} className="req-img">
                <img src={itemImage({ imageUrl: r.item?.imageUrl })} alt="" onError={imgFallback} />
              </Link>

              <div className="req-body">
                <div className="req-top">
                  <Link to={`/items/${r.item?.id}`} className="req-title">{r.item?.title || "Item"}</Link>
                  <span className={`req-status ${r.status}`}>{r.status}</span>
                </div>
                <div className="req-price">{r.item?.price} EGP</div>
                <p className="req-who">
                  {tab === "received" ? "From " : "To "}
                  {tab === "received"
                    ? <Link to={`/users/${r.buyer?.id}`}>{r.buyer?.name}</Link>
                    : <Link to={`/users/${r.seller?.id}`}>{r.seller?.name}</Link>}
                  {" · "}
                  {new Date(r.createdAt).toLocaleDateString("en-GB")}
                </p>
                {r.message && <p className="req-message">"{r.message}"</p>}

                <div className="req-actions">
                  {tab === "received" && r.status === "pending" && (
                    <>
                      <button type="button" className="btn btn-primary btn-sm" disabled={busyId === r.id} onClick={() => answer(r, "accepted")}>
                        Accept
                      </button>
                      <button type="button" className="btn btn-danger-soft btn-sm" disabled={busyId === r.id} onClick={() => answer(r, "rejected")}>
                        Reject
                      </button>
                    </>
                  )}
                  {tab === "sent" && r.status === "pending" && (
                    <>
                      <span className="req-note">Waiting for the seller...</span>
                      <button type="button" className="btn btn-danger-soft btn-sm" disabled={busyId === r.id} onClick={() => cancelRequest(r)}>
                        {busyId === r.id ? "Cancelling..." : "Cancel request"}
                      </button>
                    </>
                  )}
                  {tab === "sent" && r.status === "accepted" && !r.reviewed && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => openReview(r)}>
                      Leave a review
                    </button>
                  )}
                  {tab === "sent" && r.status === "accepted" && r.reviewed && <span className="req-note">Reviewed ✓</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewFor && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h2>Review {reviewFor.seller?.name}</h2>
            <p>You bought <strong>{reviewFor.item?.title}</strong>. How was the deal?</p>
            <StarRating rating={rating} onChange={setRating} />
            <textarea
              className="plain-textarea"
              rows="4"
              maxLength={500}
              placeholder="Write a short comment..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            {reviewError && <p className="error-text">{reviewError}</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" disabled={submitting} onClick={() => setReviewFor(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" disabled={submitting} onClick={submitReview}>
                {submitting ? "Sending..." : "Submit review"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}