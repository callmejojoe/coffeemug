"use client";

import { useEffect, useState } from "react";
import { CloseIcon, EyeIcon } from "@/components/Icons";
import ProductCard from "@/components/ProductCard";
import ProductDetailView from "@/components/ProductDetailView";
import QuickViewModal from "@/components/QuickViewModal";
import styles from "./ListingPreviewModal.module.css";

export default function ListingPreviewModal({
  product,
  relatedProducts = [],
  onClose,
}) {
  const [viewMode, setViewMode] = useState("all"); // 'all' | 'card' | 'detail'
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !quickViewProduct) {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, quickViewProduct]);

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
        aria-labelledby="listing-preview-title"
      >
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.eyebrow}>
              <span className={styles.accentDot} aria-hidden="true" />
              <EyeIcon size={14} />
              <span>Unsaved Preview</span>
            </span>
            <h2 id="listing-preview-title" className={styles.title}>
              {product.title}
            </h2>
          </div>

          <div className={styles.headerRight}>
            <div
              className={styles.segmented}
              role="tablist"
              aria-label="Preview layout"
            >
              {[
                { id: "all", label: "Both" },
                { id: "card", label: "Store Card" },
                { id: "detail", label: "Product Page" },
              ].map((tab) => {
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`${styles.segmentBtn} ${
                      active ? styles.segmentBtnActive : ""
                    }`}
                    onClick={() => setViewMode(tab.id)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close preview"
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        <div className={styles.noticeWell}>
          <p className={styles.noticeText}>
            Live preview using the storefront&apos;s card, quick view, and
            product page components. Changes are not saved to the database yet.
          </p>
        </div>

        {viewMode === "all" || viewMode === "card" ? (
          <section className={styles.section} aria-label="Store card preview">
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Store Card &amp; Quick View</h3>
              <span className={styles.sectionHint}>
                Cover image only on card · Click Quick view to test full gallery
              </span>
            </div>

            <div className={styles.cardStage}>
              <div className={styles.cardSlot}>
                <ProductCard
                  product={product}
                  onQuickView={setQuickViewProduct}
                  preview
                />
              </div>
            </div>
          </section>
        ) : null}

        {viewMode === "all" ? (
          <div className={styles.groove} aria-hidden="true" />
        ) : null}

        {viewMode === "all" || viewMode === "detail" ? (
          <section className={styles.section} aria-label="Product page preview">
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Product Page</h3>
              <span className={styles.sectionHint}>
                Expanded card with full gallery and surrounding related listings
              </span>
            </div>

            <div className={styles.detailStage}>
              <ProductDetailView
                product={product}
                relatedProducts={relatedProducts}
                preview
              />
            </div>
          </section>
        ) : null}
      </div>

      <QuickViewModal
        key={quickViewProduct?.slug || "preview-qv-closed"}
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        preview
      />
    </div>
  );
}
