import { ImageResponse } from "next/og";

export const alt = "Dispute Normalizer: turn order disputes in any language into checked cases";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b1a30", color: "#fff", padding: 76 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 34 }}>
          <svg width="56" height="56" viewBox="0 0 28 28">
            <rect width="28" height="28" rx="6" fill="#0b57c4" />
            <path d="M6 8h4.5L16 14h6M6 20h4.5L16 14M6 14h10" fill="none" stroke="#fff" strokeWidth="2.2" />
          </svg>
          Dispute Normalizer
        </div>
        <div style={{ display: "flex", fontSize: 70, lineHeight: 1.14, letterSpacing: -2, maxWidth: 860 }}>
          Turn order disputes in any language into checked cases
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#b4c2d6" }}>The model proposes. Code decides.</div>
      </div>
    ),
    size,
  );
}
