import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../utils/api";
import { resolveImageUrl, PLACEHOLDER, imgFallback } from "../utils/image";

export default function Cart() {
  const { cartItems, total, count, loading, error, removeFromCart, clearCart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [busyId, setBusyId] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [actionError, setActionError] = useState("");

  // حالة زرار "Request to buy" / "Cancel request" لكل عنصر، جاية من السيرفر مش من
  // state محلي بس — عشان تفضل صح لو عملت refresh أو قفلت الصفحة ورجعت.
  // itemId -> { id, offerPrice } لو فيه طلب pending، أو مش موجود خالص لو لأ.
  const [pendingByItem, setPendingByItem] = useState({});
  const [loadingPending, setLoadingPending] = useState(false);
  const [requestingId, setRequestingId] = useState(null);
  const [requestErrors, setRequestErrors] = useState({});

  // Always show a fresh cart when the page opens (no manual refresh needed)
  useEffect(() => {
    refreshCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One call for every item currently in the cart, instead of one call per item.
  // Keyed off the sorted list of item ids (not the cartItems array itself) so it
  // only re-fires when the actual set of items changes, not on every re-render.
  const itemIdsKey = cartItems.map((it) => it.id).sort().join(",");

  useEffect(() => {
    if (!itemIdsKey) {
      setPendingByItem({});
      return;
    }
    let active = true;
    setLoadingPending(true);
    api(`/requests/mine?itemIds=${encodeURIComponent(itemIdsKey)}`)
      .then((data) => {
        if (active) setPendingByItem(data.requests || {});
      })
      .catch(() => {
        if (active) setPendingByItem({});
      })
      .finally(() => {
        if (active) setLoadingPending(false);
      });
    return () => {
      active = false;
    };
  }, [itemIdsKey]);

  const goToItem = (id) => navigate(`/items/${id}`);

  const handleRemove = async (id) => {
    setActionError("");
    setBusyId(id);
    const res = await removeFromCart(id);
    if (!res?.ok && res?.error) setActionError(res.error);
    setBusyId(null);
  };

  const handleClear = async () => {
    setActionError("");
    setClearing(true);
    const res = await clearCart();
    if (!res?.ok && res?.error) setActionError(res.error);
    setClearing(false);
  };

  // POST /api/requests (نفس الـ endpoint اللي بتستخدمه ItemDetails.js)
  // Quick "Request to buy" from the cart has no field to customize the offer,
  // so it offers the full listed price by default.
  const handleRequest = async (item) => {
    setRequestErrors((prev) => ({ ...prev, [item.id]: "" }));
    setRequestingId(item.id);
    try {
      const data = await api("/requests", { method: "POST", body: { itemId: item.id, message: "", offerPrice: item.price } });
      setPendingByItem((prev) => ({
        ...prev,
        [item.id]: data.request
          ? { id: data.request.id, offerPrice: data.request.offerPrice }
          : { id: null, offerPrice: item.price },
      }));
    } catch (err) {
      setRequestErrors((prev) => ({ ...prev, [item.id]: err.message || "Could not send request" }));
    } finally {
      setRequestingId(null);
    }
  };

  // DELETE /api/requests/:id — cancels the pending request behind this item.
  const handleCancelRequest = async (item) => {
    const pending = pendingByItem[item.id];
    if (!pending?.id) return;
    setRequestErrors((prev) => ({ ...prev, [item.id]: "" }));
    setRequestingId(item.id);
    try {
      await api(`/requests/${pending.id}`, { method: "DELETE" });
      setPendingByItem((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    } catch (err) {
      setRequestErrors((prev) => ({ ...prev, [item.id]: err.message || "Could not cancel request" }));
    } finally {
      setRequestingId(null);
    }
  };

  if (loading) {
    return (
      <section style={{ padding: "48px 0", textAlign: "center" }}>
        <p>Loading your cart...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section style={{ padding: "48px 0", textAlign: "center" }}>
        <p style={{ color: "#dc2626", marginBottom: "12px" }}>{error}</p>
        <Link
          to="/"
          style={{
            background: "#0f172a",
            color: "#fff",
            padding: "10px 18px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: 600,
            display: "inline-block",
          }}
        >
          Back to Home
        </Link>
      </section>
    );
  }

  if (!cartItems.length) {
    return (
      <section style={{ padding: "56px 0", textAlign: "center" }}>
        <h2 style={{ marginBottom: "8px" }}>Your cart is empty</h2>
        <p style={{ color: "#64748b", marginBottom: "20px" }}>
          Browse items from students on campus and add what you need.
        </p>
        <Link
          to="/"
          style={{
            background: "#f97316",
            color: "#fff",
            padding: "10px 20px",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Explore Items
        </Link>
      </section>
    );
  }

  return (
    <section style={{ padding: "36px 0" }}>
      <h1 style={{ marginBottom: "24px" }}>Shopping Cart</h1>

      {actionError && (
        <p style={{ color: "#dc2626", marginBottom: "16px" }}>{actionError}</p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "24px",
          alignItems: "start",
        }}
      >
        {/* قائمة العناصر */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px", gridColumn: "span 2" }}>
          {cartItems.map((item) => {
            const isSold = Boolean(item.raw?.status) && item.raw.status !== "available";
            const isRequesting = requestingId === item.id;
            const pending = pendingByItem[item.id];
            const requestError = requestErrors[item.id];

            return (
              <div
                key={item.id}
                role="link"
                tabIndex={0}
                onClick={() => goToItem(item.id)}
                onKeyDown={(e) => e.key === "Enter" && goToItem(item.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                  padding: "14px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <img
                    src={resolveImageUrl(item.image) || PLACEHOLDER}
                    onError={imgFallback}
                    alt={item.title}
                    style={{
                      width: "76px",
                      height: "76px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      background: "#f1f5f9",
                    }}
                  />
                  <div>
                    <h3 style={{ margin: "0 0 6px", fontSize: "1.05rem" }}>{item.title}</h3>
                    <p style={{ margin: 0, color: "#0f172a", fontWeight: 600 }}>
                      {item.price.toFixed(2)} EGP
                      {item.quantity > 1 && (
                        <span style={{ color: "#64748b", fontWeight: 400, marginLeft: "8px" }}>
                          × {item.quantity}
                        </span>
                      )}
                    </p>
                    {isSold && (
                      <p style={{ margin: "4px 0 0", color: "#b91c1c", fontSize: "0.8rem", fontWeight: 600 }}>
                        No longer available
                      </p>
                    )}
                    {pending && (
                      <p style={{ margin: "4px 0 0", color: "#166534", fontSize: "0.8rem" }}>
                        Offer sent: {pending.offerPrice} EGP — awaiting seller
                      </p>
                    )}
                    {requestError && (
                      <p style={{ margin: "4px 0 0", color: "#b91c1c", fontSize: "0.8rem" }}>
                        {requestError}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px", alignItems: "stretch" }}>
                  <button
                    type="button"
                    disabled={isSold || isRequesting || loadingPending}
                    onClick={(e) => {
                      e.stopPropagation();
                      pending ? handleCancelRequest(item) : handleRequest(item);
                    }}
                    style={{
                      background: pending ? "#dcfce7" : "#f97316",
                      color: pending ? "#166534" : "#fff",
                      border: "none",
                      borderRadius: "8px",
                      padding: "8px 14px",
                      cursor: isSold || isRequesting || loadingPending ? "default" : "pointer",
                      fontWeight: 600,
                      opacity: isSold ? 0.6 : 1,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {isRequesting
                      ? pending
                        ? "Cancelling..."
                        : "Sending..."
                      : pending
                      ? "Cancel request"
                      : "Request to buy"}
                  </button>

                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemove(item.id);
                    }}
                    style={{
                      background: "#fee2e2",
                      color: "#b91c1c",
                      border: "none",
                      borderRadius: "8px",
                      padding: "8px 14px",
                      cursor: "pointer",
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {busyId === item.id ? "Removing..." : "Remove"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* كارت الملخص */}
        <aside
          style={{
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            background: "#fff",
          }}
        >
          <h2 style={{ marginTop: 0, marginBottom: "16px", fontSize: "1.2rem" }}>Order Summary</h2>

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ color: "#64748b" }}>Total Items</span>
            <strong>{count}</strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: "12px",
              marginBottom: "20px",
              borderTop: "1px solid #e2e8f0",
              fontSize: "1.1rem",
            }}
          >
            <strong>Total</strong>
            <strong>{total.toFixed(2)} EGP</strong>
          </div>

          <button
            type="button"
            disabled={clearing}
            onClick={handleClear}
            style={{
              width: "100%",
              background: "#0f172a",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              padding: "10px 16px",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            {clearing ? "Clearing..." : "Clear cart"}
          </button>
        </aside>
      </div>
    </section>
  );
}
