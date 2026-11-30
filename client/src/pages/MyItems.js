import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { resolveImageUrl } from "../components/ImageUpload";
import { api } from "../utils/api";

export default function MyItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);

  useEffect(() => {
    api("/items/mine")
      .then((data) => {
        const list = Array.isArray(data) ? data : data.items || [];
        setItems(list);
      })
      .catch((err) => setError(err.message || "Failed to load your items"))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkSold = async (item) => {
    const itemId = item._id || item.id;
    setError("");
    setBusyId(itemId);
    try {
      await api(`/items/${itemId}`, {
        method: "PUT",
        body: { status: "sold" },
      });
      setItems((prev) =>
        prev.map((it) => ((it._id || it.id) === itemId ? { ...it, status: "sold" } : it))
      );
    } catch (err) {
      setError(err.message || "Failed to mark item as sold");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmItem) return;
    const itemId = confirmItem._id || confirmItem.id;
    setError("");
    setBusyId(itemId);
    try {
      await api(`/items/${itemId}`, { method: "DELETE" });
      setItems((prev) => prev.filter((it) => (it._id || it.id) !== itemId));
      setConfirmItem(null);
    } catch (err) {
      setError(err.message || "Failed to delete item");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p className="subtitle">Loading your items...</p>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "24px" }}>
        <div>
          <h2 style={{ fontFamily: "Georgia, serif", margin: "0 0 4px", fontSize: "28px" }}>My items</h2>
          <p className="subtitle" style={{ margin: 0 }}>Manage your campus listings</p>
        </div>
        <Link to="/items/new" className="btn btn-primary">+ Add item</Link>
      </div>

      {error && <div className="alert">{error}</div>}

      {items.length === 0 ? (
        <div className="auth-card" style={{ textAlign: "center", maxWidth: "520px" }}>
          <h2>No items yet</h2>
          <p className="subtitle">You have not posted any listings yet. Start by adding your first item.</p>
          <Link to="/items/new" className="btn btn-primary">Add item</Link>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" }}>
          {items.map((item) => {
            const itemId = item._id || item.id;
            const isSold = item.status === "sold";
            const imgSrc = resolveImageUrl(item.imageUrl || item.image);

            return (
              <div
                key={itemId}
                style={{
                  background: "#fff",
                  border: "1px solid var(--line)",
                  borderRadius: "14px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={item.title}
                    style={{ width: "100%", height: "180px", objectFit: "cover", display: "block" }}
                  />
                )}
                <div style={{ padding: "18px", flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <Link to={`/items/${itemId}`} style={{ fontWeight: 700, fontSize: "17px", color: "var(--ink)" }}>
                      {item.title}
                    </Link>
                    <span
                      className="badge"
                      style={isSold ? { background: "#fee2e2", color: "var(--danger)" } : undefined}
                    >
                      {isSold ? "Sold" : "Available"}
                    </span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: "18px", color: "var(--accent-dark)" }}>
                    {item.price} EGP
                  </div>

                  <div style={{ fontSize: "13px", color: "var(--muted)" }}>
                    {item.category}{item.condition ? ` • ${item.condition}` : ""}
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "auto", paddingTop: "8px" }}>
                    <Link to={`/items/${itemId}/edit`} className="btn btn-outline" style={{ padding: "7px 14px", fontSize: "14px" }}>
                      Edit
                    </Link>

                    {!isSold && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: "7px 14px", fontSize: "14px" }}
                        disabled={busyId === itemId}
                        onClick={() => handleMarkSold(item)}
                      >
                        {busyId === itemId ? "Updating..." : "Mark sold"}
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn"
                      style={{
                        padding: "7px 14px",
                        fontSize: "14px",
                        background: "#fee2e2",
                        color: "var(--danger)",
                      }}
                      disabled={busyId === itemId}
                      onClick={() => setConfirmItem(item)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(17, 24, 39, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
          }}
        >
          <div className="auth-card" style={{ margin: 0, width: "100%", maxWidth: "420px" }}>
            <h2 style={{ fontSize: "22px" }}>Delete item?</h2>
            <p className="subtitle">
              Are you sure you want to delete <strong>{confirmItem.title}</strong>? This action cannot be undone.
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busyId !== null}
                onClick={() => setConfirmItem(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: "var(--danger)", color: "#fff" }}
                disabled={busyId !== null}
                onClick={handleConfirmDelete}
              >
                {busyId !== null ? "Deleting..." : "Confirm delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}