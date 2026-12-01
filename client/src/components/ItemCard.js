import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import StarRating from "./StarRating";
import { api } from "../utils/api";

export default function ItemCard({ item, onCartChange }) {
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  const id = item._id || item.id;
  const image = item.image || item.imageUrl || item.images?.[0];
  const seller = item.seller?.name || item.sellerName || "Student seller";
  const rating = item.averageRating || item.rating || 0;
  const reviewsCount = item.reviewsCount || item.reviewCount || 0;

  async function handleAddToCart(event) {
    event.stopPropagation();
    setMessage("");

    if (!id) return;

    try {
      setAdding(true);
      await api("/cart", {
        method: "POST",
        body: { itemId: id },
      });
      setMessage("Added to cart");
      if (onCartChange) onCartChange(item);
    } catch (error) {
      setMessage(error.message || "Could not add item to cart");
    } finally {
      setAdding(false);
    }
  }

  return (
    <article
      className="item-card"
      onClick={() => navigate(`/items/${id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter") navigate(`/items/${id}`);
      }}
    >
      <div className="item-card-image">
        {image ? (
          <img src={image} alt={item.title || "Item"} />
        ) : (
          <div className="item-card-placeholder">No image</div>
        )}
      </div>

      <div className="item-card-content">
        <div className="item-card-top">
          <span className="item-category">{item.category || "Other"}</span>
          <strong className="item-price">
            {item.price !== undefined ? `${item.price} EGP` : "Price unavailable"}
          </strong>
        </div>

        <h3>{item.title || "Untitled item"}</h3>

        <p className="item-card-seller">Sold by {seller}</p>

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