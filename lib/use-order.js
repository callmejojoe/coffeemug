"use client";

import { useState } from "react";
import { trackProducts } from "./track";

function openWhatsApp(url) {
  const tab = window.open(url, "_blank");
  if (tab) {
    tab.opener = null;
  } else {
    // Popup blocked (common on phones): hand this tab over instead.
    window.location.assign(url);
  }
}

// Saves the order first, then opens WhatsApp with its order code filled in.
export function useOrder() {
  const [isOrdering, setIsOrdering] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [placedOrder, setPlacedOrder] = useState(null);

  // Resolves to true when the order was saved.
  async function placeOrder(items) {
    if (isOrdering) return false;
    setIsOrdering(true);
    setOrderError("");
    setPlacedOrder(null);
    trackProducts(
      "whatsappTap",
      items.map((item) => item.slug)
    );

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ slug, qty }) => ({ slug, qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error);
        return false;
      }

      setPlacedOrder(data);
      openWhatsApp(data.whatsappUrl);
      return true;
    } catch {
      setOrderError(
        "Could not place your order. Check your connection and try again."
      );
      return false;
    } finally {
      setIsOrdering(false);
    }
  }

  return { isOrdering, orderError, placedOrder, placeOrder };
}
