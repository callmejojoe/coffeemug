import { ImageResponse } from "next/og";
import { getStoreSettings } from "@/lib/settings";
import { themeVars } from "@/lib/theme";

// The share preview for every page that doesn't set its own image.
export const alt = "Store name and tagline";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Uses the store's colours, in the mode the owner chose.
export default async function OpenGraphImage() {
  const { storeName, tagline, theme } = await getStoreSettings();
  const colours = themeVars(theme[theme.mode], theme.mode);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          padding: 72,
          display: "flex",
          background: colours["--bg"],
          color: colours["--text-primary"],
        }}
      >
        <div
          style={{
            flex: 1,
            padding: 72,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            borderRadius: 56,
            background: colours["--bg"],
            boxShadow: `24px 24px 48px ${colours["--shadow-dark"]}, -24px -24px 48px ${colours["--shadow-light"]}`,
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              background: colours["--accent"],
            }}
          />
          <div
            style={{
              marginTop: 32,
              display: "block",
              fontSize: storeName.length > 18 ? 72 : 112,
              lineHeight: 1.15,
              lineClamp: 2,
            }}
          >
            {storeName}
          </div>
          <div
            style={{
              marginTop: 20,
              display: "block",
              fontSize: 40,
              lineHeight: 1.35,
              lineClamp: 2,
              color: colours["--text-secondary"],
            }}
          >
            {tagline || "Order directly on WhatsApp"}
          </div>
        </div>
      </div>
    ),
    size
  );
}
