export function isValidImageUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

export function normalizeProductImages(images, fallbackAlt = "") {
  if (!Array.isArray(images)) return [];
  return images
    .map((item) => {
      if (typeof item === "string") {
        return { url: item.trim(), alt: fallbackAlt };
      }
      if (item && typeof item.url === "string") {
        return {
          url: item.url.trim(),
          alt: typeof item.alt === "string" ? item.alt.trim() : fallbackAlt,
        };
      }
      return null;
    })
    .filter((item) => item && isValidImageUrl(item.url));
}

export function extractImageUrls(images) {
  return normalizeProductImages(images).map((item) => item.url);
}
