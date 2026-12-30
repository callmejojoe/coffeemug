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

// Why an address can't be used for an image or video, or null if it can. Only
// for new input: http:// ones saved earlier are still shown where they load.
export function imageUrlError(url) {
  if (/^\s*http:\/\//i.test(url)) {
    return "Use an https:// link. Browsers block http:// images on secure sites.";
  }
  return isValidImageUrl(url)
    ? null
    : "Use a full link starting with https://, or a /path on this site.";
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

// Added to the address of every upload: resized and compressed, so a phone's
// full-size original (or an iPhone HEIC, which most browsers can't show) never
// reaches the storefront.
export const UPLOAD_DELIVERY = {
  image: "f_auto,q_auto,c_limit,w_1600",
  video: "f_auto:video,q_auto,c_limit,w_1280",
  icon: "f_png,c_fit,w_96,h_96",
};

const RESIZABLE = new RegExp(
  `^(https://res\\.cloudinary\\.com/[^/]+/image/upload/)(?:${UPLOAD_DELIVERY.image}/|${UPLOAD_DELIVERY.icon}/)?(v\\d+/.+)$`
);

// The same Cloudinary image at most `width` pixels wide. Null for other hosts,
// and for Cloudinary links with a crop or signature of their own to keep.
export function sizedImageUrl(url, width = 1600) {
  const match = RESIZABLE.exec(url);
  return match && `${match[1]}f_auto,q_auto,c_limit,w_${width}/${match[2]}`;
}

// The favicon as a square PNG for a phone's home screen, made from the original
// upload because the saved address is only 96px. `background` is a #rrggbb to
// fill behind it, and `scale` shrinks it to leave a margin. Null for other hosts.
export function appIconUrl(url, size, { background, scale = 1 } = {}) {
  const match = RESIZABLE.exec(url);
  if (!match) return null;
  const inner = Math.round(size * scale);
  const fill = background ? `rgb:${background.slice(1)}` : "transparent";
  return `${match[1]}c_fit,w_${inner},h_${inner}/c_pad,w_${size},h_${size},b_${fill},f_png/${match[2]}`;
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
