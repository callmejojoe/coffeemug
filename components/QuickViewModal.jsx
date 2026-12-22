"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addToCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { ArrowRightIcon, CheckIcon, CloseIcon, PlusIcon } from "./Icons";
import ProductImage from "./ProductImage";
import styles from "./QuickViewModal.module.css";

export default function QuickViewModal({ product, onClose }) {
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const showStock = Number(product.stock) < 200000;
  const primaryImage = product.images?.[0];

  function handleAdd() {
    addToCart(product, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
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
              src={primaryImage?.url}
              alt={primaryImage?.alt || product.title}
              sizes="(max-width: 640px) 90vw, 340px"
            />
          </div>

          <div className={styles.detailsCol}>
            <h3 id="quick-view-title" className={styles.title}>
              {product.title}
            </h3>

            <div className={styles.metaRow}>
              <span className={styles.price}>
                {formatMoney(product.priceMinor, product.currency)}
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
                  "Available now on CoffeeMug. Open the full page for related pieces and direct WhatsApp ordering."}
              </p>
            </div>

            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.secondaryBtn} ${
                  added ? styles.secondaryBtnAdded : ""
                }`}
                onClick={handleAdd}
              >
                {added ? (
                  <>
                    <CheckIcon size={18} />
                    <span>Added to cart</span>
                  </>
                ) : (
                  <>
                    <PlusIcon size={18} />
                    <span>Add to cart</span>
                  </>
                )}
              </button>

              <Link
                href={`/products/${product.slug}`}
                prefetch={true}
                className={styles.primaryBtn}
                onClick={onClose}
              >
                <span>Open product page</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
