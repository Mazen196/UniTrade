import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../utils/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export const useCart = () => useContext(CartContext);
// توحيد شكل عناصر السلة لأي شكل يرجعه الـ backend (مثلاً { item, quantity } أو { product, qty } أو عنصر مباشر)
function normalizeCartItems(data) {
  const rawList = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data?.cart?.items)
    ? data.cart.items
    : Array.isArray(data?.cart)
    ? data.cart
    : [];

  return rawList.map((entry, idx) => {
    const productObj =
      entry?.item && typeof entry.item === "object"
        ? entry.item
        : entry?.product && typeof entry.product === "object"
        ? entry.product
        : entry;

    const id =
      productObj?._id ||
      productObj?.id ||
      entry?.itemId ||
      entry?.productId ||
      entry?._id ||
      `cart-item-${idx}`;

    const title =
      productObj?.title ||
      productObj?.name ||
      entry?.title ||
      entry?.name ||
      "Untitled Item";

    const price = Number(productObj?.price ?? entry?.price ?? 0) || 0;

    const image =
      productObj?.image ||
      (Array.isArray(productObj?.images) ? productObj.images[0] : "") ||
      entry?.image ||
      "";

    const quantity = Math.max(1, Number(entry?.quantity ?? entry?.qty ?? 1) || 1);

    return {
      id,
      title,
      price,
      image,
      quantity,
      raw: entry,
    };
  });
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCartItems([]);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const data = await api("/cart");
      setCartItems(normalizeCartItems(data));
    } catch (err) {
      setError(err.message || "Failed to load cart");
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    fetchCart();
  }, [authLoading, fetchCart]);

  // addToCart(itemOrId, quantity = 1) — متوافق لو شخص 5 بعت object كامل أو id بس
  const addToCart = useCallback(
    async (itemOrId, quantity = 1) => {
      if (!user) {
        return { ok: false, error: "Please log in first to add items to cart." };
      }

      const itemId =
        typeof itemOrId === "string" || typeof itemOrId === "number"
          ? itemOrId
          : itemOrId?._id || itemOrId?.id || itemOrId?.itemId;

      if (!itemId) {
        return { ok: false, error: "Invalid item ID." };
      }

      setError("");
      try {
        const data = await api("/cart", {
          method: "POST",
          body: { itemId, quantity },
        });

        // لو السيرفر رجّع السلة المحدثة نستخدمها مباشرة، وإلا نعيد تحميلها
        if (data && (Array.isArray(data) || data.items || data.cart)) {
          setCartItems(normalizeCartItems(data));
        } else {
          await fetchCart();
        }
        return { ok: true };
      } catch (err) {
        const msg = err.message || "Could not add item to cart";
        setError(msg);
        return { ok: false, error: msg };
      }
    },
    [user, fetchCart]
  );

  const removeFromCart = useCallback(
    async (itemId) => {
      if (!user || !itemId) return { ok: false };
      setError("");
      try {
        const data = await api(`/cart/${itemId}`, { method: "DELETE" });
        if (data && (Array.isArray(data) || data.items || data.cart)) {
          setCartItems(normalizeCartItems(data));
        } else {
          setCartItems((prev) => prev.filter((item) => item.id !== itemId));
        }
        return { ok: true };
      } catch (err) {
        const msg = err.message || "Could not remove item from cart";
        setError(msg);
        return { ok: false, error: msg };
      }
    },
    [user]
  );

  const clearCart = useCallback(async () => {
    if (!user) return { ok: false };
    setError("");
    try {
      await api("/cart", { method: "DELETE" });
      setCartItems([]);
      return { ok: true };
    } catch (err) {
      const msg = err.message || "Could not clear cart";
      setError(msg);
      return { ok: false, error: msg };
    }
  }, [user]);

  const count = useMemo(
    () => cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),
    [cartItems]
  );

  const total = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
        0
      ),
    [cartItems]
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        total,
        count,
        loading,
        error,
        addToCart,
        removeFromCart,
        clearCart,
        refreshCart: fetchCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}