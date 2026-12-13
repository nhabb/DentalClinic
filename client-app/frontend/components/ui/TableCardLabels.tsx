"use client";

import { useEffect } from "react";

/**
 * Copies each column heading of a `table.table-cards` onto that column's
 * cells as `data-label`, so on a phone (globals.css) every row reads as a
 * card of "Heading  value" lines. Mounted once in the admin layout; watches
 * the page so rows loaded later are labelled too. React never sets
 * data-label on these cells, so it leaves the attribute alone.
 */
export function TableCardLabels() {
  useEffect(() => {
    let frame = 0;
    const label = () => {
      frame = 0;
      for (const table of document.querySelectorAll<HTMLTableElement>("table.table-cards")) {
        const headings = Array.from(table.querySelectorAll("thead th")).map((th) => th.textContent?.trim() ?? "");
        for (const row of table.querySelectorAll<HTMLTableRowElement>("tbody tr")) {
          let column = 0;
          for (const cell of Array.from(row.cells)) {
            const heading = headings[column] ?? "";
            if (heading && cell.dataset.label !== heading) cell.dataset.label = heading;
            if (!heading && cell.dataset.label !== undefined) delete cell.dataset.label;
            column += cell.colSpan || 1;
          }
        }
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(label);
    };
    schedule();
    const watcher = new MutationObserver(schedule);
    watcher.observe(document.body, { childList: true, subtree: true });
    return () => {
      watcher.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
