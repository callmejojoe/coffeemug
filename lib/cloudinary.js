import { createHash } from "node:crypto";
import { db } from "@/db";
import { products } from "@/db/schema";
import { findUnusedAssets } from "./cloudinary-assets";
import { parseCloudinaryUrl } from "./cloudinary-url.mjs";
import { getAllSettings } from "./settings";

export function signCloudinaryParams(params, secret) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1")
    .update(toSign + secret)
    .digest("hex");
}

export function settingsImageUrls({ logoUrl, faviconUrl, slides }) {
  return [logoUrl, faviconUrl, ...slides.map((slide) => slide.url)];
}

async function getUsedImageUrls() {
  const [rows, settings] = await Promise.all([
    db.select({ images: products.images }).from(products),
    getAllSettings(),
  ]);
  return [...rows.flatMap((row) => row.images), ...settingsImageUrls(settings)];
}

// Deletes the uploads behind these URLs from Cloudinary, except any that a
// listing or the settings still show. Call it after the change has been saved.
export async function deleteUnusedImages(urls) {
  const { apiKey, apiSecret, cloudName } = parseCloudinaryUrl(
    process.env.CLOUDINARY_URL
  );
  if (!cloudName || findUnusedAssets(urls, [], cloudName).length === 0) return;

  try {
    const unused = findUnusedAssets(urls, await getUsedImageUrls(), cloudName);
    await Promise.all(
      unused.map(async ({ type, publicId }) => {
        const params = {
          invalidate: true, // also clears copies in Cloudinary's cache
          public_id: publicId,
          timestamp: Math.floor(Date.now() / 1000),
        };
        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/${type}/destroy`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...params,
              api_key: apiKey,
              signature: signCloudinaryParams(params, apiSecret),
            }),
            signal: AbortSignal.timeout(10000),
          }
        );
        if (!response.ok) {
          throw new Error(`${publicId}: ${response.status}`);
        }
      })
    );
  } catch (error) {
    // A leftover file only takes up space, so nobody needs to be stopped.
    console.error("Could not delete unused images from Cloudinary", error);
  }
}
