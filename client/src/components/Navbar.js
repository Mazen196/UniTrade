import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        Uni<span>Trade</span>
      </Link>
      <div className="nav-links">
        <NavLink to="/">Home</NavLink>
        {user ? (
          <>
            <NavLink to="/sell">Sell</NavLink>
            <NavLink to="/my-items">My Items</NavLink>
            <NavLink to="/profile">Profile</NavLink>
            <NavLink to="/cart" className="cart-link">
              Cart
              <span className="cart-badge">{count}</span>
            </NavLink>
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