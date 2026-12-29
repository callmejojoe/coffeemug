"use client";

import { useState, useTransition } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import {
  AlertCircleIcon,
  EditIcon,
  PlusIcon,
  ShareIcon,
} from "@/components/Icons";
import {
  ORDER_CHANNELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAID_ORDER_STATUSES,
} from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { receiptPath } from "@/lib/receipt";
import { shareLink } from "@/lib/share";
import { LOCALE, TIME_ZONE } from "@/lib/store-config.mjs";
import { showToast } from "@/lib/toast";
import { itemName } from "@/lib/variants";
import { updateOrderStatusAction } from "../orders/actions";
import AdminNavbar from "./AdminNavbar";
import NewOrderDialog from "./NewOrderDialog";
import OrderEditor from "./OrderEditor";
import shared from "./AdminDashboard.module.css";
import styles from "./OrdersManager.module.css";

const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: TIME_ZONE, // same output on the server and in the browser
});

// Links to the same list with some of its filters changed.
function ordersUrl(filters, path = "/admin/orders") {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.page > 1) params.set("page", filters.page);
  return params.size > 0 ? `${path}?${params}` : path;
}

export default function OrdersManager({
  initialOrders,
  listings,
  q,
  status: filter,
  counts,
  page,
  pageCount,
}) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [prevInitialOrders, setPrevInitialOrders] = useState(initialOrders);
  const [orders, setOrders] = useState(initialOrders);
  const [editing, setEditing] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [savingIds, setSavingIds] = useState({});
  const [actionError, setActionError] = useState("");

  if (prevInitialOrders !== initialOrders) {
    setPrevInitialOrders(initialOrders);
    setOrders(initialOrders);
  }

  const tabs = ["all", ...ORDER_STATUSES].map((status) => ({
    status,
    label: `${ORDER_STATUS_LABELS[status] || "All"} (${counts[status] || 0})`,
  }));

  function refresh() {
    startRefresh(() => router.refresh());
  }

  function shareReceipt({ orderCode, receiptToken }) {
    const path = receiptPath(receiptToken);
    shareLink(path, `Receipt for ${orderCode}`, { label: "Open", href: path });
  }

  function setStatus(id, status) {
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status } : order))
    );
  }

  async function handleStatusChange(order, status) {
    setActionError("");
    setStatus(order.id, status);
    setSavingIds((prev) => ({ ...prev, [order.id]: true }));

    let error = "";
    try {
      const result = await updateOrderStatusAction(order.id, status);
      if (!result.ok) error = result.error;
    } catch {
      error = "Could not update the order. Try again.";
    }

    if (error) {
      setStatus(order.id, order.status);
      setActionError(`${order.orderCode}: ${error}`);
    } else {
      refresh(); // for the counts
    }
    setSavingIds((prev) => ({ ...prev, [order.id]: false }));
  }

  return (
    <div className={shared.page}>
      <AdminNavbar active="orders" onLogoutError={setActionError} />

      <main className={shared.main}>
        <section className={shared.overviewCard} aria-label="Orders overview">
          <div className={shared.overviewCopy}>
            <h1 className={shared.title}>Orders</h1>
            <p className={shared.subtitle}>
              Saved when a customer taps Order now. Match the code here with the
              one in their WhatsApp message. Marking an order paid or delivered
              takes its items out of stock. Moving it back, cancelling it, or
              deleting it puts them back. For a sale in person or in a DM, add
              the order yourself.
            </p>
          </div>

          <div className={shared.controlsRow}>
            {/* The key gives the box its new text when the search changes. */}
            <form
              key={q}
              className={shared.searchWrap}
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                const search = new FormData(event.currentTarget).get("q").trim();
                router.push(ordersUrl({ q: search, status: filter }));
              }}
            >
              <input
                type="search"
                name="q"
                className={shared.searchInput}
                defaultValue={q}
                placeholder="Order code, name, or phone"
                aria-label="Search orders"
                enterKeyHint="search"
              />
            </form>

            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={() => setIsAdding(true)}
            >
              <PlusIcon size={18} />
              <span>New order</span>
            </button>
            <button
              type="button"
              className={shared.secondaryBtn}
              onClick={refresh}
              disabled={isRefreshing}
            >
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
            <a
              href={ordersUrl({ q, status: filter }, "/admin/orders/export")}
              className={shared.secondaryBtn}
              download
            >
              Export CSV
            </a>
          </div>

          <nav
            className={`${shared.segmented} ${styles.filters}`}
            aria-label="Filter orders by status"
          >
            {tabs.map((tab) => (
              <Link
                key={tab.status}
                href={ordersUrl({ q, status: tab.status })}
                scroll={false}
                aria-current={filter === tab.status ? "page" : undefined}
                className={`${shared.segmentBtn} ${styles.filter} ${
                  filter === tab.status ? shared.segmentBtnActive : ""
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </section>

        {actionError ? (
          <div className={shared.errorWell} role="alert">
            <AlertCircleIcon size={18} />
            <span>{actionError}</span>
          </div>
        ) : null}

        {orders.length === 0 ? (
          <section className={shared.emptyCard} aria-label="No orders">
            <div className={shared.emptyWell}>
              <h2 className={shared.emptyTitle}>
                {counts.all > 0 || q ? "No matching orders" : "No orders yet"}
              </h2>
              <p className={shared.emptyText}>
                {counts.all > 0 || q
                  ? "Try another status, or a different search."
                  : "Orders appear here as soon as a customer places one, or you add one."}
              </p>
            </div>
            {q || filter !== "all" ? (
              <Link href="/admin/orders" className={shared.secondaryBtn}>
                Show all orders
              </Link>
            ) : null}
          </section>
        ) : (
          <section className={shared.list} aria-label="Orders">
            {orders.map((order) => (
              <article key={order.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div className={styles.orderCopy}>
                    <h2 className={styles.orderCode}>{order.orderCode}</h2>
                    <span className={styles.date}>
                      <time dateTime={order.createdAt}>
                        {dateFormat.format(new Date(order.createdAt))}
                      </time>
                      {` · ${ORDER_CHANNELS[order.channel] || order.channel}`}
                    </span>
                  </div>

                  <label className={styles.statusField}>
                    <span
                      className={`${styles.statusDot} ${
                        order.status === "pending" ? styles.statusDotActive : ""
                      }`}
                      aria-hidden="true"
                    />
                    <select
                      className={styles.statusSelect}
                      aria-label={`Status of order ${order.orderCode}`}
                      value={order.status}
                      onChange={(event) =>
                        handleStatusChange(order, event.target.value)
                      }
                      disabled={savingIds[order.id]}
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {ORDER_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {order.customerName || order.customerPhone ? (
                  <p className={styles.customer}>
                    <span>{order.customerName}</span>
                    {order.customerPhone ? (
                      <a
                        href={`tel:${order.customerPhone.replace(/[^\d+]/g, "")}`}
                        className={shared.itemLink}
                      >
                        {order.customerPhone}
                      </a>
                    ) : null}
                  </p>
                ) : null}
                {order.deliveryNote ? (
                  <p className={styles.note}>
                    <strong>Delivery:</strong> {order.deliveryNote}
                  </p>
                ) : null}

                <ul className={styles.items}>
                  {order.itemsSnapshot.map((item, index) => (
                    <li key={index} className={styles.item}>
                      <span>
                        <Link
                          href={`/products/${item.slug}`}
                          prefetch={false}
                          className={shared.itemLink}
                        >
                          {itemName(item)}
                        </Link>{" "}
                        <span className={styles.qty}>× {item.qty}</span>
                      </span>
                      <span>{formatMoney(item.priceMinor * item.qty)}</span>
                    </li>
                  ))}
                  <li className={`${styles.item} ${styles.total}`}>
                    <span>Total</span>
                    <span>{formatMoney(order.totalMinor)}</span>
                  </li>
                </ul>

                {order.adminNote ? (
                  <p className={styles.note}>
                    <strong>Private note:</strong> {order.adminNote}
                  </p>
                ) : null}

                <div className={styles.orderActions}>
                  <button
                    type="button"
                    className={shared.editBtn}
                    onClick={() => setEditing(order)}
                  >
                    <EditIcon size={16} />
                    <span>Edit or add note</span>
                  </button>
                  {PAID_ORDER_STATUSES.includes(order.status) ? (
                    <button
                      type="button"
                      className={shared.editBtn}
                      onClick={() => shareReceipt(order)}
                      disabled={savingIds[order.id]}
                    >
                      <ShareIcon size={16} />
                      <span>Share receipt</span>
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </section>
        )}

        {pageCount > 1 ? (
          <nav className={styles.pager} aria-label="Pages">
            {page > 1 ? (
              <Link
                href={ordersUrl({ q, status: filter, page: page - 1 })}
                className={shared.secondaryBtn}
              >
                Newer
              </Link>
            ) : null}
            <span className={shared.subtitle}>
              Page {page} of {pageCount}
            </span>
            {page < pageCount ? (
              <Link
                href={ordersUrl({ q, status: filter, page: page + 1 })}
                className={shared.secondaryBtn}
              >
                Older
              </Link>
            ) : null}
          </nav>
        ) : null}
      </main>

      <Footer />

      <BackToTop />

      {isAdding ? (
        <NewOrderDialog
          listings={listings}
          onCreated={(orderCode) => {
            // Closed first, or the message would open inside it.
            flushSync(() => setIsAdding(false));
            refresh();
            // The list may be filtered in a way that leaves the order out.
            showToast(`Order ${orderCode} saved.`, {
              label: "View",
              href: `/admin/orders?q=${orderCode}`,
            });
          }}
          onFailed={refresh}
          onClose={() => setIsAdding(false)}
        />
      ) : null}

      {editing ? (
        <OrderEditor
          order={editing}
          onSaved={(id, changes) => {
            setOrders((prev) =>
              prev.map((order) =>
                order.id === id ? { ...order, ...changes } : order
              )
            );
            setEditing(null);
          }}
          onDeleted={(id) => {
            setOrders((prev) => prev.filter((order) => order.id !== id));
            setEditing(null);
            refresh();
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}
