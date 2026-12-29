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

// Saves an order, then opens WhatsApp with its code filled in.
export function useOrder() {
  const [isOrdering, setIsOrdering] = useState(false);

  // Resolves to { order } when it was saved, or to { error } with, if the total
  // changed, code "total_changed" and the new totalMinor and items.
  // onSaved runs before WhatsApp can take over the tab.
  async function placeOrder({ items, customer, totalMinor, botToken, onSaved }) {
    if (isOrdering) return {};
    setIsOrdering(true);
    trackProducts(
      "whatsappTap",
      items.map((item) => item.slug)
    );

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ slug, variantId, qty }) => ({
            slug,
            variantId,
            qty,
          })),
          customer,
          expectedTotalMinor: totalMinor,
          botToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) return data;

      onSaved(data);
      openWhatsApp(data.whatsappUrl);
      return { order: data };
    } catch {
      return {
        error:
          "Could not place your order. Check your connection and try again.",
      };
    } finally {
      setIsOrdering(false);
    }
  }

  return { isOrdering, placeOrder };
}
