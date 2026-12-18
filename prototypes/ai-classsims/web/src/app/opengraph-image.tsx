import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "AI-ClassSims — Elementary School Classroom Simulation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 72, fontWeight: 700, color: "#fff", letterSpacing: "-2px" }}>
          AI-ClassSims
        </div>
        <div style={{ fontSize: 28, color: "#bfdbfe", marginTop: 16, textAlign: "center", maxWidth: 820 }}>
          Practice classroom management with AI student personas
        </div>
      </div>
    ),
    { ...size },
  );
}
