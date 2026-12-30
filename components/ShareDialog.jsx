"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { leaveDialogs } from "@/lib/dialog-history";
import { onShare } from "@/lib/share";
import Dialog from "./Dialog";
import { CheckIcon, CloseIcon } from "./Icons";
import styles from "./ShareDialog.module.css";

// In place of the phone's share sheet.
export default function ShareDialog() {
  const [share, setShare] = useState(null);
  const [copied, setCopied] = useState(null); // true, false if it failed

  useEffect(
    () =>
      onShare((detail) => {
        setCopied(null);
        setShare(detail);
      }),
    []
  );

  if (!share) return null;
  const { url, title, action } = share;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Dialog
      onClose={() => setShare(null)}
      className={styles.card}
      aria-labelledby="share-title"
    >
      <div className={styles.header}>
        <h2 id="share-title" className={styles.title}>
          Share
        </h2>
        <button
          type="button"
          className={styles.close}
          onClick={() => setShare(null)}
          aria-label="Close share"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      <p className={styles.name}>{title}</p>
      <p className={styles.url}>{url}</p>
      {copied === false ? (
        <p className={styles.note} role="alert">
          Couldn&apos;t copy. Press and hold the link to copy it.
        </p>
      ) : null}

      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={copy}>
          {copied ? <CheckIcon size={18} /> : null}
          <span role="status">{copied ? "Link copied" : "Copy link"}</span>
        </button>
        <a
          className={styles.secondary}
          href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Send on WhatsApp
        </a>
        {action ? (
          <Link
            href={action.href}
            replace
            className={styles.secondary}
            onClick={() => {
              leaveDialogs();
              setShare(null);
            }}
          >
            {action.label}
          </Link>
        ) : null}
      </div>
    </Dialog>
  );
}
