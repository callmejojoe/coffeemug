"use client";

import { useState } from "react";
import { findChoice } from "./variants";

// Which option of a listing the shopper has picked. item is the listing with
// the option's price and stock, or as it is while needsChoice. When there is
// only one option it is picked already.
export function useChoice(product) {
  const [chosenId, setVariantId] = useState(null);
  const { variants = [] } = product;
  const variantId = chosenId ?? (variants.length === 1 ? variants[0].id : null);
  const choice = findChoice(product, variantId);
  return { item: { ...product, ...choice }, needsChoice: !choice, setVariantId };
}
