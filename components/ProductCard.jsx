"use client";

import { useState } from "react";
import Link from "next/link";
import { addToCart } from "@/lib/cart";
import { normalizeProductImages } from "@/lib/images";
import { formatMoney } from "@/lib/money";
import { CheckIcon, EyeIcon, PlusIcon } from "./Icons";
import ProductImage from "./ProductImage";
import styles from "./ProductCard.module.css";

export default function ProductCard({
  product,
  onQuickView,
  preload = false,
  preview = false,
}) {
  const [cartState, setCartState] = useState("idle"); // 'idle' | 'adding' | 'added'
  const images = normalizeProductImages(product.images, product.title);
  const primaryImage = images[0];
  const showStock = Number(product.stock) < 200000;

  function handleAddToCart(event) {
    event.preventDefault();
    event.stopPropagation();
    if (cartState === "adding") return;

    setCartState("adding");
    if (!preview) {
      addToCart({ ...product, images }, 1);
    }

    window.setTimeout(() => {
      setCartState("added");
      window.setTimeout(() => {
        setCartState("idle");
      }, 1400);
    }, 180);
  }

  function handleQuickView(event) {
    event.preventDefault();
    event.stopPropagation();
    onQuickView?.(product);
  }

  return (
    <article
      id={`piece-${product.slug}`}
      className={styles.card}
      data-tags={(product.tags || []).join(",")}
    >
      <div className={styles.mediaWrap}>
        <ProductImage
          src={primaryImage?.url}
          alt={primaryImage?.alt || product.title}
          sizes="(max-width: 640px) 92vw, (max-width: 960px) 46vw, 360px"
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
            {formatMoney(product.priceMinor, product.currency)}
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
        >
          <EyeIcon size={16} />
          <span>Quick view</span>
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${
            cartState === "added" ? styles.actionBtnAdded : ""
          }`}
          onClick={handleAddToCart}
          disabled={cartState === "adding"}
        >
          {cartState === "adding" ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              <span>Adding</span>
            </>
          ) : cartState === "added" ? (
            <>
              <CheckIcon size={16} />
              <span>Added</span>
            </>
          ) : (
            <>
              <PlusIcon size={16} />
              <span>Add to cart</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
