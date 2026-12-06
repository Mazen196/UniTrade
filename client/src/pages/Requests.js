import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";

const MOCK_REQUESTS_KEY = "unitrade_mock_requests";
const MOCK_SOLD_ITEMS_KEY = "unitrade_mock_sold_items";

function loadMockRequests() {
  try {
    const raw = localStorage.getItem(MOCK_REQUESTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMockRequests(list) {
  try {
    localStorage.setItem(MOCK_REQUESTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

function markItemSoldLocally(itemId) {
  if (!itemId) return;
  try {
    const raw = localStorage.getItem(MOCK_SOLD_ITEMS_KEY);
    const ids = raw ? JSON.parse(raw) : [];
    const strId = String(itemId);
    if (!ids.includes(strId)) {
      ids.push(strId);
      localStorage.setItem(MOCK_SOLD_ITEMS_KEY, JSON.stringify(ids));
    }
  } catch {
    // Ignore storage errors
  }
}

function normalizeRequest(req) {
  const itemObj = typeof req.item === "object" && req.item !== null ? req.item : null;
  const buyerObj = typeof req.buyer === "object" && req.buyer !== null ? req.buyer : null;
  const sellerObj = typeof req.seller === "object" && req.seller !== null ? req.seller : null;

  return {
    id: String(req._id || req.id || `req-${Math.random().toString(36).slice(2, 8)}`),
    itemId: String(req.itemId || itemObj?._id || itemObj?.id || req.item || ""),
    itemTitle: req.itemTitle || itemObj?.title || itemObj?.name || "Item",
    itemPrice: Number(req.itemPrice ?? itemObj?.price ?? 0) || 0,
    sellerId: String(req.sellerId || sellerObj?._id || sellerObj?.id || req.seller || ""),
    sellerName: req.sellerName || sellerObj?.name || "Seller",
    buyerId: String(req.buyerId || buyerObj?._id || buyerObj?.id || req.buyer || ""),
    buyerName: req.buyerName || buyerObj?.name || buyerObj?.email || "Buyer",
    message: req.message || "",
    status: String(req.status || "pending").toLowerCase(),
    createdAt: req.createdAt || "",
    isMock: Boolean(req.isMock),
  };
}

export default function Requests() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("received");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState(null);

  const currentUserId = String(user?._id || user?.id || "");

  useEffect(() => {
    let active = true;

    async function fetchRequests() {
      setLoading(true);
      setFeedback("");
      const mockList = loadMockRequests().map(normalizeRequest);

      try {
        const data = await api("/requests");
        if (!active) return;

        const apiList = Array.isArray(data)
          ? data
          : Array.isArray(data?.requests)
          ? data.requests
          : [];

        const normalizedApi = apiList.map(normalizeRequest);
        const existingIds = new Set(normalizedApi.map((r) => r.id));
        const merged = [
          ...normalizedApi,
          ...mockList.filter((m) => !existingIds.has(m.id)),
        ];

        setRequests(merged);
      } catch {
        if (!active) return;
        // لو الـ API بتاع /requests لسه مش جاهز، نعرض الطلبات التجريبية عشان نختبر الشاشة
        setRequests(mockList);
        if (mockList.length > 0) {
          setFeedback("Showing local/mock requests until the backend /requests endpoint is ready.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchRequests();
    return () => {
      active = false;
    };
  }, []);

  const sentRequests = useMemo(() => {
    if (!currentUserId) return requests;
    return requests.filter((r) => r.buyerId === currentUserId);
  }, [requests, currentUserId]);

  const receivedRequests = useMemo(() => {
    if (!currentUserId) return requests;
    return requests.filter((r) => r.sellerId === currentUserId);
  }, [requests, currentUserId]);

  async function updateItemToSold(itemId) {
    if (!itemId) return;
    markItemSoldLocally(itemId);
    try {
      await api(`/items/${itemId}`, {
        method: "PATCH",
        body: { status: "sold" },
      });
    } catch {
      try {
        await api(`/items/${itemId}`, {
          method: "PUT",
          body: { status: "sold" },
        });
      } catch {
        // لو الـ endpoint لسه مش جاهز في الباك-إند نكتفي بالتحديث التجريبي
      }
    }
  }

  async function handleDecision(reqItem, decision) {
    // decision: "accepted" | "rejected"
    setBusyId(reqItem.id);
    setFeedback("");

    const endpointAction = decision === "accepted" ? "accept" : "reject";

    try {
      await api(`/requests/${reqItem.id}/${endpointAction}`, {
        method: "PATCH",
      });
    } catch {
      try {
        await api(`/requests/${reqItem.id}`, {
          method: "PATCH",
          body: { status: decision },
        });
      } catch {
        // Fallback محلي لو الـ API لسه مش جاهز
      }
    }

    if (decision === "accepted") {
      await updateItemToSold(reqItem.itemId);
    }

    setRequests((prev) => {
      const updated = prev.map((r) => {
        if (r.id === reqItem.id) {
          return { ...r, status: decision };
        }
        // لو اتقبل طلب على نفس الإعلان، نخلي باقي الطلبات المعلقة عليه مرفوضة تلقائياً
        if (decision === "accepted" && r.itemId && r.itemId === reqItem.itemId && r.status === "pending") {
          return { ...r, status: "rejected" };
        }
        return r;
      });

      const mocksOnly = updated.filter((r) => r.isMock || String(r.id).startsWith("mock-"));
      saveMockRequests(mocksOnly);
      return updated;
    });

    setFeedback(
      decision === "accepted"
        ? `Accepted request for "${reqItem.itemTitle}". Item is now marked as Sold.`
        : `Rejected request for "${reqItem.itemTitle}".`
    );
    setBusyId(null);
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
                      {reqItem.itemPrice > 0 && <strong>{reqItem.itemPrice} EGP · </strong>}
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