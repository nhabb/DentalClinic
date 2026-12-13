"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

/** Where a dragged button sits: its top-left corner, in pixels from the window's. */
type Spot = { x: number; y: number };

/** Movement under this many pixels is a tap, not a drag. */
const TAP_SLOP = 6;
/** Space kept from the window's edges, and above a phone's bottom bar. */
const EDGE = 12;
const PHONE_BAR = 84;

function clamp(spot: Spot, size: number): Spot {
  const phone = window.innerWidth < 1024;
  const maxX = window.innerWidth - size - EDGE;
  const maxY = window.innerHeight - size - (phone ? PHONE_BAR : EDGE);
  return { x: Math.min(Math.max(EDGE, spot.x), maxX), y: Math.min(Math.max(EDGE, spot.y), maxY) };
}

/**
 * A floating button the user can drag out of the way: it follows the finger
 * or mouse, snaps to the nearer side on release, and is remembered in this
 * browser. A tap (barely any movement) still counts as a tap. Until it is
 * moved, the button keeps its place from its own classes.
 */
export function useDraggableSpot(storageKey: string, size: number, onTap: () => void) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const drag = useRef<{ startX: number; startY: number; from: Spot; moved: boolean } | null>(null);

  // The remembered place, kept inside the window when it is resized or turned.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setSpot(clamp(JSON.parse(saved) as Spot, size));
    } catch {
      /* no storage: the default place */
    }
    const keepInside = () => setSpot((s) => (s ? clamp(s, size) : s));
    window.addEventListener("resize", keepInside);
    return () => window.removeEventListener("resize", keepInside);
  }, [storageKey, size]);

  const onPointerDown = useCallback((e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    drag.current = { startX: e.clientX, startY: e.clientY, from: { x: box.left, y: box.top }, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (!d.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
      d.moved = true;
      setSpot(clamp({ x: d.from.x + dx, y: d.from.y + dy }, size));
    },
    [size],
  );

  const onPointerUp = useCallback(() => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      onTap();
      return;
    }
    // Snap to the nearer side, where it covers the least.
    setSpot((s) => {
      if (!s) return s;
      const left = s.x + size / 2 < window.innerWidth / 2;
      const snapped = clamp({ x: left ? EDGE : window.innerWidth, y: s.y }, size);
      try {
        localStorage.setItem(storageKey, JSON.stringify(snapped));
      } catch {
        /* not remembered, still moved */
      }
      return snapped;
    });
  }, [onTap, size, storageKey]);

  return {
    /** Inline position once moved; until then the button's classes place it. */
    style: spot ? { left: spot.x, top: spot.y, right: "auto", bottom: "auto" } : undefined,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: () => (drag.current = null) },
  };
}
