"use client";

import { useEffect, useRef } from "react";
import styles from "./Tooltip.module.css";

const GAP = 8;

// Shows the data-tooltip of whatever the mouse or keyboard is on, in place of
// the browser's own title bubbles. A popover, so it sits above open dialogs.
export default function Tooltip() {
  const ref = useRef(null);

  useEffect(() => {
    const tip = ref.current;
    if (!tip.showPopover) return;

    function hide() {
      if (tip.matches(":popover-open")) tip.hidePopover();
    }

    function show(target) {
      hide();
      tip.textContent = target.dataset.tooltip;
      tip.showPopover();
      const box = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = tip;
      const left = box.left + box.width / 2 - width / 2;
      const top = box.top - height - GAP;
      tip.style.left = `${Math.max(
        GAP,
        Math.min(left, window.innerWidth - width - GAP)
      )}px`;
      tip.style.top = `${top < GAP ? box.bottom + GAP : top}px`;
    }

    const find = (node) => node.closest?.("[data-tooltip]");

    function onOver(event) {
      const target = find(event.target);
      if (event.pointerType === "mouse" && target) show(target);
    }
    function onOut(event) {
      const target = find(event.target);
      if (target && !target.contains(event.relatedTarget)) hide();
    }
    function onFocus(event) {
      const target = find(event.target);
      if (target && event.target.matches(":focus-visible")) show(target);
    }

    const listeners = [
      ["pointerover", onOver],
      ["pointerout", onOut],
      ["focusin", onFocus],
      ["focusout", hide],
      ["pointerdown", hide],
      ["keydown", hide],
      ["scroll", hide],
    ];
    for (const [type, listener] of listeners) {
      document.addEventListener(type, listener, true);
    }
    return () => {
      for (const [type, listener] of listeners) {
        document.removeEventListener(type, listener, true);
      }
    };
  }, []);

  return <div ref={ref} popover="manual" role="tooltip" className={styles.tip} />;
}
