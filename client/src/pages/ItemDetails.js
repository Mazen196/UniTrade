import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import { itemImage, imgFallback } from "../utils/image";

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
  const sellerName = item.seller?.name || "Student seller";
  const isSold = item.status === "sold";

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
    try {
      setRequesting(true);
      setMessage("");
      await api("/requests", { method: "POST", body: { itemId: id, message: requestMessage.trim() } });
      setMessage("Request sent ✓ The seller will answer it. Follow it from the Requests page.");
      setShowRequest(false);
      setRequestMessage("");
    } catch (err) {
      setMessage(err.message || "Could not send the request");
    } finally {
      setRequesting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await api(`/items/${id}`, { method: "DELETE" });
      navigate("/my-items");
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
              <strong>{sellerName}</strong>
              <p>{item.seller?.faculty || "University student"}</p>
              <StarRating rating={item.averageRating || 0} count={item.reviewsCount || 0} size="small" />
            </div>
          </Link>

          {isOwner ? (
            <div className="owner-actions">
              <Link className="btn btn-primary" to={`/items/${id}/edit`}>Edit item</Link>
              {!isSold && <button className="btn-delete" onClick={handleDelete}>Delete item</button>}
            </div>
          ) : isSold ? (
            <button className="btn btn-primary btn-wide" disabled>Sold</button>
          ) : (
            <>
              <div className="buy-actions">
                <button className="btn btn-primary" onClick={() => (user ? setShowRequest(!showRequest) : navigate("/login"))}>
                  Request to buy
                </button>
                <button className="btn btn-outline" onClick={handleAddToCart} disabled={adding}>
                  {adding ? "Adding..." : "Add to Cart"}
                </button>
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