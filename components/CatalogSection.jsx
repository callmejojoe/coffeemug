"use client";

import { useMemo, useState } from "react";
import ProductCard from "./ProductCard";
import QuickViewModal from "./QuickViewModal";
import styles from "./CatalogSection.module.css";

export default function CatalogSection({
  products,
  title = "Catalog",
  subtitle = "Click any card to open its page, or use Quick view to preview.",
  showTagRail = true,
}) {
  const [activeTag, setActiveTag] = useState("all");
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const allTags = useMemo(() => {
    const set = new Set();
    for (const product of products) {
      for (const tag of product.tags || []) {
        if (tag) set.add(tag);
      }
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeTag === "all") return products;
    return products.filter((product) =>
      (product.tags || []).includes(activeTag)
    );
  }, [products, activeTag]);

  return (
    <section id="catalog" className={styles.section} aria-label={title}>
      <div className={styles.headerRow}>
        <div className={styles.headingGroup}>
          <h2 className={styles.heading}>{title}</h2>
          <p className={styles.subheading}>{subtitle}</p>
        </div>

        <span className={styles.countPill}>
          <span className={styles.accentDot} aria-hidden="true" />
          <span>
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "listing" : "listings"}
          </span>
        </span>
      </div>

      {showTagRail && allTags.length > 0 ? (
        <div
          className={styles.tagRail}
          role="group"
          aria-label="Filter listings by tag"
        >
          <button
            type="button"
            className={`${styles.tagBtn} ${
              activeTag === "all" ? styles.tagBtnActive : ""
            }`}
            aria-pressed={activeTag === "all"}
            onClick={() => setActiveTag("all")}
          >
            {activeTag === "all" ? (
              <span className={styles.accentDot} aria-hidden="true" />
            ) : null}
            <span>All</span>
          </button>

          {allTags.map((tag) => {
            const isActive = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                className={`${styles.tagBtn} ${
                  isActive ? styles.tagBtnActive : ""
                }`}
                aria-pressed={isActive}
                onClick={() => setActiveTag(tag)}
              >
                {isActive ? (
                  <span className={styles.accentDot} aria-hidden="true" />
                ) : null}
                <span>{tag}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {filteredProducts.length === 0 ? (
        <div className={styles.emptyWell}>
          <p className={styles.emptyTitle}>No listings found</p>
          <p className={styles.emptyText}>
            {activeTag === "all"
              ? "Nothing is listed right now. Check back soon."
              : `No listings match the "${activeTag}" tag.`}
          </p>
        </div>
      ) : (
        <div className={styles.masonryGrid}>
          {filteredProducts.map((product, index) => (
            <div key={product.id} className={styles.masonryItem}>
              <ProductCard
                product={product}
                onQuickView={setQuickViewProduct}
                preload={index < 3}
              />
            </div>
          ))}
        </div>
      )}

      <QuickViewModal
        key={quickViewProduct?.slug || "closed"}
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </section>
  );
}
