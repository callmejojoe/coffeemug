import Link from "next/link";
import Footer from "@/components/Footer";
import { ArrowLeftIcon } from "@/components/Icons";
import Navbar from "@/components/Navbar";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />

      <main className={styles.main}>
        <section className={styles.card} aria-label="Page not found">
          <div className={styles.codeWell} aria-hidden="true">
            <span className={styles.code}>404</span>
          </div>

          <span className={styles.eyebrow}>
            <span className={styles.accentDot} aria-hidden="true" />
            Empty Mug
          </span>

          <h1 className={styles.title}>This listing or page wasn&apos;t found</h1>

          <p className={styles.description}>
            The item may have been archived, sold out, or the link might have a
            typo. Head back to the storefront to browse what&apos;s available.
          </p>

          <div className={styles.actions}>
            <Link href="/" className={styles.primaryBtn}>
              <ArrowLeftIcon size={18} />
              <span>Back to the store</span>
            </Link>

            <Link href="/faq" className={styles.secondaryBtn}>
              <span>Read FAQ</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
