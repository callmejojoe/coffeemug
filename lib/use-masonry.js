"use client";

import { useEffect } from "react";

// Closes the gaps that cards of different heights leave in a CSS grid. The grid
// still decides the order, so cards read across the rows, unlike CSS columns.
// Give each item `position: relative`. `items` is what the grid shows.
export function useMasonry(gridRef, items) {
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cells = [...grid.children];

    function layout() {
      const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
      const heights = cells.map((cell) => cell.offsetHeight);
      const bottoms = Array(columns).fill(0); // where each column ends so far
      let rowTop = 0; // where the grid puts the current row

      for (let start = 0; start < cells.length; start += columns) {
        const row = heights.slice(start, start + columns);
        row.forEach((height, column) => {
          cells[start + column].style.top = `${bottoms[column] - rowTop}px`;
          bottoms[column] += height;
        });
        rowTop += Math.max(...row);
      }
      grid.style.height = `${Math.max(...bottoms)}px`;
    }

    const observer = new ResizeObserver(layout);
    observer.observe(grid);
    cells.forEach((cell) => observer.observe(cell));
    return () => {
      observer.disconnect();
      grid.style.height = "";
    };
  }, [gridRef, items]);
}
