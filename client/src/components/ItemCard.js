import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import StarRating from "./StarRating";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { itemImage, imgFallback } from "../utils/image";

export default function ItemCard({ item, onCartChange, onDelete }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cartStatus, setCartStatus] = useState("idle"); // "idle" | "added" | "error"
  const [errorText, setErrorText] = useState("");

  const id = item._id || item.id;
  const sellerId =
    item.seller?._id || item.seller?.id || (typeof item.seller === "string" ? item.seller : "");
  const seller = item.seller?.name || item.sellerName || "Student seller";
  const rating = item.averageRating || item.rating || 0;
  const reviewsCount = item.reviewsCount || item.reviewCount || 0;
  const isAdmin = user?.role === "admin";

  async function handleAddToCart(event) {
    event.stopPropagation();
    if (!id || adding) return;
    setErrorText("");

    try {
      setAdding(true);
      await api("/cart", { method: "POST", body: { itemId: id } });
      setCartStatus("added");
      if (onCartChange) onCartChange(item);
      setTimeout(() => setCartStatus("idle"), 2000);
    } catch (error) {
      setCartStatus("error");
      setErrorText(error.message || "Could not add item");
      setTimeout(() => {
        setCartStatus("idle");
        setErrorText("");
      }, 2500);
    } finally {
      setAdding(false);
    }
  }

  async function handleAdminDelete(event) {
    event.stopPropagation();
    if (!id || deleting) return;
    if (!window.confirm(`Admin action: Delete "${item.title || "this item"}"?`)) return;

    try {
      setDeleting(true);
      await api(`/items/${id}`, { method: "DELETE" });
      if (onDelete) onDelete(id);
    } catch (error) {
      setErrorText(error.message || "Could not delete item");
    } finally {
      setDeleting(false);
    }
  }

  const open = () => navigate(`/items/${id}`);

  const buttonLabel = adding
    ? "Adding..."
    : cartStatus === "added"
    ? "Added to Cart ✓"
    : cartStatus === "error"
    ? "Try Again"
    : "Add to Cart";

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
        <p className="item-card-seller">
          by{" "}
          {sellerId ? (
            <Link
              to={`/users/${sellerId}`}
              className="seller-inline-link"
              onClick={(e) => e.stopPropagation()}
            >
              {seller}
            </Link>
          ) : (
            seller
          )}
        </p>
        <StarRating rating={rating} count={reviewsCount} size="small" />

        <button
          type="button"
          className={`btn btn-primary item-cart-button ${
            cartStatus === "added" ? "is-added" : cartStatus === "error" ? "is-error" : ""
          }`}
          onClick={handleAddToCart}
          disabled={adding || deleting}
        >
          {buttonLabel}
        </button>

        {isAdmin && (
          <button
            type="button"
            className="btn-delete"
            style={{ marginTop: "8px", width: "100%" }}
            onClick={handleAdminDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete (Admin)"}
          </button>
        )}

        {errorText && <p className="item-card-message">{errorText}</p>}
      </div>
    </article>
  );
}