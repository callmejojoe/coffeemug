"use client";

import { useEffect, useEffectEvent, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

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
// stops being valid. Change `key` to get a fresh one.
export default function BotCheck({ onToken, onError }) {
  const container = useRef(null);
  const handleToken = useEffectEvent((token) => onToken(token));
  const handleError = useEffectEvent(() => onError());

  useEffect(() => {
    if (!SITE_KEY) return;
    let widgetId;
    let isActive = true;

    loadScript()
      .then((turnstile) => {
        if (!isActive) return;
        widgetId = turnstile.render(container.current, {
          sitekey: SITE_KEY,
          size: "flexible",
          callback: (token) => handleToken(token),
          "expired-callback": () => handleToken(""),
          "error-callback": () => {
            handleError();
            return true;
          },
        });
      })
      .catch(() => handleError());

    return () => {
      isActive = false;
      if (widgetId) window.turnstile.remove(widgetId);
    };
  }, []);

  return SITE_KEY ? <div ref={container} /> : null;
}
