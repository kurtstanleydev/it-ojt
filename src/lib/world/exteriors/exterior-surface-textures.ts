import type * as THREE from "three";
import { hash2d, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Vertical corrugated steel siding with shaded ribs, brushed steel sheen & sheet rivets (Moby Gym). */
export function createCorrugatedMetalTexture(
  three: typeof THREE,
  baseHex = "#293445",
  grooveHex = "#1A2230",
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);
      for (let x = 0; x < size; x += 24) {
        const g = ctx.createLinearGradient(x, 0, x + 24, 0);
        g.addColorStop(0, grooveHex);
        g.addColorStop(0.28, baseHex);
        g.addColorStop(0.46, "rgba(255,255,255,0.14)");
        g.addColorStop(0.75, baseHex);
        g.addColorStop(1, grooveHex);
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 24, size);
      }
      // Subtle vertical brushed-metal streaks
      for (let i = 0; i < 240; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.08)";
        ctx.fillRect(hash2d(i, 1, 91) * size, hash2d(i, 2, 91) * size, 1.5, 18);
      }
      // Horizontal panel overlap seam + hex fastener rivets
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.fillRect(0, 126, size, 3);
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(0, 129, size, 1.5);
      for (let x = 12; x < size; x += 24) {
        ctx.fillStyle = "rgba(226,232,240,0.38)";
        ctx.beginPath();
        ctx.arc(x, 121, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

/** Chiseled stacked architectural travertine stone cladding with bevel shadows & mineral pitting. */
export function createStoneCladdingTexture(
  three: typeof THREE,
  baseHex = "#D8CFC2",
  mortarHex = "#A89E8F",
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, 0, size, size);
      const isDark = baseHex.toLowerCase().startsWith("#3") || baseHex.toLowerCase().startsWith("#2");
      const shades = isDark
        ? [baseHex, "#495154", "#32383A", "#434B4E"]
        : [baseHex, "#E8E0D4", "#CFC4B4", "#DED5C7"];
      const rowH = 42;
      for (let row = 0; row < 7; row += 1) {
        const y = row * rowH;
        let x = row % 2 === 0 ? 0 : -44;
        let col = 0;
        while (x < size) {
          const w = 68 + ((row * 7 + col * 13) % 3) * 26;
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.fillRect(x + 3, y + 4, w - 5, rowH - 5);
          ctx.fillStyle = shades[(row + col) % shades.length]!;
          ctx.fillRect(x + 2, y + 2, w - 5, rowH - 6);
          ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.3)";
          ctx.fillRect(x + 2, y + 2, w - 5, 3);
          ctx.fillStyle = "rgba(0,0,0,0.16)";
          ctx.fillRect(x + 2, y + rowH - 6, w - 5, 2.5);
          x += w;
          col += 1;
        }
      }
      for (let i = 0; i < 640; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.11)";
        ctx.fillRect(hash2d(i, 1, 95) * size, hash2d(i, 2, 95) * size, 2.5, 2);
      }
    },
    { repeatX: 4, repeatY: 1, anisotropy },
  );
}

/** Carved travertine & brass-inlaid radial compass medallion plaza around the Wishing Fountain. */
export function createPlazaMedallionTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      const cx = 256;
      const cy = 256;
      ctx.clearRect(0, 0, size, size);

      // Outer stepped travertine border curb with drop rim
      ctx.fillStyle = "#B9A78C";
      ctx.beginPath(); ctx.arc(cx, cy, 252, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#DCD0BC";
      ctx.beginPath(); ctx.arc(cx, cy, 246, 0, Math.PI * 2); ctx.fill();

      // Main warm travertine disc
      ctx.fillStyle = "#EFE6D6";
      ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.fill();

      // 16 carved radial keystone courses (2 concentric stone rings!)
      for (let i = 0; i < 16; i += 1) {
        const a1 = (Math.PI * 2 * i) / 16;
        const a2 = (Math.PI * 2 * (i + 1)) / 16;
        ctx.fillStyle = i % 2 === 0 ? "#E6D9C3" : "#F3EBDC";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 224, a1, a2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(116,96,72,0.36)";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Concentric mosaic border rings + carved bevel grooves
      for (const [r, col, lw] of [
        [232, "#8C7458", 3.5], [224, "rgba(255,255,255,0.45)", 2],
        [176, "#C4A882", 14], [183, "rgba(96,78,56,0.4)", 2], [169, "rgba(255,255,255,0.38)", 2],
        [132, "rgba(138,118,92,0.35)", 2.5],
      ] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Subtle mosaic tile ticks along the decorative ring
      ctx.strokeStyle = "rgba(112,92,66,0.35)";
      ctx.lineWidth = 2;
      for (let t = 0; t < 48; t += 1) {
        const a = (Math.PI * 2 * t) / 48;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 169, cy + Math.sin(a) * 169);
        ctx.lineTo(cx + Math.cos(a) * 183, cy + Math.sin(a) * 183);
        ctx.stroke();
      }

      // 8 inlaid brass & sandstone compass rose diamonds (4 cardinal + 4 intercardinal)
      for (let i = 0; i < 8; i += 1) {
        const isMain = i % 2 === 0;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((Math.PI / 4) * i);
        ctx.fillStyle = isMain ? "#B88A4B" : "#C9A978";
        ctx.beginPath();
        ctx.moveTo(0, isMain ? -230 : -214);
        ctx.lineTo(isMain ? 14 : 9, -196);
        ctx.lineTo(0, isMain ? -170 : -180);
        ctx.lineTo(isMain ? -14 : -9, -196);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(255,248,225,0.55)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Travertine mineral speckle masked cleanly inside medallion circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 248, 0, Math.PI * 2);
      ctx.clip();
      for (let i = 0; i < 1100; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(104,84,60,0.13)";
        ctx.fillRect(hash2d(i, 1, 99) * size, hash2d(i, 2, 99) * size, 2.2, 2.2);
      }
      ctx.restore();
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
