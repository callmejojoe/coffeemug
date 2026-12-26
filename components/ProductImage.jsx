"use client";

import { useState } from "react";
import { isValidImageUrl } from "@/lib/images";
import { MugIcon } from "./Icons";
import StoreImage from "./StoreImage";
import styles from "./ProductImage.module.css";

export default function ProductImage({
  src,
  alt,
  sizes = "(max-width: 640px) 90vw, 360px",
  preload = false,
  fill = false,
  className = "",
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);

  const normalizedSrc = typeof src === "string" ? src.trim() : "";
  const failed =
    !normalizedSrc ||
    !isValidImageUrl(normalizedSrc) ||
    failedSrc === normalizedSrc;
  const isLoaded = loadedSrc === normalizedSrc;

  if (failed) {
    return (
      <div
        className={`${styles.placeholder} ${
          fill ? styles.placeholderFill : ""
        } ${className}`}
      >
        <MugIcon size={26} />
        {!fill ? (
          <span className={styles.placeholderLabel}>No preview</span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`${styles.frame} ${fill ? styles.frameFill : ""} ${className}`}
    >
      {!isLoaded ? <div className={styles.loadingShimmer} aria-hidden="true" /> : null}
      {fill ? (
        <StoreImage
          src={normalizedSrc}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          className={styles.fillImg}
          onLoad={() => setLoadedSrc(normalizedSrc)}
          onError={() => setFailedSrc(normalizedSrc)}
        />
      ) : (
        <StoreImage
          src={normalizedSrc}
          alt={alt}
          width={800}
          height={800}
          sizes={sizes}
          preload={preload}
          className={styles.naturalImg}
          onLoad={() => setLoadedSrc(normalizedSrc)}
          onError={() => setFailedSrc(normalizedSrc)}
        />
      )}
    </div>
  );
}
