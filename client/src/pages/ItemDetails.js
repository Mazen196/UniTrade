import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import { itemImage, imgFallback } from "../utils/image";

const MOCK_REQUESTS_KEY = "unitrade_mock_requests";

function saveMockRequest(newRequest) {
  try {
    const existing = JSON.parse(localStorage.getItem(MOCK_REQUESTS_KEY) || "[]");
    const updated = [newRequest, ...existing];
    localStorage.setItem(MOCK_REQUESTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors in restricted browser contexts
  }
}

export default function ItemDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  const [showRequest, setShowRequest] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadItem() {
      try {
        setLoading(true);
        setError("");
        const data = await api(`/items/${id}`);
        if (active) setItem(data.item || data);
      } catch (err) {
        if (active) setError(err.message || "Could not load item");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadItem();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <div className="page-section"><p className="state-message">Loading item...</p></div>;

  if (error || !item) {
    return (
      <div className="page-section">
        <div className="empty-box">
          <h2>Item not found</h2>
          <p>{error || "This item does not exist."}</p>
          <Link to="/items" className="btn btn-primary">Back to items</Link>
        </div>
      </div>
    );
  }

  const sellerId = String(item.seller?._id || item.seller?.id || item.seller || "");
  const userId = String(user?._id || user?.id || "");
  const isOwner = !!sellerId && !!userId && sellerId === userId;
  const isAdmin = user?.role === "admin";
  const canDelete = isOwner || isAdmin;
  const sellerName = item.seller?.name || "Student seller";
  const isSold = item.status === "sold" || item.status === "SOLD";

  async function handleReport() {
    if (!user) return navigate("/login");
    const reason = window.prompt("Why are you reporting this item?");
    if (!reason || reason.trim().length < 3) return;
    try {
      setReporting(true);
      setMessage("");
      await api("/reports", { method: "POST", body: { itemId: id, reason: reason.trim() } });
      setMessage("Report sent to the admin. Thank you.");
    } catch (err) {
      setMessage(err.message || "Could not send the report");
    } finally {
      setReporting(false);
    }
  }

  async function handleAddToCart() {
    if (!user) return navigate("/login");
    try {
      setAdding(true);
      setMessage("");
      await api("/cart", { method: "POST", body: { itemId: id } });
      setMessage("Item added to cart ✓");
    } catch (err) {
      setMessage(err.message || "Could not add item to cart");
    } finally {
      setAdding(false);
    }
  }

  async function handleRequest() {
    if (!user) return navigate("/login");
    const trimmedMessage = requestMessage.trim();

    try {
      setRequesting(true);
      setMessage("");

      await api("/requests", {
        method: "POST",
        body: { itemId: id, message: trimmedMessage },
      });

      setMessage("Request sent ✓ The seller will answer it. Follow it from the Requests page.");
      setShowRequest(false);
      setRequestMessage("");
    } catch (err) {
      // بيانات تجريبية لحين جاهزية endpoint الـ requests من الباك-إند
      const mockReq = {
        id: `mock-${Date.now()}`,
        itemId: id,
        itemTitle: item.title || "Item",
        itemPrice: Number(item.price ?? 0) || 0,
        itemStatus: item.status || "available",
        sellerId,
        sellerName,
        buyerId: userId,
        buyerName: user?.name || user?.email || "Student buyer",
        message: trimmedMessage,
        status: "pending",
        createdAt: new Date().toISOString(),
        isMock: true,
      };
      saveMockRequest(mockReq);

      setMessage(
        "Request saved as mock data (API endpoint not ready yet). You can view it in Requests."
      );
      setShowRequest(false);
      setRequestMessage("");
    } finally {
      setRequesting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await api(`/items/${id}`, { method: "DELETE" });
      navigate(isOwner ? "/my-items" : "/items");
    } catch (err) {
      setMessage(err.message || "Could not delete item");
    }
  }

  return (
    <div className="page-section">
      <p className="breadcrumb">
        <Link to="/items">Browse</Link> / <span>{item.category || "Item"}</span>
      </p>

      <div className="item-details">
        <div className="item-details-image">
          <img src={itemImage(item)} alt={item.title} onError={imgFallback} />
          {isSold && <span className="sold-ribbon">SOLD</span>}
        </div>

        <div className="item-details-info">
          <div className="item-badges">
            <span>{item.category || "Other"}</span>
            <span>{item.condition || "Condition not specified"}</span>
          </div>

          <h1>{item.title}</h1>
          <strong className="details-price">{item.price} EGP</strong>

          <p className="item-description">{item.description || "No description available."}</p>

          <Link to={`/users/${sellerId}`} className="seller-card seller-card-link">
            <div className="seller-avatar">{sellerName[0]?.toUpperCase()}</div>
            <div>
              <strong>
                {sellerName}
                {item.sellerIsTrusted && (
                  <span className="trusted-badge" title="Trusted seller: 3+ sales and a 4.5+ average rating">
                    <span className="trusted-badge-icon" aria-hidden="true">✓</span> Trusted Seller
                  </span>
                )}
              </strong>
              <p>{item.seller?.faculty || "University student"}</p>
              <StarRating rating={item.averageRating || 0} count={item.reviewsCount || 0} size="small" />
              <span style={{ display: "inline-block", marginTop: 6, fontSize: 13, fontWeight: 600 }}>
  View seller profile →
</span>
            </div>
          </Link>

          {canDelete ? (
            <div className="owner-actions">
              {isOwner && <Link className="btn btn-primary" to={`/items/${id}/edit`}>Edit item</Link>}
              {!isSold && (
                <button className="btn-delete" onClick={handleDelete}>
                  {isAdmin && !isOwner ? "Delete item (Admin)" : "Delete item"}
                </button>
              )}
            </div>
          ) : isSold ? (
            <button className="btn btn-primary btn-wide" disabled>Sold</button>
          ) : (
            <>
              <div className="buy-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => (user ? setShowRequest(!showRequest) : navigate("/login"))}
                >
                  Request to buy
                </button>
                <button className="btn btn-outline" onClick={handleAddToCart} disabled={adding}>
                  {adding ? "Adding..." : "Add to Cart"}
                </button>
                {!isOwner && (
                  <button className="btn btn-outline" onClick={handleReport} disabled={reporting}>
                    {reporting ? "Sending..." : "Report"}
                  </button>
                )}
              </div>

              {showRequest && (
                <div className="request-box">
                  <textarea
                    className="plain-textarea"
                    rows="3"
                    maxLength={300}
                    placeholder="Optional message to the seller (when and where can we meet?)"
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                  />
                  <button className="btn btn-primary btn-sm" onClick={handleRequest} disabled={requesting}>
                    {requesting ? "Sending..." : "Send request"}
                  </button>
                </div>
              )}
            </>
          )}

          {message && <p className="state-message">{message}</p>}
        </div>
      </div>
    </div>
  );
}