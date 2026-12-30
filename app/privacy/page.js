import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import { ExternalLinkIcon } from "@/components/Icons";
import Navbar from "@/components/Navbar";
import { parseCloudinaryUrl } from "@/lib/cloudinary-url.mjs";
import { buildPrivacySections } from "@/lib/privacy-data";
import { getStoreSettings } from "@/lib/settings";
import styles from "./page.module.css";

export const metadata = {
  title: "Privacy",
  description:
    "What this store saves when you order, who sees it, and how to have it deleted.",
};

export default async function PrivacyPage() {
  const { storeName, contactUrl, theme } = await getStoreSettings();
  const sections = buildPrivacySections({
    storeName,
    contactUrl,
    uses: {
      themeToggle: theme.visitorToggle,
      webAnalytics: Boolean(process.env.NEXT_PUBLIC_CF_BEACON_TOKEN),
      discord: Boolean(process.env.DISCORD_WEBHOOK_URL),
      botCheck: Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
      cloudinary: Boolean(
        parseCloudinaryUrl(process.env.CLOUDINARY_URL).cloudName
      ),
    },
  });

  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />

      <main className={styles.main}>
        <section className={styles.heroCard} aria-label="Privacy introduction">
          <span className={styles.eyebrow}>
            <span className={styles.accentDot} aria-hidden="true" />
            Privacy at {storeName}
          </span>
          <h1 className={styles.title}>Your details, and what we do with them</h1>
          <p className={styles.subtitle}>
            We only keep what we need to take your order and run the store.
          </p>
        </section>

        {sections.map(({ title, text, points, after, link }) => (
          <section key={title} className={styles.card}>
            <h2 className={styles.heading}>{title}</h2>
            {text ? <p className={styles.text}>{text}</p> : null}
            {points ? (
              <ul className={styles.points}>
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            ) : null}
            {after ? <p className={styles.text}>{after}</p> : null}
            {link ? (
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryBtn}
              >
                <span>{link.label}</span>
                <ExternalLinkIcon size={16} />
              </a>
            ) : null}
          </section>
        ))}
      </main>

      <Footer />

      <BackToTop />
    </div>
  );
}
