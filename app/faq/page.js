import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import FaqAccordion from "@/components/FaqAccordion";
import Footer from "@/components/Footer";
import { ArrowLeftIcon, ExternalLinkIcon } from "@/components/Icons";
import Navbar from "@/components/Navbar";
import { buildFaqItems } from "@/lib/faq-data";
import { getStoreSettings } from "@/lib/settings";
import styles from "./page.module.css";

export const metadata = {
  title: "FAQ",
  description:
    "How it works: browsing listings, your cart, and ordering via WhatsApp.",
};

export default async function FaqPage() {
  const settings = await getStoreSettings();

  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />

      <main className={styles.main}>
        <section className={styles.heroCard} aria-label="FAQ introduction">
          <span className={styles.eyebrow}>
            <span className={styles.accentDot} aria-hidden="true" />
            How {settings.storeName} Works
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

            {settings.contactUrl ? (
              <a
                href={settings.contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryBtn}
              >
                <span>Contact us</span>
                <ExternalLinkIcon size={16} />
              </a>
            ) : null}
          </div>
        </section>

        <FaqAccordion items={buildFaqItems(settings)} />
      </main>

      <Footer />

      <BackToTop />
    </div>
  );
}
