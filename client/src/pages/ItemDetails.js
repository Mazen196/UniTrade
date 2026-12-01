import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import Reviews from "../components/Reviews";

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

  if (loading) {
    return <main className="container page-section">Loading item...</main>;
  }

  if (error || !item) {
    return (
      <main className="container page-section">
        <h1>404 - Item Not Found</h1>
        <p>{error || "This item does not exist."}</p>
        <Link to="/items">Back to items</Link>
      </main>
    );
  }

  const sellerId = item.seller?._id || item.seller?.id || item.sellerId;
  const userId = user?._id || user?.id;
  const isOwner = sellerId && userId && sellerId === userId;

  const image = item.image || item.imageUrl || item.images?.[0];
  const sellerName = item.seller?.name || item.sellerName || "Student seller";

  async function handleAddToCart() {
    try {
      setAdding(true);
      setMessage("");

      await api("/cart", {
        method: "POST",
        body: { itemId: id },
      });

      setMessage("Item added to cart.");
    } catch (err) {
      setMessage(err.message || "Could not add item to cart");
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm("Are you sure you want to delete this item?");
    if (!confirmed) return;

    try {
      await api(`/items/${id}`, { method: "DELETE" });
      navigate("/items");
    } catch (err) {
      setMessage(err.message || "Could not delete item");
    }
  }

  return (
    <main className="container page-section">
      <div className="item-details">
        <div className="item-details-image">
          {image ? (
            <img src={image} alt={item.title} />
          ) : (
            <div className="item-card-placeholder">No image available</div>
          )}
        </div>

        <div className="item-details-info">
          <div className="item-badges">
            <span>{item.category || "Other"}</span>
            <span>{item.condition || "Condition not specified"}</span>
          </div>

          <h1>{item.title}</h1>

          <strong className="details-price">
            {item.price} EGP
          </strong>

          <StarRating
            rating={item.averageRating || item.rating || 0}
            count={item.reviewsCount || item.reviewCount || 0}
          />

          <p className="item-description">
            {item.description || "No description available."}
          </p>

          <div className="seller-card">
            <h3>Seller</h3>
            <p>{sellerName}</p>
            <p>{item.seller?.faculty || ""}</p>
          </div>

          {isOwner ? (
            <div className="owner-actions">
              <Link className="btn btn-primary" to={`/items/${id}/edit`}>
                Edit Item
              </Link>

              <button className="btn-delete" onClick={handleDelete}>
                Delete Item
              </button>
            </div>
          ) : (
            <button
              className="btn btn-primary"
              onClick={handleAddToCart}
              disabled={adding}
            >
              {adding ? "Adding..." : "Add to Cart"}
            </button>
          )}

          {message && <p className="state-message">{message}</p>}
        </div>
      </div>

      <Reviews itemId={id} />
    </main>
  );
}