"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addToCart } from "@/lib/cart";
import { isUnlimitedStock } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";
import { formatMoney } from "@/lib/money";
import { useTrackView } from "@/lib/track";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  PlusIcon,
} from "./Icons";
import ProductImage from "./ProductImage";
import styles from "./QuickViewModal.module.css";

export default function QuickViewModal({ product, onClose, preview = false }) {
  const [cartState, setCartState] = useState("idle"); // 'idle' | 'added' | 'full'
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  useTrackView(preview ? null : product?.slug);

  const images = product
    ? normalizeProductImages(product.images, product.title)
    : [];
  const totalImages = images.length;
  const safeIndex =
    totalImages > 0 ? Math.min(activeImageIndex, totalImages - 1) : 0;
  const activeImage = images[safeIndex];

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && totalImages > 1) {
        setActiveImageIndex((prev) => (prev - 1 + totalImages) % totalImages);
      } else if (event.key === "ArrowRight" && totalImages > 1) {
        setActiveImageIndex((prev) => (prev + 1) % totalImages);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, onClose, totalImages]);

  if (!product) return null;

  const showStock = !isUnlimitedStock(product.stock);

  function handleAdd() {
    const added = preview || addToCart({ ...product, images }, 1);
    setCartState(added ? "added" : "full");
    window.setTimeout(() => setCartState("idle"), 1500);
  }

  function goPrev() {
    setActiveImageIndex((prev) => (prev - 1 + totalImages) % totalImages);
  }

  function goNext() {
    setActiveImageIndex((prev) => (prev + 1) % totalImages);
  }

  return (
    <div
      className={styles.scrim}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
      >
        <div className={styles.header}>
          <span className={styles.eyebrow}>
            <span className={styles.accentDot} aria-hidden="true" />
            Quick view
          </span>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close quick view"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className={styles.grid}>
          <div className={styles.mediaCol}>
            <ProductImage
              src={activeImage?.url}
              alt={activeImage?.alt || product.title}
              sizes="(max-width: 640px) 90vw, 340px"
            />

            {totalImages > 1 ? (
              <div className={styles.galleryControls}>
                <div className={styles.galleryNavRow}>
                  <span className={styles.galleryCounter}>
                    {safeIndex + 1} / {totalImages}
                  </span>
                  <div className={styles.galleryArrows}>
                    <button
                      type="button"
                      className={styles.galleryArrowBtn}
                      onClick={goPrev}
                      aria-label="Previous image"
                    >
                      <ArrowLeftIcon size={16} />
                    </button>
                    <button
                      type="button"
                      className={styles.galleryArrowBtn}
                      onClick={goNext}
                      aria-label="Next image"
                    >
                      <ArrowRightIcon size={16} />
                    </button>
                  </div>
                </div>

                <div
                  className={styles.thumbRow}
                  role="group"
                  aria-label="Product gallery thumbnails"
                >
                  {images.map((img, idx) => (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      className={`${styles.thumbBtn} ${
                        idx === safeIndex ? styles.thumbBtnActive : ""
                      }`}
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`View image ${idx + 1}`}
                      aria-pressed={idx === safeIndex}
                    >
                      <ProductImage
                        src={img.url}
                        alt={img.alt || `${product.title} thumbnail ${idx + 1}`}
                        fill
                        sizes="56px"
                        className={styles.thumbFrame}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className={styles.detailsCol}>
            <h3 id="quick-view-title" className={styles.title}>
              {product.title}
            </h3>

            <div className={styles.metaRow}>
              <span className={styles.price}>
                {formatMoney(product.priceMinor)}
              </span>
              {showStock ? (
                <span className={styles.stock}>
                  <span className={styles.accentDot} aria-hidden="true" />
                  {product.stock} in stock
                </span>
              ) : null}
            </div>

            <div className={styles.descriptionWell}>
              <p className={styles.description}>
                {product.description ||
                  "Available now. Open the full page for related pieces and direct WhatsApp ordering."}
              </p>
            </div>

            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.secondaryBtn} ${
                  cartState === "added" ? styles.secondaryBtnAdded : ""
                }`}
                onClick={handleAdd}
              >
                {cartState === "added" ? (
                  <>
                    <CheckIcon size={18} />
                    <span>Added to cart</span>
                  </>
                ) : cartState === "full" ? (
                  <>
                    <AlertCircleIcon size={18} />
                    <span>Cart is full</span>
                  </>
                ) : (
                  <>
                    <PlusIcon size={18} />
                    <span>Add to cart</span>
                  </>
                )}
              </button>

              {preview ? (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={onClose}
                >
                  <span>Close preview</span>
                </button>
              ) : (
                <Link
                  href={`/products/${product.slug}`}
                  prefetch={true}
                  className={styles.primaryBtn}
                  onClick={onClose}
                >
                  <span>Open product page</span>
                  <ArrowRightIcon size={18} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
