import { Poppins } from "next/font/google";
import { SettingsProvider } from "@/components/SettingsProvider";
import Toaster from "@/components/Toaster";
import { getStoreSettings } from "@/lib/settings";
import "./globals.css";
import Script from "next/script";
import { THEME_COLOR } from "@/lib/constants";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const viewport = { themeColor: THEME_COLOR };

export async function generateMetadata() {
  const { storeName, bio, faviconUrl } = await getStoreSettings();

  return {
    metadataBase: process.env.BETTER_AUTH_URL,
    title: {
      default: `${storeName} — Storefront & Services`,
      template: `%s — ${storeName}`,
    },
    description: bio || `Browse ${storeName} and order directly on WhatsApp.`,
    icons: { icon: faviconUrl || "/favicon.ico", apple: "/apple-icon.png" },
    openGraph: { type: "website", siteName: storeName },
  };
}

export default async function RootLayout({ children }) {
  const settings = await getStoreSettings();

  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <SettingsProvider settings={settings}>{children}</SettingsProvider>
        <Toaster />

        {process.env.NEXT_PUBLIC_CF_BEACON_TOKEN && (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: process.env.NEXT_PUBLIC_CF_BEACON_TOKEN })}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
