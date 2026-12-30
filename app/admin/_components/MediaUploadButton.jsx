"use client";

import { useEffect, useRef } from "react";
import { UploadIcon } from "@/components/Icons";
import { useSettings } from "@/components/SettingsProvider";
import { UPLOAD_DELIVERY } from "@/lib/images";
import { themeVars } from "@/lib/theme";
import { useThemeMode } from "@/lib/use-theme-mode";
import styles from "./ProductFormEditor.module.css";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY;
const IS_CONFIGURED = Boolean(CLOUD_NAME && API_KEY);

const WIDGET_SCRIPT = "https://upload-widget.cloudinary.com/global/all.js";

const MB = 1000 * 1000;

// Matches the widget's popup to the store's colours.
function widgetPalette(colours, mode) {
  const vars = themeVars(colours, mode);
  const text = vars["--text-primary"];
  const muted = vars["--text-secondary"];
  const accent = vars["--accent"];
  return {
    window: vars["--bg"],
    windowBorder: muted, // also the "Drag and drop" text
    sourceBg: vars["--bg"],
    tabIcon: text,
    menuIcons: muted,
    textDark: text,
    textLight: vars["--on-accent"], // label on the accent button
    link: accent, // also the Browse button
    action: accent,
    inactiveTabIcon: vars["--text-tertiary"],
    inProgress: accent,
    complete: muted,
    // Background behind the error text, which is textDark.
    error: vars["--bg"],
  };
}

let scriptPromise;

// Shared by every button on the page. A failed load can be retried.
function loadWidgetScript() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = WIDGET_SCRIPT;
    script.async = true;
    script.onload = () => resolve(window.cloudinary);
    script.onerror = () => {
      script.remove();
      scriptPromise = undefined;
      reject(new Error("Could not load the Cloudinary upload widget"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

async function signUpload(callback, paramsToSign) {
  try {
    const response = await fetch("/api/cloudinary/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paramsToSign }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    callback(result.signature);
  } catch (error) {
    callback(null, error);
  }
}

function describeError(error) {
  const reason =
    typeof error === "string" ? error : error?.statusText || error?.message;
  if (!reason) return "Upload failed. Please try again.";
  if (/missing permissions/i.test(reason)) {
    return "Upload failed. The Cloudinary API key in CLOUDINARY_URL isn't allowed to upload. Give the key a role that can create assets in Cloudinary, or use a different key.";
  }
  return `Upload failed. Cloudinary said: ${reason}`;
}

export default function MediaUploadButton({
  label,
  onUploaded,
  onError,
  multiple = false,
  maxFiles = null, // null means no limit
  allowVideo = false,
  isIcon = false,
  disabled = false,
}) {
  const widget = useRef(null);
  const widgetOptions = useRef(null);
  const isMounted = useRef(false);
  const { theme } = useSettings();
  const [mode] = useThemeMode();

  useEffect(() => {
    isMounted.current = true;
    // Get a head start; a failure here is reported when the button is clicked.
    if (IS_CONFIGURED) loadWidgetScript().catch(() => {});
    return () => {
      isMounted.current = false;
      widget.current?.destroy();
      widget.current = null;
    };
  }, []);

  if (!IS_CONFIGURED) {
    return (
      <button
        type="button"
        className={styles.smallBtn}
        data-tooltip="Add CLOUDINARY_URL (see the README) to turn on uploads"
        disabled
      >
        <UploadIcon size={16} />
        <span>Uploads not set up</span>
      </button>
    );
  }

  // The widget keeps the callbacks from the click that created it, so
  // onUploaded and onError must not read state directly.
  function handleResult(error, result) {
    if (error) {
      onError(describeError(error));
    } else if (result?.event === "success") {
      const { info } = result;
      const kind = isIcon ? "icon" : info.resource_type;
      onUploaded(
        info.secure_url.replace("/upload/", `/upload/${UPLOAD_DELIVERY[kind]}/`)
      );
    }
  }

  async function handleClick() {
    try {
      const cloudinary = await loadWidgetScript();
      if (!isMounted.current) return;
      // The limit and colours can't be changed on a widget that already exists.
      const palette = widgetPalette(theme[mode], mode);
      const options = JSON.stringify([maxFiles, palette]);
      if (widget.current && widgetOptions.current !== options) {
        widget.current.destroy();
        widget.current = null;
      }
      widgetOptions.current = options;
      widget.current ??= cloudinary.createUploadWidget(
        {
          cloudName: CLOUD_NAME,
          apiKey: API_KEY,
          uploadSignature: signUpload,
          folder: "store",
          sources: ["local", "camera"],
          multiple,
          maxFiles,
          resourceType: allowVideo ? "auto" : "image",
          clientAllowedFormats: allowVideo ? ["image", "video"] : ["image"],
          maxImageFileSize: 10 * MB,
          maxVideoFileSize: 40 * MB,
          styles: { palette },
        },
        handleResult
      );
      widget.current.open();
    } catch {
      onError(
        "Could not open the uploader. Check your connection or ad blocker, then try again."
      );
    }
  }

  return (
    <button
      type="button"
      className={styles.smallBtn}
      onClick={handleClick}
      disabled={disabled}
    >
      <UploadIcon size={16} />
      <span>{label}</span>
    </button>
  );
}
