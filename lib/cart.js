"use client";

import { useCallback, useEffect, useState } from "react";

const CART_KEY = "coffeemug_cart_v1";
const CART_EVENT = "coffeemug:cart-updated";

export function readCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(CART_EVENT));
  } catch {
    // Ignore storage quota errors in UI-only mode
  }
}

export function addToCart(product, qty = 1) {
  const current = readCart();
  const safeQty = Math.max(1, Number(qty) || 1);
  const existingIndex = current.findIndex((item) => item.slug === product.slug);

  if (existingIndex >= 0) {
    const next = [...current];
    next[existingIndex] = {
      ...next[existingIndex],
      qty: next[existingIndex].qty + safeQty,
    };
    writeCart(next);
    return next;
  }

  const next = [
    ...current,
    {
      slug: product.slug,
      title: product.title,
      priceMinor: product.priceMinor,
      currency: product.currency || "NGN",
      image: product.images?.[0]?.url || "",
      stock: product.stock,
      qty: safeQty,
    },
  ];
  writeCart(next);
  return next;
}

export function updateCartQty(slug, qty) {
  const current = readCart();
  const nextQty = Number(qty) || 0;
  const next =
    nextQty <= 0
      ? current.filter((item) => item.slug !== slug)
      : current.map((item) =>
          item.slug === slug ? { ...item, qty: nextQty } : item
        );
  writeCart(next);
  return next;
}

export function removeFromCart(slug) {
  const next = readCart().filter((item) => item.slug !== slug);
  writeCart(next);
  return next;
}

export function clearCart() {
  writeCart([]);
  return [];
}

export function useCart() {
  const [items, setItems] = useState([]);
  const [isReady, setIsReady] = useState(false);

  const sync = useCallback(() => {
    setItems(readCart());
    setIsReady(true);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(sync);
    const onStorage = (event) => {
      if (!event.key || event.key === CART_KEY) sync();
    };
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [sync]);

  const totalCount = items.reduce((sum, item) => sum + (item.qty || 0), 0);
  const totalMinor = items.reduce(
    (sum, item) => sum + (item.priceMinor || 0) * (item.qty || 0),
    0
  );

  return {
    items,
    isReady,
    totalCount,
    totalMinor,
    addItem: addToCart,
    updateQty: updateCartQty,
    removeItem: removeFromCart,
    clear: clearCart,
  };
}
