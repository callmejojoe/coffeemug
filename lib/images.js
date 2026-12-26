export function isValidImageUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return false;
    try {
      const parsed = new URL(trimmed, "http://localhost");
      return parsed.hostname === "localhost" && parsed.pathname.length > 1;
    } catch {
      return false;
    }
  }

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    try {
      const parsed = new URL(trimmed);
      return (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        Boolean(parsed.hostname) &&
        parsed.hostname !== "." &&
        parsed.hostname !== ".."
      );
    } catch {
      return false;
    }
  }

  return false;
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

// Cloudinary originals can be HEIC or too large for a chat app to preview, so
// those are delivered as a 1200x630 JPG. Other hosts are used as they are.
export function getShareImage({ url, alt }) {
  const cloudinary =
    /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:[^/]*,[^/]*\/)?(.+)$/.exec(
      url
    );
  if (!cloudinary) return { url, alt };

  const [, base, file] = cloudinary;
  return {
    url: `${base}c_fill,w_1200,h_630,q_auto,f_jpg/${file}`,
    alt,
    width: 1200,
    height: 630,
  };
}

export function isVideoUrl(url) {
  if (typeof url !== "string") return false;
  return (
    url.includes("/video/upload/") || /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)
  );
}
