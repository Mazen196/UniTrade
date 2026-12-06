import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";
import ItemCard from "../components/ItemCard";
import { resolveImageUrl } from "../utils/image";

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function SellerProfile() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [allReviews, setAllReviews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setAllReviews(null);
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

  async function showAll() {
    try {
      const data = await api(`/users/${id}/reviews`);
      setAllReviews(data.reviews || []);
    } catch (err) {
      setError(err.message || "Could not load reviews");
    }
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
  const reviews = allReviews || profile.latestReviews || [];

  return (
    <div className="page-section">
      <div className="seller-header">
        <div className="seller-header-avatar">
          {profile.avatar ? <img src={resolveImageUrl(profile.avatar)} alt={profile.name} /> : initials}
        </div>
        <div className="seller-header-info">
          <h1>{profile.name}</h1>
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

      <section className="reviews-section">
        <h2>Reviews</h2>
        {reviews.length === 0 ? (
          <p className="state-message">No reviews yet. Reviews appear after a purchase is completed.</p>
        ) : (
          <div className="reviews-list">
            {reviews.map((r) => (
              <article className="review-card" key={r.id}>
                <div className="review-header">
                  <strong>
                    {r.author?.id ? <Link to={`/users/${r.author.id}`}>{r.author.name}</Link> : r.author?.name}
                  </strong>
                  <StarRating rating={r.rating} size="small" />
                </div>
                {r.comment && <p>{r.comment}</p>}
                <p className="review-meta">
                  {r.item?.title ? `Bought: ${r.item.title} · ` : ""}
                  {formatDate(r.createdAt)}
                </p>
              </article>
            ))}
          </div>
        )}
        {!allReviews && profile.reviewsCount > 2 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={showAll}>
            Show all {profile.reviewsCount} reviews
          </button>
        )}
      </section>

      <h2 className="seller-items-title">Available items ({items.length})</h2>
      {items.length === 0 ? (
        <p className="state-message">No items for sale right now.</p>
      ) : (
        <div className="items-grid">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}