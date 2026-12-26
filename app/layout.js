import { Poppins } from "next/font/google";
import { SettingsProvider } from "@/components/SettingsProvider";
import { getStoreSettings } from "@/lib/settings";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export async function generateMetadata() {
  const { storeName, bio, faviconUrl } = await getStoreSettings();

  return {
    title: {
      default: `${storeName} — Storefront & Services`,
      template: `%s — ${storeName}`,
    },
    description: bio || `Browse ${storeName} and order directly on WhatsApp.`,
    icons: { icon: faviconUrl || "/favicon.ico" },
  };
}

export default async function RootLayout({ children }) {
  const settings = await getStoreSettings();

  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <SettingsProvider settings={settings}>{children}</SettingsProvider>
      </body>
    </html>
  );
}
