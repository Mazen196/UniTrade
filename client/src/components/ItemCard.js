import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import StarRating from "./StarRating";
import { api } from "../utils/api";
import { itemImage, imgFallback } from "../utils/image";

export default function ItemCard({ item, onCartChange }) {
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  const id = item._id || item.id;
  const seller = item.seller?.name || item.sellerName || "Student seller";
  const rating = item.averageRating || item.rating || 0;
  const reviewsCount = item.reviewsCount || item.reviewCount || 0;

  async function handleAddToCart(event) {
    event.stopPropagation();
    setMessage("");
    if (!id) return;
    try {
      setAdding(true);
      await api("/cart", { method: "POST", body: { itemId: id } });
      setMessage("Added to cart ✓");
      if (onCartChange) onCartChange(item);
    } catch (error) {
      setMessage(error.message || "Could not add item to cart");
    } finally {
      setAdding(false);
    }
  }

  const open = () => navigate(`/items/${id}`);

  return (
    <article
      className="item-card"
      onClick={open}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && open()}
    >
      <div className="item-card-image">
        <img src={itemImage(item)} alt={item.title || "Item"} onError={imgFallback} />
        {item.condition && <span className="item-card-badge">{item.condition}</span>}
      </div>

      <div className="item-card-content">
        <span className="item-category">{item.category || "Other"}</span>
        <h3>{item.title || "Untitled item"}</h3>
        <strong className="item-price">
          {item.price !== undefined ? `${item.price} EGP` : "Price unavailable"}
        </strong>
        <p className="item-card-seller">by {seller}</p>
        <StarRating rating={rating} count={reviewsCount} size="small" />

        <button
          type="button"
          className="btn btn-primary item-cart-button"
          onClick={handleAddToCart}
          disabled={adding}
        >
          {adding ? "Adding..." : "Add to Cart"}
        </button>
        {message && <p className="item-card-message">{message}</p>}
      </div>
    </article>
  );
}