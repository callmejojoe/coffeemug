"use client";

import { useEffect, useRef, useState } from "react";
import { addToCart } from "./cart";
import { showToast } from "./toast";
import { itemName } from "./variants";

// State and wording shared by every "Add to cart" button. In a preview nothing
// is added. Pass { ...product, images } so the cart gets a cover image.
export function useAddToCart(product, preview = false) {
  const [state, setState] = useState("idle"); // 'idle' | 'added' | 'stock' | 'full'
  const timer = useRef(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function add(qty = 1) {
    const { added, reason } = preview ? {} : addToCart(product, qty);
    if (!preview && reason !== "full") {
      const left = `Only ${product.stock} left`;
      showToast(
        reason === null
          ? `Added ${itemName(product)} to your cart.`
          : added > 0
            ? `${left}, so ${added} went in your cart.`
            : `${left}, already in your cart.`,
        { label: "View cart", href: "/cart" }
      );
    }
    setState(reason || "added");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  }

  const label = {
    idle: "Add to cart",
    added: "Added to cart",
    stock: `Only ${product?.stock} left`,
    full: "Cart is full",
  }[state];

  return { state, label, add };
}
