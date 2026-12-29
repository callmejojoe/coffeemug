"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { restoreCart, useCart } from "@/lib/cart";
import { cartTotalMinor } from "@/lib/cart-items";
import { formatMoney } from "@/lib/money";
import { isUnlimitedStock } from "@/lib/constants";
import { saveLastOrder, useLastOrder } from "@/lib/order-memory";
import { itemKey, itemName } from "@/lib/variants";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  MessageCircleIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
} from "./Icons";
import OrderDialog from "./OrderDialog";
import OrderNotice from "./OrderNotice";
import ProductImage from "./ProductImage";
import { useSettings } from "./SettingsProvider";
import styles from "./CartView.module.css";

export default function CartView() {
  const {
    items,
    isReady,
    updateQty,
    removeItem,
    removeMany,
    syncItems,
    clear,
  } = useCart();

  const { storeName } = useSettings();
  const lastOrder = useLastOrder();
  const [isOrderOpen, setIsOrderOpen] = useState(false);

  const [verifyCount, setVerifyCount] = useState(0);
  const [reconcileMap, setReconcileMap] = useState({});
  const [reconcileError, setReconcileError] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  const keySignature = useMemo(
    () => items.map(itemKey).join("|"),
    [items]
  );

  useEffect(() => {
    if (!isReady || items.length === 0) return;

    let cancelled = false;
    const controller = new AbortController();

    async function verifyCart() {
      setIsChecking(true);
      setReconcileError(false);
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

        if (!res.ok) {
          throw new Error("Failed to verify cart");
        }

        const data = await res.json();
        if (cancelled) return;

        const nextMap = {};
        for (const entry of data.items || []) {
          nextMap[itemKey(entry)] = entry;
        }
        setReconcileMap(nextMap);
        syncItems(data.items || []);
      } catch (error) {
        if (cancelled || error?.name === "AbortError") return;
        setReconcileError(true);
      } finally {
        if (!cancelled) setIsChecking(false);
      }
    }

    verifyCart();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // Re-verify on mount, when the set of items changes, and after a failed order
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, keySignature, verifyCount]);

  const activeReconcileMap = useMemo(
    () => (items.length === 0 ? {} : reconcileMap),
    [items.length, reconcileMap]
  );
  const showReconcileError = items.length > 0 && reconcileError;
  const showChecking = items.length > 0 && isChecking;

  const unavailableItems = useMemo(
    () =>
      items.filter((item) => {
        const status = activeReconcileMap[itemKey(item)]?.status;
        return status && status !== "available";
      }),
    [items, activeReconcileMap]
  );

  const activeItems = useMemo(
    () =>
      items.filter((item) => {
        const status = activeReconcileMap[itemKey(item)]?.status;
        return !status || status === "available";
      }),
    [items, activeReconcileMap]
  );

  const activeTotalCount = activeItems.reduce(
    (sum, item) => sum + (item.qty || 0),
    0
  );
  const activeTotalMinor = cartTotalMinor(activeItems);

  function handlePlaced(order) {
    saveLastOrder({ ...order, items: activeItems });
    removeMany(activeItems.map(itemKey));
    setIsOrderOpen(false);
  }

  return (
    <div className={styles.layout}>
      <section className={styles.headerCard} aria-label="Cart overview">
        <div className={styles.headerCopy}>
          <h1 className={styles.title}>Your Cart</h1>
          <p className={styles.subtitle}>
            Saved locally on your device. Order now saves your order and opens
            WhatsApp to confirm it.
          </p>
        </div>

        <span className={styles.countPill}>
          <span className={styles.accentDot} aria-hidden="true" />
          <span>
            {!isReady
              ? "Loading..."
              : showChecking
                ? "Checking availability..."
                : `${activeTotalCount} ${
                    activeTotalCount === 1 ? "item" : "items"
                  }`}
          </span>
        </span>
      </section>

      <OrderNotice
        order={lastOrder}
        onRestore={
          lastOrder?.items.length
            ? () => {
                restoreCart(lastOrder.items);
                saveLastOrder({ ...lastOrder, items: [] });
              }
            : null
        }
        onDismiss={() => saveLastOrder(null)}
      />

      {isReady && unavailableItems.length > 0 ? (
        <section
          className={styles.noticeCard}
          role="status"
          aria-label="Unavailable cart items notice"
        >
          <div className={styles.noticeCopy}>
            <span className={styles.noticeIconChip} aria-hidden="true">
              <AlertCircleIcon size={18} />
            </span>
            <div className={styles.noticeTextGroup}>
              <h2 className={styles.noticeTitle}>
                {unavailableItems.length}{" "}
                {unavailableItems.length === 1
                  ? "item can't be ordered right now"
                  : "items can't be ordered right now"}
              </h2>
              <p className={styles.noticeText}>
                Removed, sold-out, or changed items are left out of your order
                total and WhatsApp message.
              </p>
            </div>
          </div>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() =>
              removeMany(unavailableItems.map(itemKey))
            }
          >
            <TrashIcon size={16} />
            <span>Remove unavailable</span>
          </button>
        </section>
      ) : null}

      {isReady && showReconcileError ? (
        <div className={styles.warningWell} role="status">
          <AlertCircleIcon size={16} />
          <span>
            Could not verify live availability right now. Showing your saved
            device cart.
          </span>
        </div>
      ) : null}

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
              Add items or services from the storefront and they will appear here.
            </p>
          </div>

          <Link href="/" className={styles.primaryBtn}>
            <ArrowLeftIcon size={18} />
            <span>Browse {storeName}</span>
          </Link>
        </section>
      ) : (
        <div className={styles.grid}>
          <section className={styles.itemsCol} aria-label="Cart items">
            {items.map((item) => {
              const key = itemKey(item);
              const name = itemName(item);
              const live = activeReconcileMap[key];
              const isDeleted = live?.status === "deleted";
              const isChanged = live?.status === "changed";
              const isRemovedOrSold = unavailableItems.includes(item);
              const maxStock =
                isUnlimitedStock(item.stock)
                  ? Infinity
                  : Math.max(1, Number(item.stock) || 1);

              return (
                <article
                  key={key}
                  className={`${styles.itemCard} ${
                    isRemovedOrSold ? styles.itemCardUnavailable : ""
                  }`}
                >
                  <div className={styles.itemMain}>
                    <div className={styles.thumb}>
                      <ProductImage
                        src={isDeleted ? "" : item.image}
                        alt={name}
                        fill
                        sizes="76px"
                      />
                    </div>

                    <div className={styles.itemInfo}>
                      {isRemovedOrSold && !isChanged ? (
                        <span className={styles.itemTitleMuted}>
                          {name}
                        </span>
                      ) : (
                        <Link
                          href={`/products/${item.slug}`}
                          className={styles.itemTitle}
                        >
                          {name}
                        </Link>
                      )}

                      {isRemovedOrSold ? (
                        <span className={styles.statusPill}>
                          <AlertCircleIcon size={14} />
                          <span>
                            {isDeleted
                              ? "Listing removed from store"
                              : isChanged
                                ? "Options changed. Open it to choose one."
                                : "Sold out / unavailable"}
                          </span>
                        </span>
                      ) : (
                        <span className={styles.itemUnit}>
                          {formatMoney(item.priceMinor)} each
                          {live?.clamped ? " · Adjusted to available stock" : ""}
                        </span>
                      )}

                      {item.previousPriceMinor !== undefined &&
                      !isRemovedOrSold ? (
                        <span className={styles.priceChange} role="status">
                          Price updated from{" "}
                          {formatMoney(item.previousPriceMinor)} to{" "}
                          {formatMoney(item.priceMinor)}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className={styles.itemControls}>
                    {isRemovedOrSold ? (
                      <span className={styles.excludedNote}>
                        Excluded from total
                      </span>
                    ) : (
                      <>
                        <div className={styles.stepper}>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => updateQty(key, item.qty - 1)}
                            aria-label={`Decrease quantity of ${name}`}
                          >
                            <MinusIcon size={16} />
                          </button>
                          <span className={styles.qtyValue}>{item.qty}</span>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => updateQty(key, item.qty + 1)}
                            disabled={item.qty >= maxStock}
                            aria-label={`Increase quantity of ${name}`}
                          >
                            <PlusIcon size={16} />
                          </button>
                        </div>

                        <span className={styles.lineTotal}>
                          {formatMoney(
                            (item.priceMinor || 0) * (item.qty || 1)
                          )}
                        </span>
                      </>
                    )}

                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => removeItem(key)}
                      aria-label={`Remove ${name}`}
                    >
                      <TrashIcon size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          <aside className={styles.summaryCard} aria-label="Order summary">
            <h2 className={styles.summaryTitle}>Order Summary</h2>

            <div className={styles.summaryWell}>
              <div className={styles.summaryRow}>
                <span>Available items</span>
                <span>{activeTotalCount}</span>
              </div>
              {unavailableItems.length > 0 ? (
                <div className={styles.summaryRow}>
                  <span>Unavailable</span>
                  <span>{unavailableItems.length}</span>
                </div>
              ) : null}
              <div className={styles.summaryRow}>
                <span>Handoff</span>
                <span>WhatsApp</span>
              </div>
              <div className={styles.summaryTotal}>
                <span>Total</span>
                <span>{formatMoney(activeTotalMinor)}</span>
              </div>
            </div>

            <div className={styles.summaryActions}>
              {activeItems.length > 0 ? (
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => setIsOrderOpen(true)}
                >
                  <MessageCircleIcon size={18} />
                  <span>Order now</span>
                </button>
              ) : (
                <Link href="/" className={styles.primaryBtn}>
                  <ArrowLeftIcon size={18} />
                  <span>Browse {storeName}</span>
                </Link>
              )}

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

      {isOrderOpen ? (
        <OrderDialog
          items={activeItems}
          onPlaced={handlePlaced}
          onFailed={() => setVerifyCount((prev) => prev + 1)}
          onClose={() => setIsOrderOpen(false)}
        />
      ) : null}
    </div>
  );
}
