"use client";

import { createContext, useContext } from "react";

const SettingsContext = createContext(null);

export function SettingsProvider({ settings, children }) {
  return <SettingsContext value={settings}>{children}</SettingsContext>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
