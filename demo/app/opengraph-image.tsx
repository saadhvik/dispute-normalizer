import { ImageResponse } from "next/og";

export const alt = "Dispute Normalizer: any language in, one checked case out";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#14409f", color: "#fff", padding: 72 }}>
        <div style={{ display: "flex", fontSize: 34 }}>Dispute Normalizer</div>
        <div style={{ display: "flex", fontSize: 92, lineHeight: 1.05, letterSpacing: -3, maxWidth: 960 }}>Any language in. One checked case out.</div>
        <div style={{ display: "flex", gap: 20, fontSize: 32 }}>
          <div style={{ display: "flex", background: "#ffe0dc", color: "#b3201c", padding: "12px 24px" }}>Human review</div>
          <div style={{ display: "flex", background: "#ffecc2", color: "#7d4a00", padding: "12px 24px" }}>Ask the customer</div>
          <div style={{ display: "flex", background: "#dcf3e6", color: "#0a6b43", padding: "12px 24px" }}>Proceed</div>
        </div>
      </div>
    ),
    size,
  );
}
