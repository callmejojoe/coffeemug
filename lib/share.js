import { showToast } from "./toast";

// Opens the phone's share sheet, or copies the link where there isn't one.
// action is an optional one for the "copied" message, as in showToast().
export async function shareLink(path, title, action) {
  const url = `${window.location.origin}${path}`;

  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error.name === "AbortError") return; // closed without sharing
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    showToast("Link copied.", action);
  } catch {
    showToast(`Copy this link: ${url}`);
  }
}

export function shareProduct({ slug, title }) {
  return shareLink(`/products/${slug}`, title);
}
