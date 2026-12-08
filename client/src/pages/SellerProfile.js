import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import ItemCard from "../components/ItemCard";
import SellerReviews from "../components/Reviews";
import { resolveImageUrl } from "../utils/image";

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function SellerProfile() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([api(`/users/${id}`), api(`/users/${id}/items`)])
      .then(([p, i]) => {
        if (!active) return;
        setProfile(p.user);
        setItems(i.items || []);
      })
      .catch((err) => active && setError(err.message || "Could not load profile"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  function handleStatsUpdate({ average, count }) {
    setProfile((prev) => (prev ? { ...prev, averageRating: average, reviewsCount: count } : prev));
    setItems((prev) =>
      prev.map((it) => ({ ...it, averageRating: average, reviewsCount: count }))
    );
  }

  if (loading) return <div className="page-section"><p className="state-message">Loading profile...</p></div>;

  if (error || !profile) {
    return (
      <div className="page-section">
        <div className="empty-box">
          <h2>User not found</h2>
          <p>{error || "This user does not exist."}</p>
          <Link to="/items" className="btn btn-primary">Back to items</Link>
        </div>
      </div>
    );
  }

  const isMe = String(me?.id || me?._id || "") === String(profile.id);
  const initials = profile.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="page-section">
      <div className="seller-header">
        <div className="seller-header-avatar">
          {profile.avatar ? <img src={resolveImageUrl(profile.avatar)} alt={profile.name} /> : initials}
        </div>
        <div className="seller-header-info">
          <h1>
            {profile.name}
            {profile.isTrustedSeller && (
              <span className="trusted-badge" title="Trusted seller: 3+ sales and a 4.5+ average rating">
                <span className="trusted-badge-icon" aria-hidden="true">✓</span> Trusted Seller
              </span>
            )}
          </h1>
          <p className="seller-meta">
            {profile.faculty || "University student"} · Member since {formatDate(profile.createdAt)}
          </p>
          <div className="seller-rating-row">
            <StarRating rating={profile.averageRating} count={profile.reviewsCount} />
            <span className="seller-avg">
              {profile.reviewsCount ? `${profile.averageRating} / 5` : "No ratings yet"}
            </span>
          </div>
          {profile.bio && <p className="seller-bio">{profile.bio}</p>}
          {isMe && <Link to="/profile" className="btn btn-outline btn-sm">Edit my profile</Link>}
        </div>
      </div>

      <SellerReviews sellerId={id} onStats={handleStatsUpdate} />

      <h2 className="seller-items-title">Available items ({items.length})</h2>
      {items.length === 0 ? (
        <p className="state-message">No items for sale right now.</p>
      ) : (
        <div className="items-grid">
          {items.map((item) => (
            <ItemCard
              key={item._id}
              item={item}
              onDelete={(deletedId) => setItems((prev) => prev.filter((x) => x._id !== deletedId))}
            />
          ))}
        </div>
      )}
    </div>
  );
}