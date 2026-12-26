"use client";

import { useRef, useState } from "react";

const EDGE = 90; // px from the top or bottom of the screen where it scrolls
const SCROLL_SPEED = 10; // px per frame

function findScroller(element) {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return document.scrollingElement;
}

// Drag to reorder with a mouse, pen, or finger. Put `listRef` on the element
// whose children are the rows, and call startDrag(event, index) when a handle is
// pressed. Handles need `touch-action: none`. onMove(from, to) is called during the drag.
export function useDragReorder(onMove) {
  const listRef = useRef(null);
  const [draggedIndex, setDraggedIndex] = useState(null);

  function startDrag(event, startIndex) {
    if (event.button !== 0) return;
    event.preventDefault(); // no text selection
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);

    const scroller = findScroller(handle);
    let index = startIndex;
    let y = event.clientY;
    let frame;
    setDraggedIndex(index);

    function moveTo(next) {
      onMove(index, next);
      index = next;
      setDraggedIndex(next);
    }

    // Runs every frame, because scrolling moves rows under a still pointer.
    function step() {
      const rows = [...listRef.current.children];
      const middle = (row) => {
        const box = row.getBoundingClientRect();
        return box.top + box.height / 2;
      };
      if (index > 0 && y < middle(rows[index - 1])) moveTo(index - 1);
      else if (index < rows.length - 1 && y > middle(rows[index + 1])) {
        moveTo(index + 1);
      }

      if (y < EDGE) scroller.scrollBy(0, -SCROLL_SPEED);
      else if (y > window.innerHeight - EDGE)
        scroller.scrollBy(0, SCROLL_SPEED);
      frame = window.requestAnimationFrame(step);
    }

    function handlePointerMove(moveEvent) {
      y = moveEvent.clientY;
    }

    function stop() {
      window.cancelAnimationFrame(frame);
      handle.removeEventListener("pointermove", handlePointerMove);
      handle.removeEventListener("lostpointercapture", stop);
      setDraggedIndex(null);
    }

    handle.addEventListener("pointermove", handlePointerMove);
    handle.addEventListener("lostpointercapture", stop); // also after a cancel
    frame = window.requestAnimationFrame(step);
  }

  return { listRef, draggedIndex, startDrag };
}
