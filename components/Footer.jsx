import Link from "next/link";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.groove} aria-hidden="true" />
      <div className={styles.card}>
        <div className={styles.brandBlock}>
          <span className={styles.brandTitle}>CoffeeMug</span>
          <span className={styles.brandNote}>
            Personal storefront by Coffeex86 · Direct WhatsApp handoff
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
          <a
            href="https://coffeex86.netlify.app"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.link}
          >
            Personal Site
          </a>
          <a
            href="https://coffeex86.netlify.app/pages/contact"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.link}
          >
            Connect
          </a>
        </div>
      </div>
    </footer>
  );
}
