import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";

export default function ReceiptNotFound() {
  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />

      <main className={styles.main}>
        <section className={styles.card} aria-labelledby="receipt-title">
          <h1 id="receipt-title" className={styles.title}>
            This receipt isn&apos;t available
          </h1>
          <p className={styles.text}>
            The link may be incomplete, or the order may have changed. Ask the
            store to send you a new link.
          </p>
          <Link href="/" className={styles.primaryBtn}>
            Go to the store
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
