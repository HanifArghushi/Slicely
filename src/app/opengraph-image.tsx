import { ImageResponse } from "next/og"

export const alt = "Slicely, a portfolio demo of a pizza ordering system"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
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
          background: "#111827",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 160, fontWeight: 800, letterSpacing: -4 }}>
          <span>Slice</span>
          <span style={{ color: "#ef4444" }}>ly</span>
        </div>
        <div style={{ fontSize: 40, color: "#d1d5db", marginTop: 16 }}>
          Online pizza ordering, FI / EN
        </div>
        <div style={{ fontSize: 28, color: "#9ca3af", marginTop: 40 }}>
          Portfolio demo, not a real restaurant.
        </div>
      </div>
    ),
    size
  )
}
