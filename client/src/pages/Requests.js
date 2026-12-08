import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";

function normalizeRequest(req) {
  const itemObj = typeof req.item === "object" && req.item !== null ? req.item : null;
  const buyerObj = typeof req.buyer === "object" && req.buyer !== null ? req.buyer : null;
  const sellerObj = typeof req.seller === "object" && req.seller !== null ? req.seller : null;

  return {
    id: String(req._id || req.id || `req-${Math.random().toString(36).slice(2, 8)}`),
    itemId: String(req.itemId || itemObj?._id || itemObj?.id || req.item || ""),
    itemTitle: req.itemTitle || itemObj?.title || itemObj?.name || "Item",
    itemPrice: Number(req.itemPrice ?? itemObj?.price ?? 0) || 0,
    offerPrice: Number(req.offerPrice ?? 0) || 0,
    sellerId: String(req.sellerId || sellerObj?._id || sellerObj?.id || req.seller || ""),
    sellerName: req.sellerName || sellerObj?.name || "Seller",
    buyerId: String(req.buyerId || buyerObj?._id || buyerObj?.id || req.buyer || ""),
    buyerName: req.buyerName || buyerObj?.name || buyerObj?.email || "Buyer",
    message: req.message || "",
    status: String(req.status || "pending").toLowerCase(),
    createdAt: req.createdAt || "",
  };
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

  async function handleDecision(reqItem, decision) {
    // decision: "accepted" | "rejected"
    setBusyId(reqItem.id);
    setFeedback("");

    try {
      await api(`/requests/${reqItem.id}`, { method: "PUT", body: { status: decision } });

      setReceivedRequests((prev) =>
        prev.map((r) => {
          if (r.id === reqItem.id) return { ...r, status: decision };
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
          ? `Accepted request for "${reqItem.itemTitle}". Item is now marked as Sold.`
          : `Rejected request for "${reqItem.itemTitle}".`
      );
    } catch (err) {
      setFeedback(err.message || "Could not update the request");
    } finally {
      setBusyId(null);
    }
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
            const statusClass = `req-status req-status-${reqItem.status}`;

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

                  <span className={statusClass}>{reqItem.status.toUpperCase()}</span>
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
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
