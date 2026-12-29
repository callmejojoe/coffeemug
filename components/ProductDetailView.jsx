"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { stockLimit } from "@/lib/cart-items";
import { isUnlimitedStock } from "@/lib/constants";
import { normalizeProductImages } from "@/lib/images";
import { formatMoney } from "@/lib/money";
import { saveLastOrder } from "@/lib/order-memory";
import { shareProduct } from "@/lib/share";
import { useTrackView } from "@/lib/track";
import { useAddToCart } from "@/lib/use-add-to-cart";
import { useChoice } from "@/lib/use-choice";
import { itemKey, priceLabel } from "@/lib/variants";
import {
  AlertCircleIcon,
  CheckIcon,
  MessageCircleIcon,
  MinusIcon,
  PlusIcon,
  ShareIcon,
} from "./Icons";
import OrderDialog from "./OrderDialog";
import OrderNotice from "./OrderNotice";
import ProductCard from "./ProductCard";
import ProductGallery from "./ProductGallery";
import QuickViewModal from "./QuickViewModal";
import { useSettings } from "./SettingsProvider";
import VariantPicker from "./VariantPicker";
import styles from "./ProductDetailView.module.css";

export default function ProductDetailView({
  product,
  relatedProducts = [],
  preview = false,
}) {
  const [chosenQty, setQty] = useState(1);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const relatedHeadingId = useId();
  const { storeName, acceptsWhatsapp } = useSettings();
  const [placedOrder, setPlacedOrder] = useState(null);
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  useTrackView(preview ? null : product.slug);

  const images = normalizeProductImages(product.images, product.title);
  const { item, needsChoice, setVariantId } = useChoice(product);
  const stockNum = Number(item.stock);
  const isSold = product.status === "sold";
  const cannotBuy = isSold || stockNum <= 0;
  const { items: cartItems } = useCart();
  const cart = useAddToCart({ ...item, images }, preview);
  const qtyInCart = preview
    ? 0
    : cartItems.find((line) => itemKey(line) === itemKey(item))?.qty || 0;
  const qtyLeft = stockLimit(stockNum) - qtyInCart;
  const maxQty = Math.max(1, qtyLeft);
  const qty = Math.min(chosenQty, maxQty);
  const isAllInCart = !cannotBuy && qtyLeft <= 0;

  // Surround the expanded card on wide screens when at least 2 related items exist
  const hasSideRails = relatedProducts.length >= 2;
  const leftRail = hasSideRails ? relatedProducts.slice(0, 1) : [];
  const rightRail = hasSideRails ? relatedProducts.slice(1, 2) : [];
  const bottomMasonry = hasSideRails
    ? relatedProducts.slice(2)
    : relatedProducts;

  return (
    <div className={styles.stage}>
      <div
        className={`${styles.surroundGrid} ${
          hasSideRails ? styles.surroundGridWithRails : ""
        }`}
      >
        <section className={styles.expandedCard} aria-label={product.title}>
          <div className={styles.galleryCol}>
            <ProductGallery
              images={images}
              title={product.title}
              sizes="(max-width: 760px) 92vw, 480px"
              preload
            />
          </div>

          <div className={styles.infoCol}>
            <span className={styles.eyebrow}>
              <span className={styles.accentDot} aria-hidden="true" />
              {storeName} Listing
            </span>

            <h1 className={styles.title}>{product.title}</h1>

            <div className={styles.metaRow}>
              <span className={styles.price}>
                {needsChoice ? priceLabel(product) : formatMoney(item.priceMinor)}
              </span>
              {isSold || !isUnlimitedStock(stockNum) ? (
                <span className={styles.stock}>
                  <span className={styles.accentDot} aria-hidden="true" />
                  {isSold
                    ? "Sold"
                    : cannotBuy
                      ? "Out of stock"
                      : `${stockNum} in stock`}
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
              <ul className={styles.tags} aria-label="Tags">
                {product.tags.map((tag) => (
                  <li key={tag}>
                    <Link
                      href={
                        preview
                          ? "#"
                          : `/?tag=${encodeURIComponent(tag)}#catalog`
                      }
                      className={styles.tag}
                      onClick={(event) => {
                        if (preview) event.preventDefault();
                      }}
                    >
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}

            <VariantPicker
              product={product}
              value={item.variantId}
              onChange={setVariantId}
              disabled={isSold}
            />

            <div className={styles.qtyRow}>
              <span className={styles.qtyLabel}>Quantity</span>
              <div className={styles.stepper}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  disabled={qty <= 1 || cannotBuy}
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
                  onClick={() => setQty(Math.min(maxQty, qty + 1))}
                  disabled={qty >= maxQty || cannotBuy}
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
                  cart.state === "added" ? styles.secondaryBtnAdded : ""
                }`}
                onClick={() => cart.add(qty)}
                disabled={cannotBuy || needsChoice || isAllInCart}
              >
                {cart.state === "idle" ? (
                  <PlusIcon size={18} />
                ) : cart.state === "added" ? (
                  <CheckIcon size={18} />
                ) : (
                  <AlertCircleIcon size={18} />
                )}
                <span>
                  {cannotBuy
                    ? "Sold out"
                    : needsChoice
                      ? "Choose an option"
                      : isAllInCart && cart.state === "idle"
                      ? `All ${stockNum} in your cart`
                      : cart.label}
                </span>
              </button>

              <button
                type="button"
                className={styles.primaryBtn}
                disabled={cannotBuy || needsChoice}
                onClick={() => {
                  if (!preview) setIsOrderOpen(true);
                }}
              >
                <MessageCircleIcon size={18} />
                <span>{cannotBuy ? "Unavailable" : "Order now"}</span>
              </button>
            </div>

            <div className={styles.moreActions}>
              {acceptsWhatsapp ? (
                <a
                  href={`/api/ask/${encodeURIComponent(product.slug)}`}
                  target="_blank"
                  rel="nofollow noopener"
                  className={styles.textBtn}
                  onClick={(event) => {
                    if (preview) event.preventDefault();
                  }}
                >
                  <MessageCircleIcon size={16} />
                  <span>Ask about this item</span>
                </a>
              ) : null}
              <button
                type="button"
                className={styles.textBtn}
                onClick={() => {
                  if (!preview) shareProduct(product);
                }}
              >
                <ShareIcon size={16} />
                <span>Share</span>
              </button>
            </div>

            <OrderNotice order={placedOrder} />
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
        ) : null}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        preview={preview}
      />

      {isOrderOpen ? (
        <OrderDialog
          items={[{ ...item, qty }]}
          onPlaced={(order) => {
            // Nothing left the cart, so there is nothing to restore.
            saveLastOrder({ ...order, items: [] });
            setPlacedOrder(order);
            setIsOrderOpen(false);
          }}
          onClose={() => setIsOrderOpen(false)}
        />
      ) : null}
    </div>
  );
}
