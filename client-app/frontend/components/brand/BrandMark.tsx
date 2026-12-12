"use client";

import { useId } from "react";

/**
 * The Basmaflow mark: a smile (basma) under a wave (flow), on a tile that
 * runs from the brand blue into lagoon teal. The wordmark stays in Latin
 * letters in every language.
 *
 * Identical copy in super-admin-app/frontend/components/brand/BrandMark.tsx.
 */
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--color-brand-500)" />
          <stop offset="1" stopColor="var(--color-leaf-400)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id}-tile)`} />
      <path
        d="M8.5 11.2c2.5-1.7 5-1.7 7.5 0s5 1.7 7.5 0"
        fill="none"
        stroke="white"
        strokeOpacity="0.7"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M9 16.5c2.4 5.2 11.6 5.2 14 0" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <span className="flex items-center gap-2.5" dir="ltr" lang="en">
      <BrandMark />
      <span
        className={`font-display text-xl font-semibold tracking-tight ${
          tone === "light" ? "text-white" : "text-ink-900"
        }`}
      >
        Basma<span className={tone === "light" ? "text-leaf-300" : "text-leaf-500"}>flow</span>
      </span>
    </span>
  );
}
