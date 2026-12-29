"use client";

import Link from "next/link";
import { useSettings } from "./SettingsProvider";
import styles from "./Footer.module.css";

export default function Footer() {
  const {
    storeName,
    tagline,
    location,
    hours,
    deliveryInfo,
    websiteUrl,
    contactUrl,
  } = useSettings();

  const details = [
    { label: "Location", value: location },
    { label: "Hours", value: hours },
    { label: "Delivery", value: deliveryInfo },
  ].filter((detail) => detail.value);

  return (
    <footer className={styles.footer}>
      <div className={styles.groove} aria-hidden="true" />
      <div className={styles.card}>
        <div className={styles.brandBlock}>
          <span className={styles.brandTitle}>{storeName}</span>
          <span className={styles.brandNote}>
            {tagline ? `${tagline} · ` : ""}Order directly on WhatsApp
          </span>
        </div>

        <div className={styles.links}>
          <Link href="/" className={styles.link}>
            Store
          </Link>
          <Link href="/cart" className={styles.link}>
            Cart
          </Link>
          <Link href="/faq" className={styles.link}>
            FAQ
          </Link>
          <Link href="/privacy" className={styles.link}>
            Privacy
          </Link>
          {websiteUrl ? (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              Website
            </a>
          ) : null}
          {contactUrl ? (
            <a
              href={contactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              Connect
            </a>
          ) : null}
        </div>

        {details.length > 0 ? (
          <dl className={styles.details}>
            {details.map((detail) => (
              <div key={detail.label} className={styles.detail}>
                <dt className={styles.detailLabel}>{detail.label}</dt>
                <dd className={styles.detailValue}>{detail.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </footer>
  );
}
