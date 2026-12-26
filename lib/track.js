"use client";

import { useEffect } from "react";

const VIEWED_KEY = "coffeemug_viewed_v1";

// type is a key of STAT_COLUMNS in lib/product-stats.js. Fire and forget: a
// lost count must never get in the shopper's way.
export function trackProducts(type, slugs) {
  navigator.sendBeacon?.(
    "/api/product-events",
    JSON.stringify({ type, slugs })
  );
}

// Counts one view per listing per tab, so a refresh, or a quick view followed
// by the full page, isn't counted twice. Pass null to skip.
export function useTrackView(slug) {
  useEffect(() => {
    if (!slug) return;
    try {
      const viewed = JSON.parse(sessionStorage.getItem(VIEWED_KEY)) || [];
      if (viewed.includes(slug)) return;
      sessionStorage.setItem(VIEWED_KEY, JSON.stringify([...viewed, slug]));
    } catch {
      // Storage is blocked: count the view anyway.
    }
    trackProducts("view", [slug]);
  }, [slug]);
}
