"use client";

import { useState } from "react";
import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import { AlertCircleIcon } from "@/components/Icons";
import { ORDER_STATUSES, STORE_TIME_ZONE } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { updateOrderStatusAction } from "../orders/actions";
import AdminNavbar from "./AdminNavbar";
import shared from "./AdminDashboard.module.css";
import styles from "./OrdersManager.module.css";

const STATUS_LABELS = {
  pending: "Pending",
  paid: "Paid",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const dateFormat = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: STORE_TIME_ZONE, // same output on the server and in the browser
});

export default function OrdersManager({ initialOrders, limit }) {
  const [orders, setOrders] = useState(initialOrders);
  const [filter, setFilter] = useState("all");
  const [savingIds, setSavingIds] = useState({});
  const [actionError, setActionError] = useState("");

  const visibleOrders =
    filter === "all"
      ? orders
      : orders.filter((order) => order.status === filter);

  const tabs = [
    { id: "all", label: `All (${orders.length})` },
    ...ORDER_STATUSES.map((status) => ({
      id: status,
      label: `${STATUS_LABELS[status]} (${
        orders.filter((order) => order.status === status).length
      })`,
    })),
  ];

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
              one in their WhatsApp message. Stock doesn&apos;t change
              automatically, so update the listing once an order is paid.
            </p>
          </div>

          <div
            className={`${shared.segmented} ${styles.filters}`}
            role="group"
            aria-label="Filter orders by status"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                className={`${shared.segmentBtn} ${
                  filter === tab.id ? shared.segmentBtnActive : ""
                }`}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {orders.length === limit ? (
            <p className={shared.subtitle}>
              Showing the {limit} most recent orders.
            </p>
          ) : null}
        </section>

        {actionError ? (
          <div className={shared.errorWell} role="alert">
            <AlertCircleIcon size={18} />
            <span>{actionError}</span>
          </div>
        ) : null}

        {visibleOrders.length === 0 ? (
          <section className={shared.emptyCard} aria-label="No orders">
            <div className={shared.emptyWell}>
              <h2 className={shared.emptyTitle}>
                {orders.length === 0
                  ? "No orders yet"
                  : `No ${filter} orders`}
              </h2>
              <p className={shared.emptyText}>
                {orders.length === 0
                  ? "Orders appear here as soon as a customer taps Order now."
                  : "Pick another status to see more orders."}
              </p>
            </div>
          </section>
        ) : (
          <section className={shared.list} aria-label="Orders">
            {visibleOrders.map((order) => (
              <article key={order.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div className={styles.orderCopy}>
                    <h2 className={styles.orderCode}>{order.orderCode}</h2>
                    <time dateTime={order.createdAt} className={styles.date}>
                      {dateFormat.format(new Date(order.createdAt))}
                    </time>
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
                          {STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <ul className={styles.items}>
                  {order.itemsSnapshot.map((item) => (
                    <li key={item.slug} className={styles.item}>
                      <span>
                        <Link
                          href={`/products/${item.slug}`}
                          prefetch={false}
                          className={shared.itemLink}
                        >
                          {item.title}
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
              </article>
            ))}
          </section>
        )}
      </main>

      <Footer />

      <BackToTop />
    </div>
  );
}
