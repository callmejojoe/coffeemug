import { showToast } from "./toast";

// Opens the phone's share sheet, or copies the link where there isn't one.
export async function shareProduct({ slug, title }) {
  const url = `${window.location.origin}/products/${slug}`;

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
    showToast("Link copied.");
  } catch {
    showToast(`Copy this link: ${url}`);
  }
}
