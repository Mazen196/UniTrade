import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SkeletonGrid from "../components/SkeletonCard";
import { api } from "../utils/api";
import { itemImage, imgFallback } from "../utils/image";

export default function MyItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);

  useEffect(() => {
    api("/items/mine")
      .then((data) => setItems(Array.isArray(data) ? data : data.items || []))
      .catch((err) => setError(err.message || "Failed to load your items"))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkSold = async (item) => {
    const itemId = item._id || item.id;
    setError("");
    setBusyId(itemId);
    try {
      await api(`/items/${itemId}`, { method: "PUT", body: { status: "sold" } });
      setItems((prev) => prev.map((it) => ((it._id || it.id) === itemId ? { ...it, status: "sold" } : it)));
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

  if (loading) {
    return (
      <div className="page-section">
        <SkeletonGrid count={4} />
      </div>
    );
  }

  const available = items.filter((i) => i.status !== "sold").length;

  return (
    <div className="page-section">
      <div className="my-header">
        <div>
          <h1>My items</h1>
          <p className="my-sub">
            {items.length} listing{items.length === 1 ? "" : "s"} · {available} available · {items.length - available} sold
          </p>
        </div>
        <Link to="/items/new" className="btn btn-primary">+ Add item</Link>
      </div>

      {error && <div className="alert">{error}</div>}

      {items.length === 0 ? (
        <div className="empty-box">
          <h2>No items yet</h2>
          <p>You have not posted any listings yet. Start by adding your first item.</p>
          <Link to="/items/new" className="btn btn-primary">Add item</Link>
        </div>
      ) : (
        <div className="my-grid">
          {items.map((item) => {
            const itemId = item._id || item.id;
            const isSold = item.status === "sold";
            return (
              <div key={itemId} className={`my-card ${isSold ? "is-sold" : ""}`}>
                <Link to={`/items/${itemId}`} className="my-card-img">
                  <img src={itemImage(item)} alt={item.title} onError={imgFallback} />
                  <span className={`status-pill ${isSold ? "sold" : "available"}`}>
                    {isSold ? "Sold" : "Available"}
                  </span>
                </Link>

                <div className="my-card-body">
                  <Link to={`/items/${itemId}`} className="my-card-title">{item.title}</Link>
                  <div className="my-card-price">{item.price} EGP</div>
                  <div className="my-card-meta">
                    {item.category}{item.condition ? ` · ${item.condition}` : ""}
                  </div>

                  <div className="my-card-actions">
                    <Link to={`/items/${itemId}/edit`} className="btn btn-outline btn-sm">Edit</Link>
                    {!isSold && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === itemId}
                        onClick={() => handleMarkSold(item)}
                      >
                        {busyId === itemId ? "..." : "Mark sold"}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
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
        <div className="modal-backdrop">
          <div className="modal-box">
            <h2>Delete item?</h2>
            <p>
              Are you sure you want to delete <strong>{confirmItem.title}</strong>? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" disabled={busyId !== null} onClick={() => setConfirmItem(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" disabled={busyId !== null} onClick={handleConfirmDelete}>
                {busyId !== null ? "Deleting..." : "Confirm delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}