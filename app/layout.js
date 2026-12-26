import { Poppins } from "next/font/google";
import { SettingsProvider } from "@/components/SettingsProvider";
import { getStoreSettings } from "@/lib/settings";
import "./globals.css";
import Script from "next/script";


const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export async function generateMetadata() {
  const { storeName, bio, faviconUrl } = await getStoreSettings();

  return {
    metadataBase: process.env.BETTER_AUTH_URL,
    title: {
      default: `${storeName} — Storefront & Services`,
      template: `%s — ${storeName}`,
    },
    description: bio || `Browse ${storeName} and order directly on WhatsApp.`,
    icons: { icon: faviconUrl || "/favicon.ico" },
    openGraph: { type: "website", siteName: storeName },
  };
}

export default async function RootLayout({ children }) {
  const settings = await getStoreSettings();

  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <SettingsProvider settings={settings}>{children}</SettingsProvider>
        
        {/* // inside <body>, after SettingsProvider */}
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
