import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ItemCard from "../components/ItemCard";
import { api } from "../utils/api";

const demoItems = [
  {
    _id: "demo-1",
    title: "Data Structures Book",
    price: 250,
    category: "Books",
    condition: "Good",
    sellerName: "Ahmed",
    averageRating: 4.5,
    reviewsCount: 8,
    image: "",
  },
  {
    _id: "demo-2",
    title: "Scientific Calculator",
    price: 400,
    category: "Electronics",
    condition: "Like New",
    sellerName: "Sara",
    averageRating: 4,
    reviewsCount: 5,
    image: "",
  },
];

export default function Items() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalPages, setTotalPages] = useState(1);

  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const condition = searchParams.get("condition") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Number(searchParams.get("page") || 1);

  // the text box keeps its own value while typing; it is applied when you press Search
  const [searchText, setSearchText] = useState(q);
  useEffect(() => {
    setSearchText(q);
  }, [q]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);

    if (value) next.set(key, value);
    else next.delete(key);

    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    updateFilter("q", searchText.trim());
  }

  function clearAll() {
    setSearchText("");
    setSearchParams(new URLSearchParams());
  }

  useEffect(() => {
    let active = true;

    async function loadItems() {
      setLoading(true);
      setError("");

      const query = new URLSearchParams();

      if (q) query.set("search", q);
      if (category) query.set("category", category);
      if (condition) query.set("condition", condition);
      if (minPrice) query.set("minPrice", minPrice);
      if (maxPrice) query.set("maxPrice", maxPrice);

      query.set("sort", sort);
      query.set("page", String(page));

      try {
        const data = await api(`/items?${query.toString()}`);
        if (!active) return;

        const results = Array.isArray(data) ? data : data.items || [];
        setItems(results);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        if (!active) return;

        if (err.message.includes("Cannot reach the server")) {
          setItems(demoItems);
          setTotalPages(1);
        } else {
          setError(err.message || "Could not load items");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadItems();

    return () => {
      active = false;
    };
  }, [q, category, condition, minPrice, maxPrice, sort, page]);

  const hasFilters = q || category || condition || minPrice || maxPrice;

  return (
    <main className="container page-section">
      <div className="page-heading">
        <h1>{q ? `Results for "${q}"` : "Browse Items"}</h1>
        <p>{q ? "Use the filters to narrow down your search." : "Find what you need from other students."}</p>
      </div>

      <section className="items-filters">
        <form className="filter-search" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            placeholder="Search items..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            aria-label="Search items"
          />
          <button type="submit" className="btn btn-primary btn-sm">Search</button>
        </form>

        <select value={category} onChange={(e) => updateFilter("category", e.target.value)}>
          <option value="">All Categories</option>
          <option value="Books">Books</option>
          <option value="Electronics">Electronics</option>
          <option value="Furniture">Furniture</option>
          <option value="Clothing">Clothing</option>
          <option value="Stationery">Stationery</option>
          <option value="Other">Other</option>
        </select>

        <select value={condition} onChange={(e) => updateFilter("condition", e.target.value)}>
          <option value="">Any Condition</option>
          <option value="New">New</option>
          <option value="Like New">Like New</option>
          <option value="Good">Good</option>
          <option value="Fair">Fair</option>
        </select>

        <input
          type="number"
          min="0"
          placeholder="Min price"
          value={minPrice}
          onChange={(e) => updateFilter("minPrice", e.target.value)}
        />

        <input
          type="number"
          min="0"
          placeholder="Max price"
          value={maxPrice}
          onChange={(e) => updateFilter("maxPrice", e.target.value)}
        />

        <select value={sort} onChange={(e) => updateFilter("sort", e.target.value)}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>

        {hasFilters && (
          <button type="button" className="btn btn-outline btn-sm" onClick={clearAll}>
            Clear all
          </button>
        )}
      </section>

      {loading && <p className="state-message">Loading items...</p>}

      {!loading && error && (
        <div className="state-error">
          <p>{error}</p>
          <button onClick={() => setSearchParams(new URLSearchParams(searchParams))}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="state-message">No items found.</p>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="items-grid">
            {items.map((item) => (
              <ItemCard key={item._id || item.id} item={item} />
            ))}
          </div>

          <div className="pagination">
            <button
              disabled={page <= 1}
              onClick={() => updateFilter("page", String(page - 1))}
            >
              Previous
            </button>

            <span>Page {page} of {totalPages}</span>

            <button
              disabled={page >= totalPages}
              onClick={() => updateFilter("page", String(page + 1))}
            >
              Next
            </button>
          </div>
        </>
      )}
    </main>
  );
}