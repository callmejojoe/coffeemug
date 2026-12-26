"use client";

import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { trackDialog } from "@/lib/dialog-history";
import styles from "./Dialog.module.css";

// A modal built on <dialog>, which keeps focus inside, blocks the page behind,
// and gives focus back afterwards. Render it to open it. Escape, Back, and a
// click outside call onClose, which may leave it open.
export default function Dialog({ onClose, className, children, ...rest }) {
  const ref = useRef(null);
  const pressedOutside = useRef(false);
  const requestClose = useEffectEvent(() => onClose());

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const untrack = trackDialog(() => requestClose());
    return () => {
      untrack();
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation(); // not for the dialog underneath
        event.preventDefault();
        onClose();
      }}
      onCancel={(event) => {
        // Android's Back gesture arrives here.
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onClose={(event) => {
        event.stopPropagation();
        // The browser can close a dialog without asking. If it should still be
        // open, onClose decides, and it is shown again when it stays.
        if (!ref.current || ref.current.open) return;
        onClose();
        window.setTimeout(() => {
          if (ref.current && !ref.current.open) ref.current.showModal();
        });
      }}
      onMouseDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === event.currentTarget) {
          onClose();
        }
      }}
      {...rest}
    >
      <div className={className}>{children}</div>
    </dialog>
  );
}
