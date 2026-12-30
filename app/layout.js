import { Poppins } from "next/font/google";
import { SettingsProvider } from "@/components/SettingsProvider";
import ShareDialog from "@/components/ShareDialog";
import Tooltip from "@/components/Tooltip";
import Toaster from "@/components/Toaster";
import { appIconUrl } from "@/lib/images";
import { getStoreSettings } from "@/lib/settings";
import "./globals.css";
import Script from "next/script";
import InlineScript from "@/components/InlineScript";
import { themeCss, themeScript } from "@/lib/theme";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

// The colour of the phone's browser bar.
export async function generateViewport() {
  const { theme } = await getStoreSettings();
  return { themeColor: theme[theme.mode].background };
}

export async function generateMetadata() {
  const { storeName, bio, faviconUrl, theme } = await getStoreSettings();
  // iPhones show see-through parts as black, so fill them in.
  const { background } = theme[theme.mode];

  return {
    metadataBase: process.env.BETTER_AUTH_URL,
    title: {
      default: `${storeName} — Storefront & Services`,
      template: `%s — ${storeName}`,
    },
    description: bio || `Browse ${storeName} and order directly on WhatsApp.`,
    icons: {
      icon: faviconUrl || "/favicon.ico",
      apple:
        appIconUrl(faviconUrl, 180, { background }) ||
        faviconUrl ||
        "/apple-icon.png",
    },
    openGraph: { type: "website", siteName: storeName },
  };
}

export default async function RootLayout({ children }) {
  const settings = await getStoreSettings();

  const { theme } = settings;

  return (
    // The script below may set data-theme before React takes over.
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
        {theme.visitorToggle ? (
          <InlineScript html={themeScript(theme)} />
        ) : null}
      </head>
      <body>
        <SettingsProvider settings={settings}>{children}</SettingsProvider>
        <Toaster />
        <ShareDialog />
        <Tooltip />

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
