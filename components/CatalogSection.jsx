"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "./Icons";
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
  const [scrollState, setScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  });
  const tagRailRef = useRef(null);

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

  const updateScrollState = useCallback(() => {
    const rail = tagRailRef.current;
    if (!rail) return;
    const maxScroll = rail.scrollWidth - rail.clientWidth;
    const canScrollLeft = rail.scrollLeft > 2;
    const canScrollRight = maxScroll > 2 && rail.scrollLeft < maxScroll - 2;
    setScrollState((prev) =>
      prev.canScrollLeft === canScrollLeft &&
      prev.canScrollRight === canScrollRight
        ? prev
        : { canScrollLeft, canScrollRight }
    );
  }, []);

  useEffect(() => {
    const rail = tagRailRef.current;
    if (!rail) return;

    let active = true;
    const frame = window.requestAnimationFrame(() => {
      if (active) updateScrollState();
    });

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        if (active) updateScrollState();
      });
      observer.observe(rail);
    }

    const onResize = () => {
      if (active) updateScrollState();
    };
    window.addEventListener("resize", onResize);

    document.fonts?.ready
      ?.then(() => {
        if (active) updateScrollState();
      })
      .catch(() => {});

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [allTags, updateScrollState]);

  function scrollRail(direction) {
    const rail = tagRailRef.current;
    if (!rail) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const step = Math.max(180, Math.round(rail.clientWidth * 0.6));
    rail.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  function handleSelectTag(tag, event) {
    setActiveTag(tag);
    const rail = tagRailRef.current;
    const btn = event.currentTarget;
    if (!rail || !btn || rail.scrollWidth <= rail.clientWidth) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    btn.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }

  const fadeClass =
    scrollState.canScrollLeft && scrollState.canScrollRight
      ? styles.tagRailFadeBoth
      : scrollState.canScrollLeft
        ? styles.tagRailFadeLeft
        : scrollState.canScrollRight
          ? styles.tagRailFadeRight
          : "";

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
        <div className={styles.tagBar}>
          <div
            ref={tagRailRef}
            className={`${styles.tagRail} ${fadeClass}`}
            role="group"
            aria-label="Filter listings by tag"
            onScroll={updateScrollState}
          >
            <button
              type="button"
              className={`${styles.tagBtn} ${
                activeTag === "all" ? styles.tagBtnActive : ""
              }`}
              aria-pressed={activeTag === "all"}
              onClick={(event) => handleSelectTag("all", event)}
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
                  onClick={(event) => handleSelectTag(tag, event)}
                >
                  {isActive ? (
                    <span className={styles.accentDot} aria-hidden="true" />
                  ) : null}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>

          {scrollState.canScrollLeft ? (
            <button
              type="button"
              className={`${styles.railArrow} ${styles.railArrowLeft}`}
              onClick={() => scrollRail(-1)}
              aria-label="Scroll tags left"
            >
              <ArrowLeftIcon size={16} />
            </button>
          ) : null}

          {scrollState.canScrollRight ? (
            <button
              type="button"
              className={`${styles.railArrow} ${styles.railArrowRight}`}
              onClick={() => scrollRail(1)}
              aria-label="Scroll tags right"
            >
              <ArrowRightIcon size={16} />
            </button>
          ) : null}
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
