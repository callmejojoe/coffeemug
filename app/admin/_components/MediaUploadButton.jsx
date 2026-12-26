"use client";

import { useEffect, useRef } from "react";
import { UploadIcon } from "@/components/Icons";
import { UPLOAD_DELIVERY } from "@/lib/images";
import styles from "./ProductFormEditor.module.css";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY;
const IS_CONFIGURED = Boolean(CLOUD_NAME && API_KEY);

const WIDGET_SCRIPT = "https://upload-widget.cloudinary.com/global/all.js";

const MB = 1000 * 1000;

// Matches the widget's popup to the tokens in globals.css.
const WIDGET_PALETTE = {
  window: "#EAE8E4",
  windowBorder: "#57534E", // also the "Drag and drop" text
  sourceBg: "#EAE8E4",
  tabIcon: "#1E1C1A",
  menuIcons: "#57534E",
  textDark: "#1E1C1A",
  textLight: "#1E1C1A", // label on the peach button
  link: "#F4A282", // also the Browse button
  action: "#F4A282",
  inactiveTabIcon: "#6B6660",
  inProgress: "#F4A282",
  complete: "#57534E",
  error: "#F4A282", // background behind dark error text
};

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
  const widgetMaxFiles = useRef(null);
  const isMounted = useRef(false);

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
        title="Add CLOUDINARY_URL (see the README) to turn on uploads"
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
      // The limit can't be changed on a widget that already exists.
      if (widget.current && widgetMaxFiles.current !== maxFiles) {
        widget.current.destroy();
        widget.current = null;
      }
      widgetMaxFiles.current = maxFiles;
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
          styles: { palette: WIDGET_PALETTE },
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
