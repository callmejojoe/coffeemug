const SHARE_EVENT = "coffeemug:share";

// Opens the in-app share box (components/ShareDialog.jsx). action is an extra
// link to offer in it: { label, href }.
export function shareLink(path, title, action) {
  const url = `${window.location.origin}${path}`;
  window.dispatchEvent(
    new CustomEvent(SHARE_EVENT, { detail: { url, title, action } })
  );
}

export function onShare(handle) {
  const listener = (event) => handle(event.detail);
  window.addEventListener(SHARE_EVENT, listener);
  return () => window.removeEventListener(SHARE_EVENT, listener);
}

export function shareProduct({ slug, title }) {
  return shareLink(`/products/${slug}`, title);
}
