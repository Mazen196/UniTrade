import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import Reviews from "../components/Reviews";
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
  const avg = Number(item.averageRating || item.rating || 0);
  const cnt = item.reviewsCount || item.reviewCount || 0;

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

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await api(`/items/${id}`, { method: "DELETE" });
      navigate("/my-items");
    } catch (err) {
      setMessage(err.message || "Could not delete item");
    }
  }

  // Reviews component tells us the fresh average after any add/delete
  function handleStats({ average, count }) {
    setItem((prev) => (prev ? { ...prev, averageRating: average, reviewsCount: count } : prev));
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

          <div className="details-rating">
            <StarRating rating={avg} count={cnt} />
            {cnt > 0 && <span className="rating-out-of">{avg.toFixed(1)} / 5</span>}
          </div>

          <p className="item-description">{item.description || "No description available."}</p>

          <div className="seller-card">
            <div className="seller-avatar">{sellerName[0]?.toUpperCase()}</div>
            <div>
              <strong>{sellerName}</strong>
              <p>{item.seller?.faculty || "University student"}</p>
            </div>
          </div>

          {isOwner ? (
            <div className="owner-actions">
              <Link className="btn btn-primary" to={`/items/${id}/edit`}>Edit item</Link>
              <button className="btn-delete" onClick={handleDelete}>Delete item</button>
            </div>
          ) : (
            <button className="btn btn-primary btn-wide" onClick={handleAddToCart} disabled={adding || isSold}>
              {isSold ? "Sold" : adding ? "Adding..." : "Add to Cart"}
            </button>
          )}

          {message && <p className="state-message">{message}</p>}
        </div>
      </div>

      <Reviews itemId={id} sellerId={sellerId} onStats={handleStats} />
    </div>
  );
}