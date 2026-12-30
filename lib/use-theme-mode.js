"use client";

import { useSyncExternalStore } from "react";
import { useSettings } from "@/components/SettingsProvider";
import { THEME_KEY, THEME_MODES } from "./theme";

const THEME_EVENT = "coffeemug:theme-updated";

function showMode(mode, theme) {
  document.documentElement.dataset.theme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme[mode].background;
  window.dispatchEvent(new CustomEvent(THEME_EVENT));
}

// The mode on screen: the visitor's choice if the owner allows one, else the
// store's own. Returns [mode, setMode].
export function useThemeMode() {
  const { theme } = useSettings();

  function subscribe(onChange) {
    // A choice made in another tab.
    const onStorage = (event) => {
      if (event.key === THEME_KEY && THEME_MODES.includes(event.newValue)) {
        showMode(event.newValue, theme);
      }
    };
    window.addEventListener(THEME_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }

  const mode = useSyncExternalStore(
    subscribe,
    () =>
      (theme.visitorToggle && document.documentElement.dataset.theme) ||
      theme.mode,
    () => theme.mode
  );

  function setMode(next) {
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage is blocked, so the choice lasts until the page is reloaded.
    }
    showMode(next, theme);
  }

  return [mode, setMode];
}
