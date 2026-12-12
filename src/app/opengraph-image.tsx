import { ImageResponse } from "next/og";

export const alt = "CodvianTech — Software Development Company in Karachi, Pakistan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #090D16 0%, #0F1B33 60%, #0B2A3A 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 30, color: "#22D3EE", letterSpacing: 4 }}>
          CODVIANTECH
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>Software Development Company</div>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1, color: "#60A5FA" }}>in Karachi, Pakistan</div>
          <div style={{ marginTop: 32, fontSize: 30, color: "#CBD5E1" }}>
            Custom Software · Web & Mobile Apps · ERP & POS · Cloud & DevOps
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#94A3B8" }}>www.codviantech.com</div>
      </div>
    ),
    size,
  );
}
