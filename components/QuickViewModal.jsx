"use client";

import Link from "next/link";
import { isUnlimitedStock } from "@/lib/constants";
import { leaveDialogs } from "@/lib/dialog-history";
import { normalizeProductImages } from "@/lib/images";
import { formatMoney } from "@/lib/money";
import { useTrackView } from "@/lib/track";
import { useAddToCart } from "@/lib/use-add-to-cart";
import { useChoice } from "@/lib/use-choice";
import { priceLabel } from "@/lib/variants";
import Dialog from "./Dialog";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  PlusIcon,
} from "./Icons";
import ProductGallery from "./ProductGallery";
import VariantPicker from "./VariantPicker";
import styles from "./QuickViewModal.module.css";

function QuickView({ product, onClose, preview }) {
  useTrackView(preview ? null : product.slug);
  const images = normalizeProductImages(product.images, product.title);
  const { item, needsChoice, setVariantId } = useChoice(product);
  const cart = useAddToCart({ ...item, images }, preview);
  const showStock = !isUnlimitedStock(item.stock);

  return (
    <Dialog
      onClose={onClose}
      className={styles.modal}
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
        <ProductGallery
          images={images}
          title={product.title}
          sizes="(max-width: 640px) 90vw, 340px"
          arrowKeys
        />

        <div className={styles.detailsCol}>
          <h3 id="quick-view-title" className={styles.title}>
            {product.title}
          </h3>

          <div className={styles.metaRow}>
            <span className={styles.price}>
              {needsChoice ? priceLabel(product) : formatMoney(item.priceMinor)}
            </span>
            {showStock ? (
              <span className={styles.stock}>
                <span className={styles.accentDot} aria-hidden="true" />
                {item.stock} in stock
              </span>
            ) : null}
          </div>

          <div className={styles.descriptionWell}>
            <p className={styles.description}>
              {product.description ||
                "Available now. Open the full page for related pieces and direct WhatsApp ordering."}
            </p>
          </div>

          <VariantPicker
            product={product}
            value={item.variantId}
            onChange={setVariantId}
          />

          <div className={styles.actions}>
            <button
              type="button"
              className={`${styles.secondaryBtn} ${
                cart.state === "added" ? styles.secondaryBtnAdded : ""
              }`}
              onClick={() => cart.add()}
              disabled={needsChoice || item.stock <= 0}
            >
              {cart.state === "idle" ? (
                <PlusIcon size={18} />
              ) : cart.state === "added" ? (
                <CheckIcon size={18} />
              ) : (
                <AlertCircleIcon size={18} />
              )}
              <span>{needsChoice ? "Choose an option" : cart.label}</span>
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
                replace // takes over the dialog's history entry
                onClick={() => {
                  leaveDialogs();
                  onClose();
                }}
              >
                <span>Open product page</span>
                <ArrowRightIcon size={18} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

// Open whenever it is given a product.
export default function QuickViewModal({ product, onClose, preview = false }) {
  if (!product) return null;
  return (
    <QuickView
      key={product.slug}
      product={product}
      onClose={onClose}
      preview={preview}
    />
  );
}
