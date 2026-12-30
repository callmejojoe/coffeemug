"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { useThemeMode } from "@/lib/use-theme-mode";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

// How long the script may take before the shopper is told about it.
const SLOW_MS = 10_000;

export const isBotCheckOn = Boolean(SITE_KEY);

let scriptPromise;

function loadScript() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => {
      script.remove();
      scriptPromise = undefined;
      reject(new Error("Could not load the bot check"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

// Cloudflare Turnstile. onToken gets a token that works once, or "" when it
// stops being valid. Change `key` to get a fresh one. onError can run before a
// token still arrives: a slow script keeps loading, and Cloudflare retries.
export default function BotCheck({ onToken, onError }) {
  const container = useRef(null);
  const handleToken = useEffectEvent((token) => onToken(token));
  const handleError = useEffectEvent(() => onError());
  const [mode] = useThemeMode();
  const currentMode = useEffectEvent(() => mode);

  useEffect(() => {
    if (!SITE_KEY) return;
    let widgetId;
    let isActive = true;
    const slowTimer = setTimeout(() => handleError(), SLOW_MS);

    loadScript()
      .then((turnstile) => {
        clearTimeout(slowTimer);
        if (!isActive) return;
        widgetId = turnstile.render(container.current, {
          sitekey: SITE_KEY,
          size: "flexible",
          theme: currentMode(),
          callback: (token) => handleToken(token),
          "expired-callback": () => handleToken(""),
          "error-callback": () => {
            handleError();
            return true;
          },
        });
      })
      .catch(() => {
        clearTimeout(slowTimer);
        if (isActive) handleError();
      });

    return () => {
      isActive = false;
      clearTimeout(slowTimer);
      if (widgetId) window.turnstile.remove(widgetId);
    };
  }, []);

  return SITE_KEY ? <div ref={container} /> : null;
}
