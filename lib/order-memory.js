"use client";

import { useEffect, useState } from "react";

// What this device remembers about ordering: the last order, so it can be
// picked up again if WhatsApp was closed, and the shopper's own details.
const ORDER_KEY = "coffeemug_last_order_v1";
const CUSTOMER_KEY = "coffeemug_customer_v1";
const ORDER_EVENT = "coffeemug:last-order-updated";
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

function read(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value) window.localStorage.setItem(key, JSON.stringify(value));
    else window.localStorage.removeItem(key);
  } catch {
    // Storage is full or blocked. Ordering still works without it.
  }
}

export function readCustomer() {
  return read(CUSTOMER_KEY);
}

export function saveCustomer(customer) {
  write(CUSTOMER_KEY, customer);
}

// order: { orderCode, totalMinor, whatsappUrl, items }, where items are the
// cart items it used up. Pass null to forget it.
export function saveLastOrder(order) {
  write(ORDER_KEY, order && { ...order, savedAt: Date.now() });
  window.dispatchEvent(new CustomEvent(ORDER_EVENT));
}

export function useLastOrder() {
  const [order, setOrder] = useState(null);

  useEffect(() => {
    const sync = () => {
      const saved = read(ORDER_KEY);
      setOrder(saved && Date.now() - saved.savedAt < KEEP_MS ? saved : null);
    };
    const frame = window.requestAnimationFrame(sync);
    window.addEventListener(ORDER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener(ORDER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return order;
}
