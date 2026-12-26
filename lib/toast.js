const TOAST_EVENT = "coffeemug:toast";

// action: { label, href } for a link, or { label, onClick } for a button.
export function showToast(message, action) {
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, { detail: { message, action } })
  );
}

export function onToast(callback) {
  const listener = (event) => callback(event.detail);
  window.addEventListener(TOAST_EVENT, listener);
  return () => window.removeEventListener(TOAST_EVENT, listener);
}
