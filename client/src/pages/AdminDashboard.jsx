import { useCallback, useEffect, useState } from "react";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";

const TABS = [
  { key: "reports", label: "Reports" },
  { key: "items", label: "Items" },
  { key: "users", label: "Users" },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const isAdmin = Boolean(user && user.role === "admin");

  const [tab, setTab] = useState("reports");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");

  const [reports, setReports] = useState([]);
  const [items, setItems] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [users, setUsers] = useState([]);

  const loadReports = useCallback(async () => {
    const data = await api("/admin/reports");
    setReports(data.reports || []);
  }, []);

  const loadItems = useCallback(async (term) => {
    const q = term && term.trim() ? `?search=${encodeURIComponent(term.trim())}&limit=30` : "?limit=30";
    const data = await api(`/items${q}`);
    setItems(data.items || []);
    const b = await api("/items/blocked");
    setBlocked(b.items || []);
  }, []);

  const loadUsers = useCallback(async () => {
    const data = await api("/admin/users");
    setUsers(data.users || []);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "reports") await loadReports();
      else if (tab === "items") await loadItems(search);
      else await loadUsers();
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [tab, search, loadReports, loadItems, loadUsers]);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    refresh();
  }, [tab, isAdmin, refresh]);

  const act = async (id, fn, okMessage) => {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await fn();
      setNotice(okMessage);
      await refresh();
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally {
      setBusyId("");
    }
  };

  if (!isAdmin) {
    return (
      <div className="container">
        <p className="figma-tag">ADMIN</p>
        <h1 className="requests-title">Admin dashboard</h1>
        <p className="figma-muted">
          This page is for admins only. Login with an admin account to continue.
        </p>
      </div>
    );
  }

  return (
    <div className="container">
      <p className="figma-tag">ADMIN PANEL</p>
      <h1 className="requests-title">Admin dashboard</h1>

      <div className="requests-tabs" role="tablist" aria-label="Admin tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`requests-tab ${tab === t.key ? "active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && <div className="figma-toast">{notice}</div>}
      {error && <div className="figma-toast">{error}</div>}

      {tab === "items" && (
        <div className="request-actions" style={{ marginBottom: "1rem" }}>
          <input
            className="input"
            type="text"
            placeholder="Search items by title or description"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="button" className="btn btn-primary" onClick={() => refresh()}>
            Search
          </button>
        </div>
      )}

      {loading ? (
        <p className="figma-muted">Loading...</p>
      ) : (
        <>
          {tab === "reports" && (
            <div className="requests-list">
              {reports.length === 0 && <p className="figma-muted">No reports yet.</p>}
              {reports.map((r) => (
                <div key={r._id} className="request-card">
                  <div className="request-card-top">
                    <div>
                      <h3 className="request-item-title">
                        {r.item ? r.item.title : "Deleted item"}
                      </h3>
                      <p className="request-meta">
                        Reported by <strong>{r.reporter ? r.reporter.name : "Unknown"}</strong>
                        {r.reporter && r.reporter.email ? ` (${r.reporter.email})` : ""}
                      </p>
                    </div>
                    <span className={`req-status req-status-${r.status}`}>
                      {String(r.status).toUpperCase()}
                    </span>
                  </div>

                  <p className="request-msg">{r.reason}</p>

                  <div className="request-actions">
                    {r.status === "pending" && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={busyId === r._id}
                          onClick={() =>
                            act(r._id, () => api(`/admin/reports/${r._id}`, { method: "PUT", body: { status: "resolved" } }), "Report resolved")
                          }
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          disabled={busyId === r._id}
                          onClick={() =>
                            act(r._id, () => api(`/admin/reports/${r._id}`, { method: "PUT", body: { status: "dismissed" } }), "Report dismissed")
                          }
                        >
                          Dismiss
                        </button>
                      </>
                    )}

                    {r.item && (
                      <>
                        <button
                          type="button"
                          className="btn btn-outline"
                          disabled={busyId === r._id}
                          onClick={() =>
                            act(r._id, () => api(`/items/${r.item._id}/block`, { method: "PUT" }), r.item.isBlocked ? "Item unblocked" : "Item blocked")
                          }
                        >
                          {r.item.isBlocked ? "Unblock item" : "Block item"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          disabled={busyId === r._id}
                          onClick={() => {
                            if (!window.confirm("Delete this item permanently?")) return;
                            act(r._id, () => api(`/items/${r.item._id}`, { method: "DELETE" }), "Item deleted");
                          }}
                        >
                          Delete item
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "items" && (
            <>
              <h2 className="requests-title" style={{ fontSize: "1.1rem" }}>Blocked items ({blocked.length})</h2>
              <div className="requests-list" style={{ marginBottom: "1.5rem" }}>
                {blocked.length === 0 && <p className="figma-muted">Nothing is blocked right now.</p>}
                {blocked.map((it) => (
                  <div key={it._id} className="request-card">
                    <div className="request-card-top">
                      <div>
                        <h3 className="request-item-title">{it.title}</h3>
                        <p className="request-meta"><strong>{it.price} EGP</strong></p>
                      </div>
                      <span className="req-status req-status-rejected">BLOCKED</span>
                    </div>
                    <div className="request-actions">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busyId === it._id}
                        onClick={() => act(it._id, () => api(`/items/${it._id}/block`, { method: "PUT" }), "Item unblocked")}
                      >
                        Unblock
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busyId === it._id}
                        onClick={() => {
                          if (!window.confirm("Delete this item permanently?")) return;
                          act(it._id, () => api(`/items/${it._id}`, { method: "DELETE" }), "Item deleted");
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <h2 className="requests-title" style={{ fontSize: "1.1rem" }}>Items ({items.length})</h2>
              <div className="requests-list">
                {items.map((it) => (
                  <div key={it._id} className="request-card">
                    <div className="request-card-top">
                      <div>
                        <h3 className="request-item-title">{it.title}</h3>
                        <p className="request-meta">
                          <strong>{it.price} EGP</strong>
                          {it.seller ? ` · ${it.seller.name}` : ""}
                          {it.status ? ` · ${it.status}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="request-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busyId === it._id}
                        onClick={() => act(it._id, () => api(`/items/${it._id}/block`, { method: "PUT" }), "Item blocked")}
                      >
                        Block
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busyId === it._id}
                        onClick={() => {
                          if (!window.confirm("Delete this item permanently?")) return;
                          act(it._id, () => api(`/items/${it._id}`, { method: "DELETE" }), "Item deleted");
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "users" && (
            <div className="requests-list">
              {users.map((u) => (
                <div key={u._id} className="request-card">
                  <div className="request-card-top">
                    <div>
                      <h3 className="request-item-title">{u.name}</h3>
                      <p className="request-meta">
                        {u.email}
                        {u.faculty ? ` · ${u.faculty}` : ""}
                        {u.role ? ` · ${u.role}` : ""}
                      </p>
                    </div>
                    <span className={`req-status req-status-${u.isBanned ? "rejected" : "accepted"}`}>
                      {u.isBanned ? "BANNED" : "ACTIVE"}
                    </span>
                  </div>
                  <div className="request-actions">
                    <button
                      type="button"
                      className={u.isBanned ? "btn btn-primary" : "btn btn-outline"}
                      disabled={busyId === u._id || u.role === "admin"}
                      onClick={() =>
                        act(u._id, () => api(`/admin/users/${u._id}/ban`, { method: "PUT" }), u.isBanned ? "User unbanned" : "User banned")
                      }
                    >
                      {u.isBanned ? "Unban" : "Ban"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
