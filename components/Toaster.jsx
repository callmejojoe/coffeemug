"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { leaveDialogs } from "@/lib/dialog-history";
import { onToast } from "@/lib/toast";
import { CloseIcon } from "./Icons";
import styles from "./Toaster.module.css";

const VISIBLE_MS = 6000;

// Shows the latest showToast() message at the bottom of the screen.
export default function Toaster() {
  const [toast, setToast] = useState(null);

  useEffect(
    () =>
      onToast((detail) => {
        // Everything outside an open dialog is covered and can't be clicked,
        // so the toast has to go inside it.
        const dialog = [...document.querySelectorAll("dialog[open]")].at(-1);
        setToast({ ...detail, dialog });
      }),
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  const { message, action, dialog } = toast;

  return createPortal(
    <div className={styles.toast} role="status">
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.message}>{message}</span>

      {action?.href ? (
        <Link
          href={action.href}
          replace={Boolean(dialog)}
          className={styles.action}
          onClick={() => {
            if (dialog) leaveDialogs();
            setToast(null);
          }}
        >
          {action.label}
        </Link>
      ) : action ? (
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            action.onClick();
            setToast(null);
          }}
        >
          {action.label}
        </button>
      ) : null}

      <button
        type="button"
        className={styles.close}
        onClick={() => setToast(null)}
        aria-label="Dismiss message"
      >
        <CloseIcon size={14} />
      </button>
    </div>,
    dialog || document.body
  );
}
