"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addCartItem,
  applyLiveItems,
  cartTotalMinor,
  restoreItems,
  sanitizeCartItems,
} from "./cart-items.js";
import { showToast } from "./toast";
import { trackProducts } from "./track";
import { itemKey, itemName } from "./variants.js";

const CART_KEY = "coffeemug_cart_v1";
const CART_EVENT = "coffeemug:cart-updated";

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

// Returns { added, reason }, described in lib/cart-items.js.
export function addToCart(product, qty = 1) {
  const { items, added, reason } = addCartItem(readCart(), product, qty);
  if (added > 0) {
    writeCart(items);
    trackProducts("cartAdd", [product.slug]);
  }
  return { added, reason };
}

// Items are changed and removed by their itemKey().
export function updateCartQty(key, qty) {
  const nextQty = Math.floor(Number(qty) || 0);
  if (nextQty <= 0) {
    removeFromCart(key);
    return;
  }
  writeCart(
    readCart().map((item) =>
      itemKey(item) === key ? { ...item, qty: nextQty } : item
    )
  );
}

function offerUndo(message, removed) {
  showToast(message, { label: "Undo", onClick: () => restoreCart(removed) });
}

export function removeFromCart(key) {
  const current = readCart();
  const removed = current.find((item) => itemKey(item) === key);
  if (!removed) return;
  writeCart(current.filter((item) => item !== removed));
  offerUndo(`Removed ${itemName(removed)}.`, [removed]);
}

export function removeManyFromCart(keys) {
  const removeSet = new Set(keys);
  const next = readCart().filter((item) => !removeSet.has(itemKey(item)));
  writeCart(next);
  return next;
}

export function syncCartItems(liveItems) {
  const current = readCart();
  const next = applyLiveItems(current, liveItems);
  if (JSON.stringify(next) !== JSON.stringify(current)) writeCart(next);
  return next;
}

export function restoreCart(orderItems) {
  writeCart(restoreItems(readCart(), orderItems));
}

export function clearCart() {
  const removed = readCart();
  writeCart([]);
  offerUndo("Cart cleared.", removed);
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
  return {
    items,
    isReady,
    totalCount,
    totalMinor: cartTotalMinor(items),
    addItem: addToCart,
    updateQty: updateCartQty,
    removeItem: removeFromCart,
    removeMany: removeManyFromCart,
    syncItems: syncCartItems,
    clear: clearCart,
  };
}
