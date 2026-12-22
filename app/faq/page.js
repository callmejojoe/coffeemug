import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import FaqAccordion from "@/components/FaqAccordion";
import Footer from "@/components/Footer";
import { ArrowLeftIcon, ExternalLinkIcon } from "@/components/Icons";
import Navbar from "@/components/Navbar";
import { FAQ_ITEMS } from "@/lib/faq-data";
import styles from "./page.module.css";

export const metadata = {
  title: "FAQ — CoffeeMug",
  description:
    "How CoffeeMug works: browsing listings, local device cart, and ordering via WhatsApp.",
};

export default function FaqPage() {
  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />

      <main className={styles.main}>
        <section className={styles.heroCard} aria-label="FAQ introduction">
          <span className={styles.eyebrow}>
            <span className={styles.accentDot} aria-hidden="true" />
            How CoffeeMug Works
          </span>

          <h1 className={styles.title}>Frequently Asked Questions</h1>

          <p className={styles.subtitle}>
            Everything you need to know about browsing listings, saving items on
            your device, and placing an order directly through WhatsApp.
          </p>

          <div className={styles.ctaRow}>
            <Link href="/" className={styles.primaryBtn}>
              <ArrowLeftIcon size={18} />
              <span>Browse listings</span>
            </Link>

            <a
              href="https://coffeex86.netlify.app/pages/contact"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.secondaryBtn}
            >
              <span>Contact Coffeex86</span>
              <ExternalLinkIcon size={16} />
            </a>
          </div>
        </section>

        <FaqAccordion items={FAQ_ITEMS} />
      </main>

      <Footer />

      <BackToTop />
    </div>
  );
}
