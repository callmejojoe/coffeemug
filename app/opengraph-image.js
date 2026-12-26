import { ImageResponse } from "next/og";
import { getStoreSettings } from "@/lib/settings";

// The share preview for every page that doesn't set its own image.
export const alt = "Store name and tagline";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Colors match the tokens in globals.css, which can't be read from here.
export default async function OpenGraphImage() {
  const { storeName, tagline } = await getStoreSettings();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          padding: 72,
          display: "flex",
          background: "#EAE8E4",
          color: "#1E1C1A",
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
            background: "#EAE8E4",
            boxShadow:
              "24px 24px 48px rgba(28, 25, 23, 0.16), -24px -24px 48px rgba(255, 253, 250, 0.95)",
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              background: "#F4A282",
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
              color: "#57534E",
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
