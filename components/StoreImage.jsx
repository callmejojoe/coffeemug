"use client";

import Image from "next/image";
import { sizedImageUrl } from "@/lib/images";

// next/image for anything the store owner may have linked. Uploads come from
// Cloudinary at about the size they're shown; other hosts are used as they are.
export default function StoreImage({ src, alt, ...rest }) {
  return (
    <Image src={src} alt={alt} unoptimized={!sizedImageUrl(src)} {...rest} />
  );
}
