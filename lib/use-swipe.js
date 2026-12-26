"use client";

import { useRef } from "react";

const MIN_DISTANCE = 40;

// Spread the result on an element to call onSwipe(1) for a swipe to the next
// item (leftwards) and onSwipe(-1) for the previous one. Give the element
// `touch-action: pan-y pinch-zoom`, so the browser leaves sideways moves to us.
export function useSwipe(onSwipe) {
  const start = useRef(null);

  return {
    onTouchStart(event) {
      const [touch] = event.touches;
      // A second finger means pinching, not swiping.
      start.current =
        event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
    },
    onTouchEnd(event) {
      if (!start.current) return;
      const [touch] = event.changedTouches;
      const x = touch.clientX - start.current.x;
      const y = touch.clientY - start.current.y;
      start.current = null;
      if (Math.abs(x) > MIN_DISTANCE && Math.abs(x) > Math.abs(y) * 1.5) {
        onSwipe(x < 0 ? 1 : -1);
      }
    },
  };
}
