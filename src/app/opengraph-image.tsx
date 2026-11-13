import { ImageResponse } from "next/og";
import { profile } from "@/config/profile";

export const alt = `${profile.fullName} — ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b0b0a", color: "#efe9dd", padding: 72, position: "relative" }}>
        <div style={{ position: "absolute", left: 300, top: 260, width: 800, height: 800, borderRadius: 9999, background: "radial-gradient(closest-side, rgba(227,168,87,0.55), rgba(227,168,87,0.08) 60%, transparent 72%)", display: "flex" }} />
        <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: "#9a9488" }}>Portfolio · Frontend Software Engineer</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 200, lineHeight: 0.9, letterSpacing: -6, display: "flex" }}>{profile.name}</div>
          <div style={{ fontSize: 40, color: "#d9d2c3", marginTop: 24, display: "flex" }}>{profile.role}</div>
        </div>
      </div>
    ),
    size,
  );
}
