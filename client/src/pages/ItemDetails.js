import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import Field from "../components/Field";
import { itemImage, imgFallback } from "../utils/image";
import { validatePrice } from "../utils/validators";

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
  const [requestOfferPrice, setRequestOfferPrice] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [reporting, setReporting] = useState(false);

  // My own pending request for this item, as known by the server — not just local
  // state — so "Request to buy" still reads "Cancel request" after a refresh or a
  // visit from somewhere else. null = no pending request (or still checking).
  const [pendingRequest, setPendingRequest] = useState(null);
  const [checkingRequest, setCheckingRequest] = useState(false);
  const [cancelling, setCancelling] = useState(false);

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

  // Prefill the offer with the listed price once the item loads, so the buyer only
  // has to change it if they want to offer something different.
  useEffect(() => {
    if (item && !requestOfferPrice) setRequestOfferPrice(String(item.price));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  // Once the item (and the seller it belongs to) is known, ask the server whether
  // I already have a pending request on it. Skipped for the owner, who can never
  // request their own item.
  useEffect(() => {
    if (!item || !user) {
      setPendingRequest(null);
      return;
    }
    const sellerIdLocal = String(item.seller?._id || item.seller?.id || item.seller || "");
    const userIdLocal = String(user?._id || user?.id || "");
    if (sellerIdLocal && sellerIdLocal === userIdLocal) {
      setPendingRequest(null);
      return;
    }

    let active = true;
    setCheckingRequest(true);
    api(`/requests/item/${id}`)
      .then((data) => {
        if (active) setPendingRequest(data.request || null);
      })
      .catch(() => {
        if (active) setPendingRequest(null);
      })
      .finally(() => {
        if (active) setCheckingRequest(false);
      });
    return () => {
      active = false;
    };
  }, [item, user, id]);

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
  // Accepted but not yet marked Done by the seller (see requestController.answerRequest /
  // completeRequest) — hidden from browsing and not purchasable by anyone else meanwhile.
  const isReserved = item.status === "reserved" || item.status === "RESERVED";
  // Only a non-admin owner loses the delete button while a sale is in progress — an
  // admin can still remove a reserved/sold listing (matches itemController.deleteItem).
  const canShowDeleteButton = isAdmin || (!isSold && !isReserved);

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
    const offerError = validatePrice(requestOfferPrice);
    if (offerError) {
      setMessage(offerError);
      return;
    }

    try {
      setRequesting(true);
      setMessage("");

      const data = await api("/requests", {
        method: "POST",
        body: { itemId: id, message: trimmedMessage, offerPrice: Number(requestOfferPrice) },
      });

      setPendingRequest(
        data.request
          ? { id: data.request.id, offerPrice: data.request.offerPrice, message: data.request.message }
          : { id: null, offerPrice: Number(requestOfferPrice) }
      );
      setMessage("Request sent ✓ The seller will answer it. Follow it from the Requests page.");
      setShowRequest(false);
      setRequestMessage("");
    } catch (err) {
      setMessage(err.message || "Could not send the request");
    } finally {
      setRequesting(false);
    }
  }

  async function handleCancelRequest() {
    if (!pendingRequest?.id) return;
    try {
      setCancelling(true);
      setMessage("");
      await api(`/requests/${pendingRequest.id}`, { method: "DELETE" });
      setPendingRequest(null);
      setMessage("Request cancelled.");
    } catch (err) {
      setMessage(err.message || "Could not cancel the request");
    } finally {
      setCancelling(false);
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

  // coment
  return (
    <div className="page-section">
      <p className="breadcrumb">
        <Link to="/items">Browse</Link> / <span>{item.category || "Item"}</span>
      </p>

      <div className="item-details">
        <div className="item-details-image">
          <img src={itemImage(item)} alt={item.title} onError={imgFallback} />
          {(isSold || isReserved) && (
            <span className="sold-ribbon">{isSold ? "SOLD" : "RESERVED"}</span>
          )}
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
              {canShowDeleteButton && (
                <button className="btn-delete" onClick={handleDelete}>
                  {isAdmin && !isOwner ? "Delete item (Admin)" : "Delete item"}
                </button>
              )}
              {isReserved && (
                <p className="state-message">
                  This item is reserved for a buyer — manage the sale from your Requests page.
                </p>
              )}
            </div>
          ) : isSold ? (
            <button className="btn btn-primary btn-wide" disabled>Sold</button>
          ) : isReserved ? (
            <button className="btn btn-primary btn-wide" disabled>Reserved</button>
          ) : (
            <>
              <div className="buy-actions">
                <button
                  className="btn btn-primary"
                  disabled={checkingRequest || cancelling}
                  onClick={() => {
                    if (!user) return navigate("/login");
                    if (pendingRequest) {
                      handleCancelRequest();
                    } else {
                      setShowRequest(!showRequest);
                    }
                  }}
                >
                  {pendingRequest
                    ? cancelling
                      ? "Cancelling..."
                      : "Cancel request"
                    : "Request to buy"}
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

              {pendingRequest && (
                <p className="state-message">
                  You offered {pendingRequest.offerPrice} EGP — waiting for the seller to respond.
                </p>
              )}

              {showRequest && !pendingRequest && (
                <div className="request-box">
                  <Field
                    label="Your offer (EGP)"
                    name="offerPrice"
                    type="number"
                    value={requestOfferPrice}
                    onChange={(e) => setRequestOfferPrice(e.target.value)}
                  />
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