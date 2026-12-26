// Lets the browser's Back button close dialogs. Each open dialog gets one
// history entry on the same URL, and settle() keeps the two counts equal.
const openDialogs = []; // close functions, the top dialog last
let entries = 0;
let timer;

function settle() {
  if (entries > openDialogs.length) {
    const extra = entries - openDialogs.length;
    entries = openDialogs.length;
    window.history.go(-extra);
  }
  while (entries < openDialogs.length) {
    entries += 1;
    window.history.pushState({ dialogDepth: entries }, "");
  }
}

// Waits a tick, so that one dialog replacing another needs no history change.
function settleSoon() {
  window.clearTimeout(timer);
  timer = window.setTimeout(settle);
}

function handlePopState(event) {
  entries = event.state?.dialogDepth || 0;
  // A dialog may refuse to close, for example to ask about unsaved changes.
  // settle() then gives it its entry back.
  if (openDialogs.length > entries) openDialogs.at(-1)();
  settleSoon();
}

// Returns a function to call once the dialog has closed.
export function trackDialog(close) {
  if (openDialogs.length === 0) {
    window.addEventListener("popstate", handlePopState);
  }
  openDialogs.push(close);
  settleSoon();
  return () => {
    openDialogs.splice(openDialogs.indexOf(close), 1);
    settleSoon();
  };
}

// Call when a link inside a dialog is followed. The link has to replace the
// dialog's history entry (<Link replace>), so there is nothing left to undo.
export function leaveDialogs() {
  entries = 0;
}
