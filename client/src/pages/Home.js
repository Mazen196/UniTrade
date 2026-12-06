import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { api } from "../utils/api";
import { itemImage, imgFallback } from "../utils/image";
import { ScrollReveal } from "../components/MotionEffects";
import SkeletonGrid from "../components/SkeletonCard";

const CATEGORIES = [
  {
    name: "Books",
    image: "https://images.unsplash.com/photo-1702024145550-8e13d8861b72?auto=format&fit=crop&fm=jpg&ixid=NHwxMjA3fDA%3D&ixlib=rb-4.1.0&q=60&w=900",
    alt: "A curated stack of books",
    source: "https://unsplash.com/photos/a-stack-of-books-sitting-on-top-of-a-table-bgt3VPnbYBU",
  },
  {
    name: "Electronics",
    image: "https://images.unsplash.com/photo-1636462061046-33ffdc7a0993?auto=format&fit=crop&fm=jpg&w=900&q=80",
    alt: "Laptop, headphones and personal electronics",
    source: "https://unsplash.com/",
  },
  {
    name: "Furniture",
    image: "https://inspiration.ethnicraft.com/hs-fs/hubfs/Blackbird_desk_Bok_chair_Barrow_lounge_chair_Ethnicraft.jpg?height=900&name=Blackbird_desk_Bok_chair_Barrow_lounge_chair_Ethnicraft.jpg&width=900",
    alt: "Modern desk and chair in a bright workspace",
    source: "https://inspiration.ethnicraft.com/en/how-to-style-your-home-office",
  },
  {
    name: "Clothing",
    image: "https://www.dailylook.com/images/stylequiz/longquiz/Casual_112024.jpg",
    alt: "Neatly arranged casual clothing and accessories",
    source: "https://www.dailylook.com/style-profile",
  },
  {
    name: "Stationery",
    image: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=900&q=80",
    alt: "Notebooks, pens and stationery essentials on a desk",
    source: "https://unsplash.com/",
  },
  {
    name: "Other",
    image: "https://www.homekeepstudio.com/cdn/shop/files/secondhand_vintage_sustainability.png?v=1759681589&width=900",
    alt: "A selection of secondhand home goods and accessories",
    source: "https://www.homekeepstudio.com/pages/sustainability-1",
  },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Post",
    desc: "List your item in minutes with photos and a fair price.",
  },
  {
    step: "2",
    title: "Search",
    desc: "Find what you need from students on your campus.",
  },
  {
    step: "3",
    title: "Contact",
    desc: "Message the seller and arrange a safe meet-up.",
  },
  {
    step: "4",
    title: "Review",
    desc: "Share your experience with the campus community.",
  },
];

function TempItemCard({ item, onAdd, adding }) {
  const id = item._id || item.id;
  const title = item.title || item.name || "Untitled Item";
  const category = item.category || "General";
  const price = Number(item.price ?? 0) || 0;
  const condition = item.condition || "GOOD";
  const sellerName =
    item.seller?.name || item.owner?.name || item.sellerName || "Campus Student";
  const navigate = useNavigate();

  return (
    <div className="figma-item-card" onClick={() => navigate(`/items/${id}`)}>
      <div className="figma-item-img-wrap">
        <img src={itemImage(item)} alt={title} className="figma-item-img" onError={imgFallback} />
        <span className="figma-item-badge">{String(condition).toUpperCase()}</span>
      </div>

      <div className="figma-item-body">
        <span className="figma-item-cat">{category}</span>
        <h3 className="figma-item-title">{title}</h3>
        <p className="figma-item-price">{price.toFixed(0)} EGP</p>

        <div className="figma-item-footer">
          <div className="figma-seller-info">
            <span className="figma-seller-name">{sellerName}</span>
            <span className="figma-stars">{item.reviewsCount ? `★ ${Number(item.averageRating).toFixed(1)}` : "New"}</span>
          </div>

          <button
            type="button"
            className="figma-cart-btn"
            disabled={adding === id}
            onClick={(e) => { e.stopPropagation(); onAdd(item); }}
            title="Add to cart"
            aria-label={`Add ${title} to cart`}
          >
            {adding === id ? "..." : "+"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [latestItems, setLatestItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemsError, setItemsError] = useState("");
  const [addingId, setAddingId] = useState(null);
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingItems(true);
    setItemsError("");

    api("/items?limit=8")
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : [];
        setLatestItems(list.slice(0, 8));
      })
      .catch((err) => {
        if (!active) return;
        setItemsError(err.message || "Failed to load latest items");
      })
      .finally(() => {
        if (active) setLoadingItems(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate("/search");
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleAddToCart = async (item) => {
    const id = item._id || item.id;
    setAddingId(id);
    setToastMsg("");
    const res = await addToCart(item, 1);
    setAddingId(null);

    if (res?.ok) {
      setToastMsg(`Added "${item.title || item.name || "Item"}" to cart.`);
    } else if (res?.error) {
      setToastMsg(res.error);
    }
  };

  return (
    <div className="figma-home">
      {/* Full-bleed Dark Hero */}
      <section className="figma-hero-full">
        <div className="figma-hero-inner">
          <ScrollReveal direction="left" className="figma-hero-left">
            <p className="kicker">CAMPUS MARKETPLACE</p>
            <h1>
              Buy and sell with students <span>on your campus.</span>
            </h1>
            <p className="lead">
              Textbooks, electronics and supplies - all in one place, with ratings you can trust.
            </p>

            {user ? (
              <div>
                <p className="welcome">Welcome back, {user.name.split(" ")[0]}!</p>
                <div className="hero-actions" style={{ marginTop: "12px" }}>
                  <Link to="/items/new" className="btn btn-primary">
                    + Post an item
                  </Link>
                  <Link to="/my-items" className="btn btn-outline">
                    My items
                  </Link>
                </div>
              </div>
            ) : (
              <div className="hero-actions">
                <Link to="/register" className="btn btn-primary">
                  Get started
                </Link>
                <Link to="/login" className="btn btn-outline">
                  Login
                </Link>
              </div>
            )}

            <p className="figma-trust-note">
              Students buying and selling safely on campus
            </p>
          </ScrollReveal>

          <ScrollReveal direction="zoom" delay={120} className="figma-hero-right">
            <div className="figma-hero-circle" aria-hidden="true">
              <div className="figma-stack-book b1" />
              <div className="figma-stack-book b2" />
              <div className="figma-stack-book b3" />
              <div className="figma-mini-card c-top">Campus Essentials</div>
              <div className="figma-mini-card c-bottom">42 EGP</div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Shop by category */}
      <section className="figma-band figma-band-cream">
        <div className="figma-band-inner">
          <ScrollReveal direction="up">
            <p className="figma-tag">EXPLORE</p>
            <h2 className="figma-heading">Shop by category</h2>
          </ScrollReveal>

          <ScrollReveal direction="up" delay={100}>
            <div className="figma-categories-row">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.name}
                  to={`/items?category=${encodeURIComponent(cat.name)}`}
                  className="figma-cat-card"
                >
                  <span className="figma-cat-image-wrap">
                    <img
                      className="figma-cat-image"
                      src={cat.image}
                      alt={cat.alt}
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.style.visibility = "hidden";
                      }}
                    />
                  </span>
                  <div className="figma-cat-info">
                    <span className="figma-cat-title">{cat.name}</span>
                    <span className="figma-cat-sub">Browse →</span>
                  </div>
                </Link>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Latest items */}
      <section className="figma-band figma-band-white">
        <div className="figma-band-inner">
          <ScrollReveal direction="up">
            <div className="figma-latest-top">
              <div>
                <p className="figma-tag">FRESH FINDS</p>
                <h2 className="figma-heading">Latest items</h2>
              </div>
              <Link to="/items" className="figma-view-link">
                View all &gt;
              </Link>
            </div>

            <form className="figma-search-box latest-search" onSubmit={handleSearchSubmit}>
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search items"
              />
              <button type="submit">Search</button>
            </form>
          </ScrollReveal>

          {toastMsg && <div className="figma-toast">{toastMsg}</div>}

          {loadingItems && <SkeletonGrid count={4} />}

          {!loadingItems && itemsError && (
            <p className="figma-error">{itemsError}</p>
          )}

          {!loadingItems && !itemsError && latestItems.length === 0 && (
            <p className="figma-muted">No items available right now.</p>
          )}

          {!loadingItems && !itemsError && latestItems.length > 0 && (
            <div className="figma-items-grid">
              {latestItems.map((item, index) => (
                <ScrollReveal
                  key={item._id || item.id || index}
                  direction="up"
                  delay={(index % 4) * 90}
                >
                  <TempItemCard
                    item={item}
                    onAdd={handleAddToCart}
                    adding={addingId}
                  />
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How UniTrade works */}
      <section className="figma-band figma-band-cream">
        <div className="figma-band-inner">
          <ScrollReveal direction="up">
            <p className="figma-tag figma-center">SIMPLE &amp; LOCAL</p>
            <h2 className="figma-heading figma-center">How UniTrade works</h2>
            <p className="figma-how-desc">
              No shipping, no fees, no fuss. Just students helping students.
            </p>
          </ScrollReveal>

          <div className="figma-steps-wrap">
            {HOW_IT_WORKS.map((item, idx) => (
              <ScrollReveal key={item.step} direction="up" delay={idx * 110}>
                <div className="figma-step-item">
                  <div className="figma-step-circle">{item.step}</div>
                  <h3 className="figma-step-title">{item.title}</h3>
                  <p className="figma-step-desc">{item.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}