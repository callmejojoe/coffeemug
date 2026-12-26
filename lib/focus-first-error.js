// Takes the user to the first field marked aria-invalid. Call it once the page
// shows the errors, which for React means after flushSync().
export function focusFirstError(form) {
  const field = form.querySelector('[aria-invalid="true"]');
  field?.scrollIntoView({ block: "center" });
  field?.focus({ preventScroll: true });
}
