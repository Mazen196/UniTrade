import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { resolveImageUrl } from "../utils/image";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = user ? user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase() : "";

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        Uni<span>Trade</span>
      </Link>

      <div className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/items">Browse</NavLink>
        {user ? (
          <>
            <NavLink to="/my-items">My Items</NavLink>
            <NavLink to="/requests">Requests</NavLink>
            <NavLink to="/cart" className="cart-link">
              Cart
              <span className="cart-badge">{count}</span>
            </NavLink>
            <Link to="/profile" className="nav-avatar" title="My profile">
              {user.avatar ? <img src={resolveImageUrl(user.avatar)} alt="" /> : initials}
            </Link>
            <button className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/cart" className="cart-link">
              Cart
              <span className="cart-badge">{count}</span>
            </NavLink>
            <NavLink to="/login">Login</NavLink>
            <Link to="/register" className="btn btn-primary">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}