import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useTheme } from "../context/ThemeContext";
import { resolveImageUrl } from "../utils/image";
import { api } from "../utils/api";

const SEARCH_CATEGORIES = ["Books", "Electronics", "Furniture", "Clothing", "Stationery", "Other"];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const previousCount = useRef(count);
  const [pendingReports, setPendingReports] = useState(0);
  const [pendingRequests, setPendingRequests] = useState(0);
  const isAdmin = Boolean(user && user.role === "admin");

  useEffect(() => {
    if (!isAdmin) {
      setPendingReports(0);
      return;
    }
    let active = true;
    api("/admin/reports?status=pending")
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data.reports) ? data.reports : [];
        setPendingReports(typeof data.count === "number" ? data.count : list.length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin]);

  // Small counter on "Requests", same idea as the Cart badge: how many
  // purchase requests are waiting for this seller to accept/reject.
  useEffect(() => {
    if (!user || isAdmin) {
      setPendingRequests(0);
      return;
    }
    let active = true;
    api("/requests/received?status=pending")
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data.requests) ? data.requests : [];
        setPendingRequests(typeof data.count === "number" ? data.count : list.length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, isAdmin]);
  const searchWrapRef = useRef(null);

  useEffect(() => {
    if (count > previousCount.current) {
      setCartPulse(true);
      const timer = window.setTimeout(() => setCartPulse(false), 650);
      previousCount.current = count;
      return () => window.clearTimeout(timer);
    }
    previousCount.current = count;
  }, [count]);

  useEffect(() => {
    const closeOnOutside = (event) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOnOutside);
    return () => document.removeEventListener("mousedown", closeOnOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  
const goToSearch = (query = searchQuery) => {
  const trimmed = query.trim();
  setSuggestionsOpen(false);
  setMenuOpen(false);

  navigate(
    trimmed
      ? `/search?q=${encodeURIComponent(trimmed)}`
      : "/search"
  );
};


  const handleSearch = (e) => {
    e.preventDefault();
    goToSearch();
  };

  const initials = user
    ? user.name.split(" ").filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase()
    : "";
  const matchingCategories = SEARCH_CATEGORIES.filter((category) =>
    category.toLowerCase().includes(searchQuery.trim().toLowerCase())
  ).slice(0, 4);

  const themeButton = (
    <button type="button" className="theme-toggle-btn" onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light Mode" : "Dark Mode"}>
      <span className="theme-toggle-icon" aria-hidden="true">{isDark ? "☀️" : "🌙"}</span>
      <span className="theme-toggle-label">{isDark ? "Light" : "Dark"}</span>
    </button>
  );

  return (
    <nav className={`navbar ${menuOpen ? "menu-open" : ""}`}>
      <Link to="/" className="brand" aria-label="UniTrade Home" onClick={() => setMenuOpen(false)}>
        <span className="brand-mark" aria-hidden="true">U</span>
        <span className="brand-word">Uni<span>Trade</span></span>
      </Link>

      <button type="button" className="nav-menu-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
        <span /><span /><span />
      </button>

      <div className="nav-search-wrap" ref={searchWrapRef}>
        <form className="nav-search" onSubmit={handleSearch} role="search">
          <input type="text" placeholder="Search items..." value={searchQuery}
            onFocus={() => setSuggestionsOpen(true)}
            onChange={(e) => { setSearchQuery(e.target.value); setSuggestionsOpen(true); }}
            onKeyDown={(e) => { if (e.key === "Escape") setSuggestionsOpen(false); }}
            aria-label="Search items" aria-controls="nav-search-suggestions" aria-autocomplete="list" />
          <button type="submit">Search</button>
        </form>
        {suggestionsOpen && (searchQuery.trim() || matchingCategories.length > 0) && (
          <div className="nav-search-suggestions" id="nav-search-suggestions">
            {searchQuery.trim() && (
              <button type="button" className="search-suggestion-main" onClick={() => goToSearch()}>
                <span aria-hidden="true">⌕</span><span>Search for <strong>“{searchQuery.trim()}”</strong></span>
              </button>
            )}
            {matchingCategories.map((category) => (
              <button type="button" key={category} onClick={() => { setSuggestionsOpen(false); setMenuOpen(false); navigate(`/search?category=${encodeURIComponent(category)}`); }}>
                <span aria-hidden="true">▦</span><span>{category}</span><small>Category</small>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`nav-links ${menuOpen ? "is-open" : ""}`}>
        <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
        <NavLink to="/items" onClick={() => setMenuOpen(false)}>Browse</NavLink>
        {user ? (
          <>
            {isAdmin ? (
              <NavLink to="/admin" className="cart-link" onClick={() => setMenuOpen(false)}>
                Notifications <span className="cart-badge">{pendingReports}</span>
              </NavLink>
            ) : (
              <>
                <NavLink to="/my-items" onClick={() => setMenuOpen(false)}>My Items</NavLink>
                <NavLink to="/requests" className="cart-link" onClick={() => setMenuOpen(false)}>
                  Requests <span className="cart-badge">{pendingRequests}</span>
                </NavLink>
                <NavLink to="/cart" className="cart-link" onClick={() => setMenuOpen(false)}>Cart <span className={`cart-badge ${cartPulse ? "cart-badge-pulse" : ""}`}>{count}</span></NavLink>
              </>
            )}
            {themeButton}
            <Link to="/profile" className="nav-avatar" title="My profile" onClick={() => setMenuOpen(false)}>
              {user.avatar ? <img src={resolveImageUrl(user.avatar)} alt={user.name || "Profile"} /> : initials}
            </Link>
            <button type="button" className="btn btn-outline nav-logout-btn" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/cart" className="cart-link" onClick={() => setMenuOpen(false)}>Cart <span className={`cart-badge ${cartPulse ? "cart-badge-pulse" : ""}`}>{count}</span></NavLink>
            {themeButton}
            <NavLink to="/login" onClick={() => setMenuOpen(false)}>Login</NavLink>
            <Link to="/register" className="btn btn-primary" onClick={() => setMenuOpen(false)}>Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
}