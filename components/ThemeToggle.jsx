"use client";

import { useThemeMode } from "@/lib/use-theme-mode";
import { MoonIcon, SunIcon } from "./Icons";
import { useSettings } from "./SettingsProvider";
import styles from "./ThemeToggle.module.css";

// Shown only when the owner lets visitors switch.
export default function ThemeToggle() {
  const { theme } = useSettings();
  const [mode, setMode] = useThemeMode();
  if (!theme.visitorToggle) return null;

  const next = mode === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      className={styles.btn}
      onClick={() => setMode(next)}
      aria-label={`Switch to ${next} mode`}
    >
      {next === "light" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}
