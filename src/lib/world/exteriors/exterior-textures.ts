import type * as THREE from "three";
import { loadCachedLogoImage, makeCanvasTexture } from "@/lib/world/three-textures";

/** Vertical corrugated steel siding for modern industrial clubs (Moby Gym). */
export function createCorrugatedMetalTexture(
  three: typeof THREE,
  baseHex = "#293445",
  grooveHex = "#1A2230",
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);
      for (let x = 0; x < size; x += 16) {
        ctx.fillStyle = grooveHex;
        ctx.fillRect(x, 0, 5, size);
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        ctx.fillRect(x + 5, 0, 3, size);
        ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
        ctx.fillRect(x + 13, 0, 3, size);
      }
      // Subtle horizontal seam rivet lines
      ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
      ctx.fillRect(0, 62, size, 2);
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

/** Stacked architectural stone / travertine cladding for shop wainscots & piers. */
export function createStoneCladdingTexture(
  three: typeof THREE,
  baseHex = "#D8CFC2",
  mortarHex = "#A89E8F",
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, 0, size, size);
      const shades = [baseHex, "#E5DDD0", "#CFC5B6", "#DDD4C6"];
      const rowH = 22;
      for (let row = 0; row < 6; row += 1) {
        const y = row * rowH;
        let x = row % 2 === 0 ? 0 : -24;
        let col = 0;
        while (x < size) {
          const w = 36 + ((row * 7 + col * 13) % 3) * 14;
          ctx.fillStyle = shades[(row + col) % shades.length]!;
          ctx.fillRect(x + 2, y + 2, w - 4, rowH - 4);
          ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
          ctx.fillRect(x + 2, y + 2, w - 4, 2);
          x += w;
          col += 1;
        }
      }
    },
    { repeatX: 4, repeatY: 1, anisotropy },
  );
}

/** Radial stone medallion plaza floor around the central Wishing Pond. */
export function createPlazaMedallionTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      const cx = 256;
      const cy = 256;
      ctx.clearRect(0, 0, size, size);

      // Outer travertine border ring
      ctx.fillStyle = "#D8C9B0";
      ctx.beginPath();
      ctx.arc(cx, cy, 250, 0, Math.PI * 2);
      ctx.fill();

      // Main warm stone disc
      ctx.fillStyle = "#EFE6D6";
      ctx.beginPath();
      ctx.arc(cx, cy, 232, 0, Math.PI * 2);
      ctx.fill();

      // 16 radial keystone slices
      for (let i = 0; i < 16; i += 1) {
        const a1 = (Math.PI * 2 * i) / 16;
        const a2 = (Math.PI * 2 * (i + 1)) / 16;
        ctx.fillStyle = i % 2 === 0 ? "#E8DCC7" : "#F3EBDC";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 214, a1, a2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(138, 120, 96, 0.32)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Inner decorative mosaic accent ring
      ctx.strokeStyle = "#C4A882";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 168, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#8C7458";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 232, 0, Math.PI * 2);
      ctx.stroke();

      // Cardinal compass diamond inlays
      ctx.fillStyle = "#C29B6B";
      for (let i = 0; i < 4; i += 1) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((Math.PI / 2) * i);
        ctx.beginPath();
        ctx.moveTo(0, -228);
        ctx.lineTo(13, -196);
        ctx.lineTo(0, -172);
        ctx.lineTo(-13, -196);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    },
    { anisotropy },
  );
}

/**
 * Rich backlit storefront glass texture giving each of the 4 shops authentic
 * interior silhouettes, signage stickers, and architectural window reflections.
 */
export function createStorefrontWindowTexture(
  three: typeof THREE,
  shop: "jabili" | "seven-evelyn" | "starsbak" | "moby-gym",
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      if (shop === "jabili") {
        // Warm cheerful fast-food interior: glowing menu strip, red booths, yellow pendant lights
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, "#FFF7D6");
        grad.addColorStop(0.55, "#FDE6A4");
        grad.addColorStop(1, "#E5B46A");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        // Glowing distant counter menu strip
        ctx.fillStyle = "#E31837";
        ctx.fillRect(16, 44, 224, 34);
        ctx.fillStyle = "#FFC72C";
        for (let i = 0; i < 4; i += 1) {
          ctx.fillRect(24 + i * 54, 52, 42, 18);
        }
        // Hanging warm fast-food lamps
        for (const lx of [64, 192]) {
          ctx.fillStyle = "#475569";
          ctx.fillRect(lx - 2, 0, 4, 30);
          ctx.fillStyle = "#E31837";
          ctx.beginPath();
          ctx.arc(lx, 34, 15, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = "#FFFBEB";
          ctx.beginPath();
          ctx.arc(lx, 36, 9, 0, Math.PI);
          ctx.fill();
        }
        // Foreground crimson dining booth silhouettes + table
        ctx.fillStyle = "#B91C1C";
        ctx.beginPath();
        ctx.roundRect(14, 156, 76, 86, 10);
        ctx.roundRect(166, 156, 76, 86, 10);
        ctx.fill();
        ctx.fillStyle = "#FFF8EB";
        ctx.fillRect(78, 186, 100, 14);
        ctx.fillStyle = "#78350F";
        ctx.fillRect(122, 200, 12, 48);
        // Cute promotional window decal
        ctx.fillStyle = "#E31837";
        ctx.beginPath();
        ctx.roundRect(144, 102, 92, 36, 8);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 13px ui-rounded, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("CHICKENJOY!", 190, 120);
      } else if (shop === "seven-evelyn") {
        // Bright fluorescent 24/7 convenience store: chillers, snack aisles & promo decals
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, "#F4FEFF");
        grad.addColorStop(0.65, "#DFF7FA");
        grad.addColorStop(1, "#BCE4EE");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        // Overhead bright fluorescent light bars
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(22, 14, 92, 10);
        ctx.fillRect(142, 14, 92, 10);

        // Back wall beverage chiller doors
        for (let c = 0; c < 4; c += 1) {
          const cx = 18 + c * 56;
          ctx.fillStyle = "#BAE6FD";
          ctx.fillRect(cx, 54, 48, 128);
          ctx.strokeStyle = "#64748B";
          ctx.lineWidth = 3;
          ctx.strokeRect(cx, 54, 48, 128);
          // Colorful stocked beverage rows
          const rowCols = ["#EF4444", "#22C55E", "#F97316", "#3B82F6", "#FACC15"];
          for (let r = 0; r < 5; r += 1) {
            ctx.fillStyle = rowCols[(r + c) % rowCols.length]!;
            ctx.fillRect(cx + 6, 66 + r * 22, 36, 10);
          }
        }
        // Lower snack gondola shelf silhouette
        ctx.fillStyle = "#F8FAFC";
        ctx.fillRect(12, 188, 232, 68);
        ctx.fillStyle = "#F48120";
        ctx.fillRect(12, 188, 232, 7);
        ctx.fillStyle = "#008163";
        ctx.fillRect(12, 195, 232, 6);
        // Classic PH 7-Eleven window promo posters
        ctx.fillStyle = "#EE2526";
        ctx.beginPath();
        ctx.roundRect(18, 92, 92, 54, 6);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 13px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("BUSOG MEAL", 64, 114);
        ctx.fillStyle = "#FDE047";
        ctx.font = "900 17px ui-monospace, monospace";
        ctx.fillText("₱49 ONLY", 64, 134);

        ctx.fillStyle = "#008163";
        ctx.beginPath();
        ctx.roundRect(156, 98, 82, 44, 6);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 13px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText("CLiQQ 24/7", 197, 118);
        ctx.fillStyle = "#86EFAC";
        ctx.font = "800 11px ui-monospace, monospace";
        ctx.fillText("SLURPEE", 197, 133);
      } else if (shop === "starsbak") {
        // Warm golden-amber flagship café interior with Edison globes & wood shelving
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, "#3D2B1F");
        grad.addColorStop(0.35, "#A87443");
        grad.addColorStop(0.75, "#E8B778");
        grad.addColorStop(1, "#6C462A");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        // Dark green café menu boards in background
        ctx.fillStyle = "#14352B";
        ctx.fillRect(28, 62, 92, 66);
        ctx.fillRect(136, 62, 92, 66);
        ctx.fillStyle = "rgba(255, 248, 225, 0.65)";
        for (let l = 0; l < 4; l += 1) {
          ctx.fillRect(38, 76 + l * 12, 64 - (l % 2) * 14, 4);
          ctx.fillRect(146, 76 + l * 12, 60 - ((l + 1) % 2) * 12, 4);
        }
        // Glowing Edison pendant globes
        for (const px of [58, 128, 198]) {
          ctx.fillStyle = "#1E1B18";
          ctx.fillRect(px - 1.5, 0, 3, 44);
          const glow = ctx.createRadialGradient(px, 48, 2, px, 48, 24);
          glow.addColorStop(0, "#FFF9DB");
          glow.addColorStop(0.5, "rgba(253, 211, 106, 0.7)");
          glow.addColorStop(1, "rgba(253, 211, 106, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, 48, 24, 0, Math.PI * 2);
          ctx.fill();
        }
        // Timber espresso counter & warm café chair silhouettes
        ctx.fillStyle = "#2E1E14";
        ctx.fillRect(0, 174, 256, 82);
        ctx.fillStyle = "#B68250";
        ctx.fillRect(0, 168, 256, 10);
        // Subtle emerald frosted café window badge
        ctx.fillStyle = "rgba(0, 112, 74, 0.88)";
        ctx.beginPath();
        ctx.arc(204, 142, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else {
        // Moby Gym: modern urban athletic studio with cool LED strips & rack silhouettes
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, "#0F172A");
        grad.addColorStop(0.35, "#1E3A5F");
        grad.addColorStop(0.8, "#38BDF8");
        grad.addColorStop(1, "#1E293B");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        // Linear studio LED ceiling bars
        ctx.fillStyle = "#E0F2FE";
        ctx.fillRect(20, 20, 88, 7);
        ctx.fillRect(148, 20, 88, 7);
        // Energetic orange interior accent stripe
        ctx.fillStyle = "#F97316";
        ctx.fillRect(0, 96, 256, 10);
        // Power rack & treadmill silhouettes
        ctx.fillStyle = "#0B1120";
        ctx.fillRect(36, 112, 12, 134);
        ctx.fillRect(102, 112, 12, 134);
        ctx.fillRect(36, 112, 78, 10);
        ctx.fillStyle = "#FB923C";
        ctx.fillRect(22, 164, 106, 8);
        // Treadmill silhouette right side
        ctx.fillStyle = "#0F172A";
        ctx.fillRect(156, 214, 78, 18);
        ctx.fillRect(216, 146, 10, 74);
        ctx.fillRect(194, 142, 32, 10);
        // Frosted athletic window stripe
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.font = "900 14px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "center";
        ctx.fillText("24/7 STRENGTH · TURF", 128, 78);
      }

      // Subtle architectural glass diagonal reflection across every window
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(94, 0);
      ctx.lineTo(24, 256);
      ctx.lineTo(0, 256);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(118, 0);
      ctx.lineTo(148, 0);
      ctx.lineTo(78, 256);
      ctx.lineTo(48, 256);
      ctx.closePath();
      ctx.fill();
    },
    { anisotropy },
  );
}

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
