import { Suspense } from "react";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { formatMoney } from "@/lib/money";
import { getReceipt } from "@/lib/queries";
import { getStoreSettings } from "@/lib/settings";
import { LOCALE, TIME_ZONE } from "@/lib/store-config.mjs";
import styles from "./page.module.css";

const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: "long",
  timeZone: TIME_ZONE,
});

// The same for every receipt, so a preview of the link gives nothing away.
export async function generateMetadata() {
  const { storeName } = await getStoreSettings();
  return {
    title: "Receipt",
    description: `Your receipt from ${storeName}.`,
    robots: { index: false, follow: false },
  };
}

async function Receipt({ params }) {
  const { token } = await params;
  const [receipt, { storeName }] = await Promise.all([
    getReceipt(token),
    getStoreSettings(),
  ]);
  if (!receipt) notFound();

  const { orderCode, customerName, createdAt, items, totalMinor } = receipt;
  return (
    <section className={styles.card} aria-labelledby="receipt-title">
      <span className={styles.eyebrow}>
        <span className={styles.accentDot} aria-hidden="true" />
        {storeName}
      </span>
      <h1 id="receipt-title" className={styles.title}>
        Receipt
      </h1>

      <dl className={styles.details}>
        <div>
          <dt>Order</dt>
          <dd>{orderCode}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>
            <time dateTime={createdAt.toISOString()}>
              {dateFormat.format(createdAt)}
            </time>
          </dd>
        </div>
        {customerName ? (
          <div>
            <dt>Name</dt>
            <dd>{customerName}</dd>
          </div>
        ) : null}
      </dl>

      <ul className={styles.items}>
        {items.map((item, index) => (
          <li key={index} className={styles.item}>
            <span>
              {item.name} <span className={styles.qty}>× {item.qty}</span>
            </span>
            <span>{formatMoney(item.priceMinor * item.qty)}</span>
          </li>
        ))}
        <li className={`${styles.item} ${styles.total}`}>
          <span>Total paid</span>
          <span>{formatMoney(totalMinor)}</span>
        </li>
      </ul>
    </section>
  );
}

export default function ReceiptPage({ params }) {
  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />

      <main className={styles.main}>
        <Suspense
          fallback={
            <p className={styles.card} role="status">
              Loading receipt...
            </p>
          }
        >
          <Receipt params={params} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
