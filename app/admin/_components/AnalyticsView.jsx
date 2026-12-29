"use client";

import { useState } from "react";
import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import { AlertCircleIcon } from "@/components/Icons";
import ProductImage from "@/components/ProductImage";
import { formatMoney } from "@/lib/money";
import { LOCALE } from "@/lib/store-config.mjs";
import AdminNavbar from "./AdminNavbar";
import TrendCharts from "./TrendCharts";
import shared from "./AdminDashboard.module.css";
import styles from "./AnalyticsView.module.css";

const numberFormat = new Intl.NumberFormat(LOCALE);
const percentFormat = new Intl.NumberFormat(LOCALE, {
  style: "percent",
  maximumFractionDigits: 1,
});

function plural(count, word) {
  return `${numberFormat.format(count)} ${word}${count === 1 ? "" : "s"}`;
}

export default function AnalyticsView({ analytics, ranges, activeRange }) {
  const [actionError, setActionError] = useState("");
  const { views, trackedOrders, topProducts } = analytics;

  const tiles = [
    {
      label: "Revenue",
      value: formatMoney(analytics.revenueMinor),
      note: "Paid and delivered orders",
    },
    {
      label: "Orders",
      value: numberFormat.format(analytics.orders),
      note: "Excludes cancelled",
    },
    {
      label: "Views to orders",
      value: views > 0 ? percentFormat.format(trackedOrders / views) : "—",
      note: `${plural(trackedOrders, "site order")} from ${plural(views, "view")}`,
    },
    {
      label: "Product views",
      value: numberFormat.format(views),
      note: "Product pages and quick views",
    },
    {
      label: "Add-to-carts",
      value: numberFormat.format(analytics.cartAdds),
      note: "Times a listing was added",
    },
    {
      label: "WhatsApp taps",
      value: numberFormat.format(analytics.whatsappTaps),
      note: "Listings in Order now taps",
    },
  ];

  return (
    <div className={shared.page}>
      <AdminNavbar active="analytics" onLogoutError={setActionError} />

      <main className={shared.main}>
        <section className={shared.overviewCard} aria-label="Analytics overview">
          <div className={shared.overviewCopy}>
            <h1 className={shared.title}>Analytics</h1>
            <p className={shared.subtitle}>
              What shoppers look at, and what turns into orders. Your own visits
              aren&apos;t counted while you&apos;re signed in.
            </p>
          </div>

          <nav
            className={`${shared.segmented} ${styles.ranges}`}
            aria-label="Date range"
          >
            {ranges.map((range) => (
              <Link
                key={range.id}
                href={`/admin/analytics?range=${range.id}`}
                scroll={false}
                aria-current={range.id === activeRange ? "page" : undefined}
                className={`${shared.segmentBtn} ${styles.range} ${
                  range.id === activeRange ? shared.segmentBtnActive : ""
                }`}
              >
                {range.label}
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

        <dl className={styles.tiles}>
          {tiles.map((tile) => (
            <div key={tile.label} className={styles.tile}>
              <dt className={styles.tileLabel}>{tile.label}</dt>
              <dd className={styles.tileValue}>{tile.value}</dd>
              <dd className={styles.tileNote}>{tile.note}</dd>
            </div>
          ))}
        </dl>

        <TrendCharts days={analytics.days} />

        <section className={shared.list} aria-labelledby="top-products">
          <div>
            <h2 id="top-products" className={styles.heading}>
              Top products
            </h2>
            <p className={shared.subtitle}>Most viewed first.</p>
          </div>

          {topProducts.length === 0 ? (
            <div className={shared.emptyWell}>
              <h3 className={shared.emptyTitle}>No product activity yet</h3>
              <p className={shared.emptyText}>
                Listings appear here once someone views or orders them.
              </p>
            </div>
          ) : (
            topProducts.map((product) => (
              <article key={product.id} className={shared.rowCard}>
                <div className={shared.rowMain}>
                  <div className={shared.thumb}>
                    <ProductImage
                      src={product.image?.url}
                      alt={product.image?.alt || product.title}
                      fill
                      sizes="76px"
                    />
                  </div>
                  <h3 className={shared.itemTitle}>
                    {product.status !== "draft" ? (
                      <Link
                        href={`/products/${product.slug}`}
                        prefetch={false}
                        className={shared.itemLink}
                      >
                        {product.title}
                      </Link>
                    ) : (
                      product.title
                    )}
                  </h3>
                </div>

                <dl className={styles.metrics}>
                  {[
                    ["Views", numberFormat.format(product.views)],
                    ["Cart", numberFormat.format(product.cartAdds)],
                    ["WhatsApp", numberFormat.format(product.whatsappTaps)],
                    ["Orders", numberFormat.format(product.orders)],
                    ["Revenue", formatMoney(product.revenueMinor)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className={styles.metricLabel}>{label}</dt>
                      <dd className={styles.metricValue}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))
          )}
        </section>
      </main>

      <Footer />

      <BackToTop />
    </div>
  );
}
