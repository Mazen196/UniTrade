import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ItemCard from "../components/ItemCard";
import { api } from "../utils/api";

export default function Search() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function searchItems() {
      if (!query.trim()) {
        setItems([]);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const data = await api(`/items?search=${encodeURIComponent(query)}`);
        if (!active) return;

        setItems(Array.isArray(data) ? data : data.items || []);
      } catch (err) {
        if (active) setError(err.message || "Search failed");
      } finally {
        if (active) setLoading(false);
      }
    }

    searchItems();

    return () => {
      active = false;
    };
  }, [query]);

  return (
    <main className="container page-section">
      <div className="page-heading">
        <h1>
          {loading
            ? `Searching for "${query}"...`
            : `${items.length} results for "${query}"`}
        </h1>
      </div>

      {loading && <p className="state-message">Searching items...</p>}

      {!loading && error && <p className="state-error">{error}</p>}

      {!loading && !error && !query.trim() && (
        <p className="state-message">Enter a search term to find items.</p>
      )}

      {!loading && !error && query.trim() && items.length === 0 && (
        <p className="state-message">No results found for "{query}".</p>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="items-grid">
          {items.map((item) => (
            <ItemCard key={item._id || item.id} item={item} />
          ))}
        </div>
      )}
    </main>
  );
}