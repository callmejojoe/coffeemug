"use client";

import { useId, useState } from "react";
import { addToCart } from "@/lib/cart";
import { normalizeProductImages } from "@/lib/images";
import { formatMoney } from "@/lib/money";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  MessageCircleIcon,
  MinusIcon,
  PlusIcon,
} from "./Icons";
import ProductCard from "./ProductCard";
import ProductImage from "./ProductImage";
import QuickViewModal from "./QuickViewModal";
import styles from "./ProductDetailView.module.css";

export default function ProductDetailView({
  product,
  relatedProducts = [],
  preview = false,
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [cartState, setCartState] = useState("idle");
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const relatedHeadingId = useId();

  const images = normalizeProductImages(product.images, product.title);
  const totalImages = images.length;
  const safeIndex =
    totalImages > 0 ? Math.min(activeImageIndex, totalImages - 1) : 0;
  const activeImage = images[safeIndex];
  const stockNum = Number(product.stock);
  const isOutOfStock = stockNum <= 0;
  const showStock = stockNum < 200000;
  const maxQty = Math.max(1, stockNum || 1);

  // Surround the expanded card on wide screens when at least 2 related items exist
  const hasSideRails = relatedProducts.length >= 2;
  const leftRail = hasSideRails ? relatedProducts.slice(0, 1) : [];
  const rightRail = hasSideRails ? relatedProducts.slice(1, 2) : [];
  const bottomMasonry = hasSideRails
    ? relatedProducts.slice(2)
    : relatedProducts;

  function handleAddToCart() {
    if (cartState === "adding" || isOutOfStock) return;
    setCartState("adding");
    if (!preview) {
      addToCart({ ...product, images }, qty);
    }

    window.setTimeout(() => {
      setCartState("added");
      window.setTimeout(() => setCartState("idle"), 1500);
    }, 180);
  }

  function goPrevImage() {
    setActiveImageIndex((prev) => (prev - 1 + totalImages) % totalImages);
  }

  function goNextImage() {
    setActiveImageIndex((prev) => (prev + 1) % totalImages);
  }

  const whatsappUrl = buildWhatsAppOrderUrl([
    {
      title: product.title,
      priceMinor: product.priceMinor,
      currency: product.currency,
      qty,
    },
  ]);

  return (
    <div className={styles.stage}>
      <div
        className={`${styles.surroundGrid} ${
          hasSideRails ? styles.surroundGridWithRails : ""
        }`}
      >
        <section className={styles.expandedCard} aria-label={product.title}>
          <div className={styles.galleryCol}>
            <ProductImage
              src={activeImage?.url}
              alt={activeImage?.alt || product.title}
              sizes="(max-width: 760px) 92vw, 480px"
              preload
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
                      onClick={goPrevImage}
                      aria-label="Previous image"
                    >
                      <ArrowLeftIcon size={16} />
                    </button>
                    <button
                      type="button"
                      className={styles.galleryArrowBtn}
                      onClick={goNextImage}
                      aria-label="Next image"
                    >
                      <ArrowRightIcon size={16} />
                    </button>
                  </div>
                </div>

                <div
                  className={styles.thumbRow}
                  role="group"
                  aria-label="Product images"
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
                        sizes="64px"
                        className={styles.thumbFrame}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className={styles.infoCol}>
            <span className={styles.eyebrow}>
              <span className={styles.accentDot} aria-hidden="true" />
              CoffeeMug Listing
            </span>

            <h1 className={styles.title}>{product.title}</h1>

            <div className={styles.metaRow}>
              <span className={styles.price}>
                {formatMoney(product.priceMinor, product.currency)}
              </span>
              {showStock ? (
                <span className={styles.stock}>
                  <span className={styles.accentDot} aria-hidden="true" />
                  {isOutOfStock ? "Out of stock" : `${product.stock} in stock`}
                </span>
              ) : null}
            </div>

            <div className={styles.descriptionWell}>
              <p className={styles.description}>
                {product.description ||
                  "Available for direct order via WhatsApp or saved to your device cart."}
              </p>
            </div>

            {product.tags?.length ? (
              <span className={styles.srOnly}>
                Tags: {product.tags.join(", ")}
              </span>
            ) : null}

            <div className={styles.qtyRow}>
              <span className={styles.qtyLabel}>Quantity</span>
              <div className={styles.stepper}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                  disabled={qty <= 1 || isOutOfStock}
                  aria-label="Decrease quantity"
                >
                  <MinusIcon size={16} />
                </button>
                <span className={styles.qtyValue} aria-live="polite">
                  {qty}
                </span>
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() => setQty((prev) => Math.min(maxQty, prev + 1))}
                  disabled={qty >= maxQty || isOutOfStock}
                  aria-label="Increase quantity"
                >
                  <PlusIcon size={16} />
                </button>
              </div>
            </div>

            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.secondaryBtn} ${
                  cartState === "added" ? styles.secondaryBtnAdded : ""
                }`}
                onClick={handleAddToCart}
                disabled={cartState === "adding" || isOutOfStock}
              >
                {cartState === "adding" ? (
                  <>
                    <span className={styles.spinner} aria-hidden="true" />
                    <span>Adding...</span>
                  </>
                ) : cartState === "added" ? (
                  <>
                    <CheckIcon size={18} />
                    <span>Added to cart</span>
                  </>
                ) : (
                  <>
                    <PlusIcon size={18} />
                    <span>{isOutOfStock ? "Sold out" : "Add to cart"}</span>
                  </>
                )}
              </button>

              {isOutOfStock || preview ? (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  disabled={isOutOfStock}
                  onClick={(event) => {
                    if (preview) event.preventDefault();
                  }}
                >
                  <MessageCircleIcon size={18} />
                  <span>{isOutOfStock ? "Unavailable" : "Order now"}</span>
                </button>
              ) : (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.primaryBtn}
                >
                  <MessageCircleIcon size={18} />
                  <span>Order now</span>
                </a>
              )}
            </div>
          </div>
        </section>

        {relatedProducts.length > 0 ? (
          <section
            className={styles.relatedSection}
            aria-labelledby={relatedHeadingId}
          >
            <div className={styles.relatedHeader}>
              <h2 id={relatedHeadingId} className={styles.relatedTitle}>
                More like this
              </h2>
              <span className={styles.relatedCount}>
                {relatedProducts.length} related
              </span>
            </div>

            <div className={styles.masonry}>
              {leftRail.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.masonryItem} ${styles.railItemLeft}`}
                >
                  <ProductCard
                    product={item}
                    onQuickView={setQuickViewProduct}
                    preview={preview}
                  />
                </div>
              ))}

              {rightRail.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.masonryItem} ${styles.railItemRight}`}
                >
                  <ProductCard
                    product={item}
                    onQuickView={setQuickViewProduct}
                    preview={preview}
                  />
                </div>
              ))}

              {bottomMasonry.length > 0 ? (
                <div className={styles.bottomMasonryWrap}>
                  {bottomMasonry.map((item) => (
                    <div key={item.id} className={styles.masonryItem}>
                      <ProductCard
                        product={item}
                        onQuickView={setQuickViewProduct}
                        preview={preview}
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ) : !preview ? (
          <div className={styles.emptyRelatedWell}>
            <p className={styles.emptyRelatedText}>
              More related listings will surround this card as new items are added
              to the catalog.
            </p>
          </div>
        ) : null}
      </div>

      <QuickViewModal
        key={quickViewProduct?.slug || "closed"}
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        preview={preview}
      />
    </div>
  );
}
