import { ImageResponse } from "next/og";

/**
 * The picture shown when basmaflow.com is shared (WhatsApp, Facebook,
 * LinkedIn, X) and that search engines may show beside it. Every page without
 * its own image inherits it.
 */
export const alt =
  "Basmaflow, dental clinic software: appointments, dental charts, billing and WhatsApp reminders";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FEATURES = [
  "Appointments",
  "Dental chart",
  "Quotes & billing",
  "WhatsApp reminders",
];

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        // Matches the light website; an image cannot read the theme's CSS variables.
        background: "#ffffff",
        color: "#131823",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 32 32">
            <defs>
              <linearGradient
                id="tile"
                x1="0"
                y1="0"
                x2="32"
                y2="32"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0" stopColor="#3b82f6" />
                <stop offset="1" stopColor="#41a8ad" />
              </linearGradient>
            </defs>
            <rect width="32" height="32" rx="9" fill="url(#tile)" />
            <path
              d="M8.5 11.2c2.5-1.7 5-1.7 7.5 0s5 1.7 7.5 0"
              fill="none"
              stroke="#fff"
              strokeOpacity="0.7"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M9 16.5c2.4 5.2 11.6 5.2 14 0"
              fill="none"
              stroke="#fff"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </svg>
          <div
            style={{
              display: "flex",
              fontSize: 44,
              fontWeight: 700,
              letterSpacing: -1,
            }}
          >
            Basma<span style={{ color: "#288d93" }}>flow</span>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            color: "#5d6576",
          }}
        >
          basmaflow.com
        </div>
      </div>

      <div
        style={{
          display: "flex",
          maxWidth: 980,
          fontSize: 68,
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: -1.5,
        }}
      >
        Dental clinic software that books, reminds, charts and invoices
      </div>

      <div
        style={{
          display: "flex",
          paddingTop: 28,
          borderTop: "2px solid #e5e7eb",
          fontSize: 26,
          color: "#3b4252",
        }}
      >
        {FEATURES.join("  ·  ")}
      </div>
    </div>,
    size,
  );
}
