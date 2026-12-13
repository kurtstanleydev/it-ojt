import type * as THREE from "three";
import { loadCachedLogoImage, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Iconic protruding illuminated 7-Eleven-style square/trapezoid storefront lightbox. */
export function createSevenLogoBoxTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, 256, 256);
      // Outer subtle border
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 248);
      // Inner iconic forest green shield box
      ctx.fillStyle = "#008163";
      ctx.beginPath();
      ctx.roundRect(22, 18, 212, 186, 18);
      ctx.fill();
      // Giant stylized '7' — orange curving top + crimson stem
      ctx.fillStyle = "#F48120";
      ctx.beginPath();
      ctx.moveTo(64, 42);
      ctx.lineTo(190, 42);
      ctx.lineTo(190, 74);
      ctx.quadraticCurveTo(156, 78, 146, 108);
      ctx.lineTo(106, 108);
      ctx.quadraticCurveTo(118, 76, 134, 70);
      ctx.lineTo(64, 70);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#EE2526";
      ctx.beginPath();
      ctx.moveTo(104, 138);
      ctx.lineTo(144, 138);
      ctx.lineTo(140, 190);
      ctx.lineTo(98, 190);
      ctx.closePath();
      ctx.fill();
      // Crisp white ribbon cutting cleanly through the 7 with green EVELYN text
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(28, 104, 200, 38);
      ctx.fillStyle = "#008163";
      ctx.font = "900 32px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EVELYN", 128, 124);
      // Bottom 24/7 Convenience footer strip
      ctx.fillStyle = "#EE2526";
      ctx.font = "900 20px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("OPEN 24 HOURS", 128, 228);
    },
    { anisotropy },
  );
}

/** Iconic vertical roadside Jollibee-style pylon signboard graphic. */
export function createJabiliPylonTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = makeCanvasTexture(
    three,
    512,
    640,
    (ctx) => {
      ctx.scale(2, 2);
      ctx.fillStyle = "#E31837";
      ctx.fillRect(0, 0, 256, 320);
      ctx.strokeStyle = "#FFC72C";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 246, 310);

      // Instant fallback bee face emblem in upper half (upgraded live to Nano Banana WebP)
      const cx = 128;
      const cy = 112;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx, cy, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#E31837";
      ctx.beginPath();
      ctx.arc(cx, cy, 59, 0, Math.PI * 2);
      ctx.fill();
      // Chef hat
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx, cy - 30, 19, 0, Math.PI * 2);
      ctx.arc(cx - 16, cy - 22, 14, 0, Math.PI * 2);
      ctx.arc(cx + 16, cy - 22, 14, 0, Math.PI * 2);
      ctx.fill();
      // Yellow bee head
      ctx.fillStyle = "#FFD43B";
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1E1B18";
      ctx.beginPath();
      ctx.arc(cx - 11, cy + 2, 5, 0, Math.PI * 2);
      ctx.arc(cx + 11, cy + 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1E1B18";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Playful bold wordmark
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 52px ui-rounded, 'SF Pro Rounded', ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("JABILI", cx, 218);

      // Yellow Drive-Thru pill at base
      ctx.fillStyle = "#FFC72C";
      ctx.beginPath();
      ctx.roundRect(28, 256, 200, 38, 18);
      ctx.fill();
      ctx.fillStyle = "#B91C1C";
      ctx.font = "900 20px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("DRIVE-THRU", cx, 275);
    },
    { anisotropy },
  );

  void loadCachedLogoImage("/images/world/logos/jabili-logo.webp").then((img) => {
    if (!img) return;
    const canvas = tex.image as HTMLCanvasElement | undefined;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(256, 224, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, 122, 90, 268, 268);
    tex.needsUpdate = true;
  });

  return tex;
}

/** Crisp Drive-Thru directional canopy banner or clearance stripe. */
export function createDriveThruBannerTexture(
  three: typeof THREE,
  label: string,
  bgHex: string,
  textHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    64,
    (ctx) => {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 256, 64);
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 60);
      ctx.fillStyle = textHex;
      ctx.font = "900 28px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 128, 33);
    },
    { anisotropy },
  );
}

/** Illuminated blue 24/7 sidewalk ATM header banner. */
export function createAtmHeaderTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    192,
    64,
    (ctx) => {
      ctx.fillStyle = "#1D4ED8";
      ctx.fillRect(0, 0, 192, 64);
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(0, 54, 192, 10);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 28px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ATM · 24/7", 96, 30);
    },
    { anisotropy },
  );
}

/** Painted wooden directional arrow plank for the central plaza signpost. */
export function createSignpostPlankTexture(
  three: typeof THREE,
  text: string,
  accentHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    64,
    (ctx) => {
      ctx.fillStyle = "#EAD1A8";
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 22, 64);
      ctx.strokeStyle = "#8C5A3B";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 60);
      ctx.fillStyle = "#2D1E14";
      ctx.font = "900 24px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 136, 33);
    },
    { anisotropy },
  );
}
