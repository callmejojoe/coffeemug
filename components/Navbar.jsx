"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { itemKey, itemName } from "@/lib/variants";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  ExternalLinkIcon,
  ShoppingBagIcon,
  TrashIcon,
} from "./Icons";
import BrandName from "./BrandName";
import ProductImage from "./ProductImage";
import { useSettings } from "./SettingsProvider";
import StoreLogo from "./StoreLogo";
import ThemeToggle from "./ThemeToggle";
import styles from "./Navbar.module.css";

export default function Navbar({ variant = "home" }) {
  const { items, isReady, totalCount, removeItem, syncItems } = useCart();
  const { storeName, tagline, websiteUrl, contactUrl } = useSettings();
  const [cartOpen, setCartOpen] = useState(false);
  const [reconcileMap, setReconcileMap] = useState({});
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setCartOpen(false);
    };
    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setCartOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [cartOpen]);

  const keySignature = useMemo(
    () => items.map(itemKey).join("|"),
    [items]
  );

  useEffect(() => {
    if (!cartOpen || !isReady || items.length === 0) return;

    let cancelled = false;
    const controller = new AbortController();

    async function verifyPopoverCart() {
      try {
        const res = await fetch("/api/cart/reconcile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map(({ slug, variantId, qty }) => ({
              slug,
              variantId,
              qty,
            })),
          }),
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        const nextMap = {};
        for (const entry of data.items || []) {
          nextMap[itemKey(entry)] = entry;
        }
        setReconcileMap(nextMap);
        syncItems(data.items || []);
      } catch {
        // Keep local cart preview if offline
      }
    }

    verifyPopoverCart();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartOpen, isReady, keySignature]);

  const activeSubtotalMinor = useMemo(
    () =>
      items.reduce((sum, item) => {
        const status = reconcileMap[itemKey(item)]?.status;
        if (status && status !== "available") return sum;
        return sum + (item.priceMinor || 0) * (item.qty || 0);
      }, 0),
    [items, reconcileMap]
  );

  const showCartControl = variant !== "cart";

  return (
    <header className={styles.wrapper}>
      <nav className={styles.bar} aria-label="Primary navigation">
        <Link href="/" className={styles.brandLink}>
          <span className={styles.avatar} aria-hidden="true">
            <StoreLogo />
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>
              <BrandName name={storeName} />
            </span>
            {tagline ? (
              <span className={styles.brandSub}>{tagline}</span>
            ) : null}
          </span>
        </Link>

        <div className={styles.navActions}>
          {variant === "home" ? (
            <>
              {websiteUrl ? (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.navLink}
                >
                  <span>Home</span>
                  <ExternalLinkIcon size={14} />
                </a>
              ) : null}
              {contactUrl ? (
                <a
                  href={contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.navLink}
                >
                  <span>Connect</span>
                  <ExternalLinkIcon size={14} />
                </a>
              ) : null}
            </>
          ) : (
            <Link href="/" className={styles.navLink}>
              <ArrowLeftIcon size={16} />
              <span>Store</span>
            </Link>
          )}

          <ThemeToggle />

          {showCartControl ? (
            <div ref={wrapRef} className={styles.cartWrap}>
              <button
                type="button"
                className={styles.cartBtn}
                aria-expanded={cartOpen}
                aria-haspopup="dialog"
                aria-label={`Cart, ${totalCount} ${totalCount === 1 ? "item" : "items"}`}
                onClick={() => setCartOpen((prev) => !prev)}
              >
                <ShoppingBagIcon size={18} />
                <span className={styles.cartLabel}>Cart</span>
                <span className={styles.countBadge}>
                  {isReady ? totalCount : "·"}
                </span>
              </button>

              {cartOpen ? (
                <div
                  className={styles.popover}
                  role="dialog"
                  aria-label="Cart preview"
                >
                  <div className={styles.popoverHeader}>
                    <span className={styles.popoverTitle}>
                      Your Cart ({totalCount})
                    </span>
                    <button
                      type="button"
                      className={styles.closeBtn}
                      onClick={() => setCartOpen(false)}
                      aria-label="Close cart preview"
                    >
                      <CloseIcon size={18} />
                    </button>
                  </div>

                  <div className={styles.popoverWell}>
                    {!isReady ? (
                      <p className={styles.popoverEmpty}>Loading cart...</p>
                    ) : items.length === 0 ? (
                      <p className={styles.popoverEmpty}>
                        No items added yet.
                      </p>
                    ) : (
                      items.map((item) => {
                        const status = reconcileMap[itemKey(item)]?.status;
                        const name = itemName(item);
                        const isRemovedOrSold = status && status !== "available";

                        return (
                          <div
                            key={itemKey(item)}
                            className={`${styles.popoverItem} ${
                              isRemovedOrSold ? styles.popoverItemMuted : ""
                            }`}
                          >
                            <div className={styles.popoverThumb}>
                              <ProductImage
                                src={status === "deleted" ? "" : item.image}
                                alt={name}
                                fill
                                sizes="44px"
                                className={styles.popoverThumbFrame}
                              />
                            </div>
                            <div className={styles.popoverItemInfo}>
                              {isRemovedOrSold ? (
                                <span className={styles.popoverItemTitleMuted}>
                                  {name}
                                </span>
                              ) : (
                                <Link
                                  href={`/products/${item.slug}`}
                                  className={styles.popoverItemTitle}
                                  onClick={() => setCartOpen(false)}
                                >
                                  {name}
                                </Link>
                              )}
                              <span className={styles.popoverItemMeta}>
                                {status === "deleted"
                                  ? "Listing removed"
                                  : status === "unavailable"
                                    ? "Sold out / unavailable"
                                    : status === "changed"
                                      ? "Options changed"
                                    : `${item.qty} × ${formatMoney(
                                        item.priceMinor
                                      )}`}
                              </span>
                            </div>
                            <button
                              type="button"
                              className={styles.removeBtn}
                              onClick={() => removeItem(itemKey(item))}
                              aria-label={`Remove ${name} from cart`}
                            >
                              <TrashIcon size={15} />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className={styles.popoverFooter}>
                    {items.length > 0 ? (
                      <div className={styles.subtotalRow}>
                        <span>Subtotal</span>
                        <span>{formatMoney(activeSubtotalMinor)}</span>
                      </div>
                    ) : null}
                    <Link
                      href="/cart"
                      className={styles.primaryBtn}
                      onClick={() => setCartOpen(false)}
                    >
                      <span>Open Cart</span>
                      <ArrowRightIcon size={18} />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </nav>
    </header>
  );
}
