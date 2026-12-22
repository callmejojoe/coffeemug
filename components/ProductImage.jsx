"use client";

import { useState } from "react";
import Image from "next/image";
import { MugIcon } from "./Icons";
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

  const failed = !src || failedSrc === src;
  const isLoaded = loadedSrc === src;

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
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          className={styles.fillImg}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <Image
          src={src}
          alt={alt}
          width={800}
          height={800}
          sizes={sizes}
          preload={preload}
          className={styles.naturalImg}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
