"use client";

import { sizedImageUrl } from "./images";

// Used by every next/image (see next.config.mjs) that isn't `unoptimized`.
export default function imageLoader({ src, width }) {
  return sizedImageUrl(src, width) || src;
}
