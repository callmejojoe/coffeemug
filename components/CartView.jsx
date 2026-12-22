"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import {
  ArrowLeftIcon,
  MessageCircleIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
} from "./Icons";
import ProductImage from "./ProductImage";
import styles from "./CartView.module.css";

export default function CartView() {
  const {
    items,
    isReady,
    totalCount,
    totalMinor,
    updateQty,
    removeItem,
    clear,
  } = useCart();

  const currency = items[0]?.currency || "NGN";
  const whatsappUrl = buildWhatsAppOrderUrl(items);

  return (
    <div className={styles.layout}>
      <section className={styles.headerCard} aria-label="Cart overview">
        <div className={styles.headerCopy}>
          <h1 className={styles.title}>Your Cart</h1>
          <p className={styles.subtitle}>
            Saved locally on your device. Send your list straight to WhatsApp
            when ready.
          </p>
        </div>

        <span className={styles.countPill}>
          <span className={styles.accentDot} aria-hidden="true" />
          <span>
            {isReady
              ? `${totalCount} ${totalCount === 1 ? "item" : "items"}`
              : "Loading..."}
          </span>
        </span>
      </section>

      {!isReady ? (
        <div className={styles.itemsCol} aria-busy="true" aria-label="Loading cart">
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonBar} style={{ width: "45%" }} />
            <div className={styles.skeletonBar} style={{ width: "75%" }} />
          </div>
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonBar} style={{ width: "55%" }} />
            <div className={styles.skeletonBar} style={{ width: "65%" }} />
          </div>
        </div>
      ) : items.length === 0 ? (
        <section className={styles.emptyCard} aria-label="Empty cart">
          <div className={styles.emptyWell}>
            <h2 className={styles.emptyTitle}>Your cart is empty</h2>
            <p className={styles.emptyText}>
              Add items or services from the CoffeeMug storefront and they will
              appear here.
            </p>
          </div>

          <Link href="/" className={styles.primaryBtn}>
            <ArrowLeftIcon size={18} />
            <span>Browse CoffeeMug</span>
          </Link>
        </section>
      ) : (
        <div className={styles.grid}>
          <section className={styles.itemsCol} aria-label="Cart items">
            {items.map((item) => (
              <article key={item.slug} className={styles.itemCard}>
                <div className={styles.itemMain}>
                  <div className={styles.thumb}>
                    <ProductImage
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="76px"
                    />
                  </div>

                  <div className={styles.itemInfo}>
                    <Link
                      href={`/products/${item.slug}`}
                      className={styles.itemTitle}
                    >
                      {item.title}
                    </Link>
                    <span className={styles.itemUnit}>
                      {formatMoney(item.priceMinor, item.currency)} each
                    </span>
                  </div>
                </div>

                <div className={styles.itemControls}>
                  <div className={styles.stepper}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => updateQty(item.slug, item.qty - 1)}
                      aria-label={`Decrease quantity of ${item.title}`}
                    >
                      <MinusIcon size={16} />
                    </button>
                    <span className={styles.qtyValue}>{item.qty}</span>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => updateQty(item.slug, item.qty + 1)}
                      aria-label={`Increase quantity of ${item.title}`}
                    >
                      <PlusIcon size={16} />
                    </button>
                  </div>

                  <span className={styles.lineTotal}>
                    {formatMoney(
                      (item.priceMinor || 0) * (item.qty || 1),
                      item.currency
                    )}
                  </span>

                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => removeItem(item.slug)}
                    aria-label={`Remove ${item.title}`}
                  >
                    <TrashIcon size={16} />
                  </button>
                </div>
              </article>
            ))}
          </section>

          <aside className={styles.summaryCard} aria-label="Order summary">
            <h2 className={styles.summaryTitle}>Order Summary</h2>

            <div className={styles.summaryWell}>
              <div className={styles.summaryRow}>
                <span>Items</span>
                <span>{totalCount}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Handoff</span>
                <span>WhatsApp</span>
              </div>
              <div className={styles.summaryTotal}>
                <span>Total</span>
                <span>{formatMoney(totalMinor, currency)}</span>
              </div>
            </div>

            <div className={styles.summaryActions}>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.primaryBtn}
              >
                <MessageCircleIcon size={18} />
                <span>Order now</span>
              </a>

              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={clear}
              >
                <TrashIcon size={16} />
                <span>Clear cart</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
