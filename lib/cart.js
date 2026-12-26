"use client";

import { useCallback, useEffect, useState } from "react";
import { MAX_CART_ITEMS } from "./constants";
import { trackProducts } from "./track";

const CART_KEY = "coffeemug_cart_v1";
const CART_EVENT = "coffeemug:cart-updated";

function sanitizeCartItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((item) => item && typeof item.slug === "string" && item.slug.trim())
    .slice(0, MAX_CART_ITEMS)
    .map((item) => ({
      slug: item.slug.trim(),
      title: typeof item.title === "string" && item.title ? item.title : item.slug,
      priceMinor: Math.max(0, Number(item.priceMinor) || 0),
      image: typeof item.image === "string" ? item.image : "",
      stock: Number.isFinite(Number(item.stock)) ? Number(item.stock) : 1,
      qty: Math.max(1, Math.floor(Number(item.qty) || 1)),
    }));
}

export function readCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return sanitizeCartItems(parsed);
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

// Returns false when the cart is full and the listing was not added.
export function addToCart(product, qty = 1) {
  const current = readCart();
  const safeQty = Math.max(1, Math.floor(Number(qty) || 1));
  const existingIndex = current.findIndex((item) => item.slug === product.slug);
  const firstImage = product.images?.[0];
  const coverUrl =
    typeof firstImage === "string" ? firstImage : firstImage?.url || "";

  if (existingIndex >= 0) {
    const next = [...current];
    next[existingIndex] = {
      ...next[existingIndex],
      title: product.title || next[existingIndex].title,
      priceMinor: product.priceMinor ?? next[existingIndex].priceMinor,
      image: coverUrl || next[existingIndex].image,
      stock: product.stock ?? next[existingIndex].stock,
      qty: next[existingIndex].qty + safeQty,
    };
    writeCart(next);
    trackProducts("cartAdd", [product.slug]);
    return true;
  }

  if (current.length >= MAX_CART_ITEMS) return false;

  const next = [
    ...current,
    {
      slug: product.slug,
      title: product.title,
      priceMinor: product.priceMinor,
      image: coverUrl,
      stock: product.stock,
      qty: safeQty,
    },
  ];
  writeCart(next);
  trackProducts("cartAdd", [product.slug]);
  return true;
}

export function updateCartQty(slug, qty) {
  const current = readCart();
  const nextQty = Math.floor(Number(qty) || 0);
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

export function removeManyFromCart(slugs) {
  const removeSet = new Set(slugs);
  const next = readCart().filter((item) => !removeSet.has(item.slug));
  writeCart(next);
  return next;
}

export function syncCartItems(reconciledItems) {
  const current = readCart();
  const bySlug = new Map(
    (reconciledItems || [])
      .filter((item) => item && item.status === "available")
      .map((item) => [item.slug, item])
  );

  let changed = false;
  const next = current.map((item) => {
    const live = bySlug.get(item.slug);
    if (!live) return item;

    const nextQty = Math.max(1, Number(live.qty) || item.qty);
    if (
      item.title !== live.title ||
      item.priceMinor !== live.priceMinor ||
      item.image !== live.image ||
      item.stock !== live.stock ||
      item.qty !== nextQty
    ) {
      changed = true;
      return {
        ...item,
        title: live.title,
        priceMinor: live.priceMinor,
        image: live.image,
        stock: live.stock,
        qty: nextQty,
      };
    }
    return item;
  });

  if (changed) {
    writeCart(next);
  }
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
    removeMany: removeManyFromCart,
    syncItems: syncCartItems,
    clear: clearCart,
  };
}
