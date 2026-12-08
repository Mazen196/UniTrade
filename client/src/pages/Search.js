
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ItemCard from "../components/ItemCard";
import SkeletonGrid from "../components/SkeletonCard";
import { api } from "../utils/api";

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const condition = searchParams.get("condition") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "newest";

  const currentPage = Number(searchParams.get("page") || 1);
  const page = Number.isInteger(currentPage) && currentPage > 0
    ? currentPage
    : 1;

  const [searchInput, setSearchInput] = useState(query);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);

    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }

    if (key !== "page") {
      next.set("page", "1");
    }

    setSearchParams(next);
  }

  function handleSearch(event) {
    event.preventDefault();

    const next = new URLSearchParams(searchParams);

    if (searchInput.trim()) {
      next.set("q", searchInput.trim());
    } else {
      next.delete("q");
    }

    next.set("page", "1");
    setSearchParams(next);
  }

  useEffect(() => {
    let active = true;

    async function searchItems() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (query.trim()) params.set("search", query);
      if (category) params.set("category", category);
      if (condition) params.set("condition", condition);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);

      params.set("sort", sort);
      params.set("page", String(page));

      try {
        const data = await api(`/items?${params.toString()}`);

        if (!active) return;

        const results = Array.isArray(data)
          ? data
          : data.items || [];

        setItems(results);
        setTotalPages(
          Array.isArray(data) ? 1 : data.totalPages || 1
        );
      } catch (err) {
        if (!active) return;

        setItems([]);
        setTotalPages(1);
        setError(err.message || "Search failed");
      } finally {
        if (active) setLoading(false);
      }
    }

    searchItems();

    return () => {
      active = false;
    };
  }, [
    query,
    category,
    condition,
    minPrice,
    maxPrice,
    sort,
    page,
    retry
  ]);

  return (
    <main className="container page-section">
      <div className="page-heading">
        <h1>Search Items</h1>
        <p>Find exactly what you need from other students.</p>
      </div>

      <form className="items-filters" onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Search for an item..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <button type="submit" className="btn btn-primary">
          Search
        </button>

        <select
          value={category}
          onChange={(e) => updateFilter("category", e.target.value)}
        >
          <option value="">All Categories</option>
          <option value="Books">Books</option>
          <option value="Electronics">Electronics</option>
          <option value="Furniture">Furniture</option>
          <option value="Clothing">Clothing</option>
          <option value="Stationery">Stationery</option>
          <option value="Other">Other</option>
        </select>

        <select
          value={condition}
          onChange={(e) => updateFilter("condition", e.target.value)}
        >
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

        <select
          value={sort}
          onChange={(e) => updateFilter("sort", e.target.value)}
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </form>

      <div className="page-heading">
        <h2>
          {loading
            ? "Searching..."
            : `${items.length} results${query ? ` for "${query}"` : ""}`}
        </h2>
      </div>

      {loading && <SkeletonGrid count={8} />}

      {!loading && error && (
        <div className="state-error">
          <p>{error}</p>
          <button
            onClick={() => setRetry((prev) => prev + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="state-message">
          No items found. Try changing your search or filters.
        </p>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="items-grid">
            {items.map((item) => (
              <ItemCard
                key={item._id || item.id}
                item={item}
              />
            ))}
          </div>

          <div className="pagination">
            <button
              disabled={page <= 1}
              onClick={() =>
                updateFilter("page", String(page - 1))
              }
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() =>
                updateFilter("page", String(page + 1))
              }
            >
              Next
            </button>
          </div>
        </>
      )}
    </main>
  );
}
