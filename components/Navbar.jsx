"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  ExternalLinkIcon,
  MugIcon,
  ShoppingBagIcon,
  TrashIcon,
} from "./Icons";
import ProductImage from "./ProductImage";
import styles from "./Navbar.module.css";

export default function Navbar({ variant = "home" }) {
  const { items, isReady, totalCount, totalMinor, removeItem } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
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

  const showCartControl = variant !== "cart";

  return (
    <header className={styles.wrapper}>
      <nav className={styles.bar} aria-label="Primary navigation">
        <Link href="/" className={styles.brandLink}>
          <span className={styles.avatar} aria-hidden="true">
            <MugIcon size={22} />
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>
              <span className={styles.brandOutline}>Coffee</span>Mug
            </span>
            <span className={styles.brandSub}>by Coffeex86</span>
          </span>
        </Link>

        <div className={styles.navActions}>
          {variant === "home" ? (
            <>
              <a
                href="https://coffeex86.netlify.app"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.navLink}
              >
                <span>Home</span>
                <ExternalLinkIcon size={14} />
              </a>
              <a
                href="https://coffeex86.netlify.app/pages/contact"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.navLink}
              >
                <span>Connect</span>
                <ExternalLinkIcon size={14} />
              </a>
            </>
          ) : (
            <Link href="/" className={styles.navLink}>
              <ArrowLeftIcon size={16} />
              <span>Store</span>
            </Link>
          )}

          {showCartControl ? (
            <div ref={wrapRef} className={styles.cartWrap}>
              <button
                type="button"
                className={styles.cartBtn}
                aria-expanded={cartOpen}
                aria-haspopup="dialog"
                onClick={() => setCartOpen((prev) => !prev)}
              >
                <ShoppingBagIcon size={18} />
                <span>Cart</span>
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
                      items.map((item) => (
                        <div key={item.slug} className={styles.popoverItem}>
                          <div className={styles.popoverThumb}>
                            <ProductImage
                              src={item.image}
                              alt={item.title}
                              fill
                              sizes="44px"
                              className={styles.popoverThumbFrame}
                            />
                          </div>
                          <div className={styles.popoverItemInfo}>
                            <Link
                              href={`/products/${item.slug}`}
                              className={styles.popoverItemTitle}
                              onClick={() => setCartOpen(false)}
                            >
                              {item.title}
                            </Link>
                            <span className={styles.popoverItemMeta}>
                              {item.qty} ×{" "}
                              {formatMoney(item.priceMinor, item.currency)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className={styles.removeBtn}
                            onClick={() => removeItem(item.slug)}
                            aria-label={`Remove ${item.title} from cart`}
                          >
                            <TrashIcon size={15} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <div className={styles.popoverFooter}>
                    {items.length > 0 ? (
                      <div className={styles.subtotalRow}>
                        <span>Subtotal</span>
                        <span>
                          {formatMoney(
                            totalMinor,
                            items[0]?.currency || "NGN"
                          )}
                        </span>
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
