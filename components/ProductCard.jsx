"use client";

import Link from "next/link";
import { isUnlimitedStock } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";
import { useAddToCart } from "@/lib/use-add-to-cart";
import { priceLabel } from "@/lib/variants";
import { AlertCircleIcon, CheckIcon, EyeIcon, PlusIcon } from "./Icons";
import ProductImage from "./ProductImage";
import styles from "./ProductCard.module.css";

export default function ProductCard({
  product,
  onQuickView,
  preload = false,
  preview = false,
}) {
  const images = normalizeProductImages(product.images, product.title);
  const primaryImage = images[0];
  const showStock = !isUnlimitedStock(product.stock);
  const cart = useAddToCart({ ...product, images }, preview);
  const hasOptions = product.variants?.length > 0;
  const cartLabel = hasOptions ? "Choose option" : cart.label;

  function handleAddToCart(event) {
    event.preventDefault();
    event.stopPropagation();
    cart.add();
  }

  function handleQuickView(event) {
    event.preventDefault();
    event.stopPropagation();
    onQuickView?.(product);
  }

  return (
    <div className={styles.cardContainer}>
      <article
        id={`piece-${product.slug}`}
        className={styles.card}
        data-tags={(product.tags || []).join(",")}
      >
        <div className={styles.mediaWrap}>
          <ProductImage
            src={primaryImage?.url}
            alt={primaryImage?.alt || product.title}
            sizes="(max-width: 960px) 46vw, 360px"
            preload={preload}
          />
        </div>

        <div className={styles.body}>
          <h3 className={styles.title}>
            <Link
              href={preview ? "#" : `/products/${product.slug}`}
              prefetch={!preview}
              className={styles.cardLink}
              onClick={(event) => {
                if (preview) event.preventDefault();
              }}
            >
              {product.title}
            </Link>
          </h3>

          <div className={styles.metaRow}>
            <span className={styles.price}>
              {priceLabel(product)}
            </span>
            {showStock ? (
              <span className={styles.stock}>
                <span className={styles.accentDot} aria-hidden="true" />
                {product.stock} in stock
              </span>
            ) : null}
          </div>

          {product.description ? (
            <p className={styles.description}>{product.description}</p>
          ) : null}

          {product.tags?.length ? (
            <span className={styles.srOnly}>
              Tags: {product.tags.join(", ")}
            </span>
          ) : null}
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={handleQuickView}
            aria-label={`Quick view ${product.title}`}
            data-tooltip="Quick view"
          >
            <EyeIcon size={16} />
            <span className={styles.actionLabel}>Quick view</span>
          </button>

          <button
            type="button"
            className={`${styles.actionBtn} ${
              cart.state === "added" ? styles.actionBtnAdded : ""
            }`}
            onClick={hasOptions ? handleQuickView : handleAddToCart}
            aria-label={`${cartLabel}: ${product.title}`}
            data-tooltip={cartLabel}
          >
            {cart.state === "idle" ? (
              <PlusIcon size={16} />
            ) : cart.state === "added" ? (
              <CheckIcon size={16} />
            ) : (
              <AlertCircleIcon size={16} />
            )}
            <span className={styles.actionLabel}>{cartLabel}</span>
          </button>
        </div>
      </article>
    </div>
  );
}
