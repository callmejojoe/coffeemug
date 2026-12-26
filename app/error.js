"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "@/components/Icons";
import styles from "./not-found.module.css";

export default function ErrorPage({ retry }) {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <section className={styles.card} aria-labelledby="error-title">
          <span className={styles.eyebrow}>
            <span className={styles.accentDot} aria-hidden="true" />
            Spilled Mug
          </span>

          <h1 id="error-title" className={styles.title}>
            Something went wrong
          </h1>

          <p className={styles.description}>
            The page couldn&apos;t load. It&apos;s usually a short hiccup, so
            try again. Anything in your cart is still there.
          </p>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => retry()}
            >
              Try again
            </button>
            <Link href="/" className={styles.secondaryBtn}>
              <ArrowLeftIcon size={18} />
              <span>Back to the store</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
