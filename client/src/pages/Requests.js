import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import ReviewForm from "../components/ReviewForm";

function normalizeRequest(req) {
  const itemObj = typeof req.item === "object" && req.item !== null ? req.item : null;
  const buyerObj = typeof req.buyer === "object" && req.buyer !== null ? req.buyer : null;
  const sellerObj = typeof req.seller === "object" && req.seller !== null ? req.seller : null;

  return {
    id: String(req._id || req.id || `req-${Math.random().toString(36).slice(2, 8)}`),
    itemId: String(req.itemId || itemObj?._id || itemObj?.id || req.item || ""),
    itemTitle: req.itemTitle || itemObj?.title || itemObj?.name || "Item",
    itemPrice: Number(req.itemPrice ?? itemObj?.price ?? 0) || 0,
    // "available" | "reserved" | "sold" (see requestController.answerRequest / completeRequest)
    itemStatus: String(req.itemStatus || itemObj?.status || "available"),
    offerPrice: Number(req.offerPrice ?? 0) || 0,
    sellerId: String(req.sellerId || sellerObj?._id || sellerObj?.id || req.seller || ""),
    sellerName: req.sellerName || sellerObj?.name || "Seller",
    // Only ever populated by the backend once the request is accepted (see
    // requestController.publicRequest) — used for the WhatsApp handoff below.
    sellerPhone: req.sellerPhone || sellerObj?.phone || "",
    buyerId: String(req.buyerId || buyerObj?._id || buyerObj?.id || req.buyer || ""),
    buyerName: req.buyerName || buyerObj?.name || buyerObj?.email || "Buyer",
    message: req.message || "",
    status: String(req.status || "pending").toLowerCase(),
    // True once the buyer already left a review for this purchase (see
    // requestController.publicRequest / reviewedSet) — hides the review form.
    reviewed: Boolean(req.reviewed),
    createdAt: req.createdAt || "",
  };
}

// Normalizes a stored phone ("01012345678" local or "+201012345678" international)
// into the digits-only format wa.me expects, assuming Egyptian numbers (country code 20).
function toWhatsAppDigits(phone) {
  const trimmed = (phone || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("+")) return trimmed.slice(1).replace(/\D/g, "");
  const digits = trimmed.replace(/\D/g, "");
  return digits.startsWith("0") ? `20${digits.slice(1)}` : digits;
}

function buildWhatsAppLink(reqItem) {
  const digits = toWhatsAppDigits(reqItem.sellerPhone);
  if (!digits) return "";
  const text = encodeURIComponent(
    `Hi ${reqItem.sellerName}, I'm messaging about "${reqItem.itemTitle}" on UniTrade — my request was accepted.`
  );
  return `https://wa.me/${digits}?text=${text}`;
}

export default function Requests() {
  const [activeTab, setActiveTab] = useState("received");
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchRequests() {
      setLoading(true);
      setFeedback("");
      try {
        const [sentData, receivedData] = await Promise.all([
          api("/requests/sent"),
          api("/requests/received"),
        ]);
        if (!active) return;
        setSentRequests((sentData.requests || []).map(normalizeRequest));
        setReceivedRequests((receivedData.requests || []).map(normalizeRequest));
      } catch (err) {
        if (!active) return;
        setFeedback(err.message || "Could not load your requests");
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchRequests();
    return () => {
      active = false;
    };
  }, []);

  // decision: "accepted" | "rejected". Also used to CANCEL an already-accepted
  // request (status "accepted" -> "rejected") as long as the item is still just
  // "reserved" — the backend only allows that while Done hasn't been pressed yet.
  async function handleDecision(reqItem, decision) {
    setBusyId(reqItem.id);
    setFeedback("");

    try {
      const data = await api(`/requests/${reqItem.id}`, { method: "PUT", body: { status: decision } });
      const updated = data.request ? normalizeRequest(data.request) : null;

      setReceivedRequests((prev) =>
        prev.map((r) => {
          if (r.id === reqItem.id) return updated || { ...r, status: decision };
          // Accepting one request auto-rejects every other pending request on the same
          // item (the backend already does this; we mirror it here so the list matches
          // without a full refetch).
          if (decision === "accepted" && r.itemId && r.itemId === reqItem.itemId && r.status === "pending") {
            return { ...r, status: "rejected" };
          }
          return r;
        })
      );

      setFeedback(
        decision === "accepted"
          ? `Accepted request for "${reqItem.itemTitle}". Item is reserved — hit Done once the handoff is done.`
          : `Cancelled the request for "${reqItem.itemTitle}".`
      );
    } catch (err) {
      setFeedback(err.message || "Could not update the request");
    } finally {
      setBusyId(null);
    }
  }

  // The "Done" button: finalizes an accepted sale (item "reserved" -> "sold"),
  // which is what unlocks the review form on the buyer's "Sent" tab.
  async function handleComplete(reqItem) {
    setBusyId(reqItem.id);
    setFeedback("");

    try {
      const data = await api(`/requests/${reqItem.id}/complete`, { method: "PUT" });
      const updated = data.request ? normalizeRequest(data.request) : null;

      setReceivedRequests((prev) =>
        prev.map((r) => (r.id === reqItem.id ? updated || { ...r, itemStatus: "sold" } : r))
      );

      setFeedback(`Marked "${reqItem.itemTitle}" as done. The buyer can now leave a review.`);
    } catch (err) {
      setFeedback(err.message || "Could not mark this request as done");
    } finally {
      setBusyId(null);
    }
  }

  function handleReviewSubmitted(reqItem) {
    setSentRequests((prev) =>
      prev.map((r) => (r.id === reqItem.id ? { ...r, reviewed: true } : r))
    );
    setFeedback(`Thanks! Your review for "${reqItem.itemTitle}" was submitted.`);
  }

  const displayedList = activeTab === "sent" ? sentRequests : receivedRequests;

  return (
    <div className="container">
      <div className="requests-header">
        <div>
          <p className="figma-tag">BUY &amp; SELL ACTIVITY</p>
          <h1 className="requests-title">Purchase Requests</h1>
        </div>
      </div>

      <div className="requests-tabs" role="tablist" aria-label="Requests tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "received"}
          className={`requests-tab ${activeTab === "received" ? "active" : ""}`}
          onClick={() => setActiveTab("received")}
        >
          Received ({receivedRequests.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sent"}
          className={`requests-tab ${activeTab === "sent" ? "active" : ""}`}
          onClick={() => setActiveTab("sent")}
        >
          Sent ({sentRequests.length})
        </button>
      </div>

      {feedback && <div className="figma-toast">{feedback}</div>}

      {loading ? (
        <p className="figma-muted">Loading requests...</p>
      ) : displayedList.length === 0 ? (
        <div className="request-empty-card">
          <p className="figma-muted">
            {activeTab === "received"
              ? "No received purchase requests yet."
              : "You haven't sent any purchase requests yet."}
          </p>
          <Link to="/items" className="btn btn-primary">
            Browse items
          </Link>
        </div>
      ) : (
        <div className="requests-list">
          {displayedList.map((reqItem) => {
            const isPending = reqItem.status === "pending";
            const isAccepted = reqItem.status === "accepted";
            const isReserved = isAccepted && reqItem.itemStatus !== "sold";
            const isDone = isAccepted && reqItem.itemStatus === "sold";
            const statusClass = `req-status req-status-${reqItem.status}`;
            const whatsAppLink = isReserved ? buildWhatsAppLink(reqItem) : "";

            return (
              <div key={reqItem.id} className="request-card">
                <div className="request-card-top">
                  <div>
                    <h3 className="request-item-title">
                      {reqItem.itemId ? (
                        <Link to={`/items/${reqItem.itemId}`}>{reqItem.itemTitle}</Link>
                      ) : (
                        reqItem.itemTitle
                      )}
                    </h3>
                    <p className="request-meta">
                      {reqItem.itemPrice > 0 && <>Listed: <strong>{reqItem.itemPrice} EGP</strong> · </>}
                      Offer: <strong>{reqItem.offerPrice} EGP</strong>
                      {" · "}
                      {activeTab === "received" ? (
                        <>Buyer: <strong>{reqItem.buyerName}</strong></>
                      ) : (
                        <>Seller: <strong>{reqItem.sellerName}</strong></>
                      )}
                    </p>
                  </div>

                  <span className={statusClass}>
                    {isDone ? "DONE" : reqItem.status.toUpperCase()}
                  </span>
                </div>

                <p className="request-msg">
                  {reqItem.message ? `“${reqItem.message}”` : "No message attached."}
                </p>

                {activeTab === "received" && isPending && (
                  <div className="request-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busyId === reqItem.id}
                      onClick={() => handleDecision(reqItem, "accepted")}
                    >
                      {busyId === reqItem.id ? "Updating..." : "Accept"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busyId === reqItem.id}
                      onClick={() => handleDecision(reqItem, "rejected")}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {activeTab === "received" && isReserved && (
                  <div className="request-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busyId === reqItem.id}
                      onClick={() => handleComplete(reqItem)}
                    >
                      {busyId === reqItem.id ? "Updating..." : "Done"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busyId === reqItem.id}
                      onClick={() => handleDecision(reqItem, "rejected")}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {activeTab === "received" && isDone && (
                  <p className="figma-muted">Sale completed.</p>
                )}

                {/* Contact handoff: once the seller accepts, the buyer can reach them
                    on WhatsApp while the item is still reserved (not yet marked Done).
                    The number only ever reaches the client at this point
                    (see requestController.publicRequest on the backend). */}
                {activeTab === "sent" && isReserved && (
                  <div className="request-actions">
                    {whatsAppLink ? (
                      <a
                        href={whatsAppLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary"
                      >
                        Message {reqItem.sellerName} on WhatsApp
                      </a>
                    ) : (
                      <p className="figma-muted">
                        Accepted — but {reqItem.sellerName} has no phone number on file yet.
                      </p>
                    )}
                  </div>
                )}

                {/* Once the seller hits Done, the item is "sold" and the buyer can rate
                    the purchase (see reviewController.createItemReview). */}
                {activeTab === "sent" && isDone && !reqItem.reviewed && (
                  <ReviewForm
                    itemId={reqItem.itemId}
                    onSubmitted={() => handleReviewSubmitted(reqItem)}
                  />
                )}

                {activeTab === "sent" && isDone && reqItem.reviewed && (
                  <p className="figma-muted">You reviewed this purchase. Thank you!</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}