import type * as THREE from "three";
import { drawWrapped, hash2d, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/** Grayscale micro-aggregate + tar crack bump map for asphalt roads & GP circuits. */
export function createAsphaltBumpTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 3600; i += 1) {
        const x = Math.floor(hash2d(i, 1, 11) * size);
        const y = Math.floor(hash2d(i, 2, 11) * size);
        const v = Math.floor(82 + hash2d(i, 3, 11) * 112);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      }
      // Subtle recessed tar crack lines & expansion seam
      ctx.strokeStyle = "rgba(38,38,38,0.68)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 128);
      ctx.lineTo(size, 128);
      ctx.moveTo(42, 0);
      ctx.lineTo(54, 48);
      ctx.lineTo(48, 92);
      ctx.lineTo(66, 128);
      ctx.moveTo(188, 128);
      ctx.lineTo(176, 186);
      ctx.lineTo(192, 256);
      ctx.stroke();
    },
    { repeatX: 1, repeatY: 1, anisotropy, colorSpace: "linear" },
  );
}

/** Grayscale raised-stone + recessed-grout bump map matching `createCobblestoneTexture`. */
export function createCobbleBumpTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#242424";
      ctx.fillRect(0, 0, size, size);
      const cell = 64;
      for (let row = 0; row < 4; row += 1) {
        const shift = row % 2 === 0 ? 0 : 32;
        for (let col = -1; col <= 4; col += 1) {
          const x = col * cell + shift + 4;
          const y = row * cell + 4;
          const h = Math.floor(188 + hash2d(col + 9, row + 3, 21) * 44);
          ctx.fillStyle = `rgb(${h},${h},${h})`;
          ctx.beginPath();
          ctx.roundRect(x, y, cell - 8, cell - 8, 9);
          ctx.fill();
          ctx.fillStyle = `rgb(${Math.min(252, h + 18)},${Math.min(252, h + 18)},${Math.min(252, h + 18)})`;
          ctx.beginPath();
          ctx.roundRect(x + 4, y + 4, cell - 16, cell - 16, 6);
          ctx.fill();
        }
      }
      for (let i = 0; i < 650; i += 1) {
        const x = Math.floor(hash2d(i, 1, 29) * size);
        const y = Math.floor(hash2d(i, 2, 29) * size);
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.15)";
        ctx.fillRect(x, y, 2, 2);
      }
    },
    { repeatX: 1, repeatY: 1, anisotropy, colorSpace: "linear" },
  );
}

/** Grayscale plank-seam + fine wood-fiber bump map for Studio & Playroom honey-oak decks. */
export function createWoodPlankBumpTexture(
  three: typeof THREE,
  repeatX = 7,
  repeatY = 4,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#B8B8B8";
      ctx.fillRect(0, 0, size, size);
      for (let row = 0; row < 8; row += 1) {
        const y = row * 32;
        const base = Math.floor(172 + hash2d(row, 4, 31) * 32);
        ctx.fillStyle = `rgb(${base},${base},${base})`;
        ctx.fillRect(0, y + 1, size, 29);
        // Subtle longitudinal wood grain striations
        for (let g = 0; g < 6; g += 1) {
          const gy = y + 3 + g * 4.5;
          ctx.fillStyle = g % 2 === 0 ? "rgba(255,255,255,0.12)" : "rgba(35,35,35,0.14)";
          ctx.fillRect(0, gy, size, 1.4);
        }
        // Dark beveled plank groove + staggered end-butt seam
        ctx.fillStyle = "#2E2E2E";
        ctx.fillRect(0, y + 30, size, 2);
        ctx.fillRect((row * 96 + 38) % size, y, 2, 32);
      }
    },
    { repeatX, repeatY, anisotropy, colorSpace: "linear" },
  );
}

/** Grayscale brushed-concrete + expansion-joint bump map for Bayan Terminal & Staff Parking pads. */
export function createConcretePadBumpTexture(
  three: typeof THREE,
  repeatX = 3,
  repeatY = 5,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#A4A4A4";
      ctx.fillRect(0, 0, size, size);
      // Fine troweled brush striations + concrete micro-aggregate
      for (let y = 0; y < size; y += 3) {
        const v = Math.floor(152 + hash2d(y, 1, 41) * 28);
        ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
        ctx.fillRect(0, y, size, 1.5);
      }
      for (let i = 0; i < 900; i += 1) {
        const x = Math.floor(hash2d(i, 2, 41) * size);
        const y = Math.floor(hash2d(i, 3, 41) * size);
        ctx.fillStyle = i % 2 === 0 ? "rgba(235,235,235,0.22)" : "rgba(65,65,65,0.24)";
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.strokeStyle = "#2A2A2A";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 128); ctx.lineTo(size, 128);
      ctx.moveTo(128, 0); ctx.lineTo(128, size);
      ctx.stroke();
    },
    { repeatX, repeatY, anisotropy, colorSpace: "linear" },
  );
}

/** White-neutral seamless wood grain texture (tinted cleanly by each Studio desk finish color!). */
export function createDeskWoodGrainTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  return makeCanvasTexture(
    three,
    w,
    h,
    (ctx) => {
      ctx.fillStyle = "#F6F4F0";
      ctx.fillRect(0, 0, w, h);
      // Subtle cathedral wood grain waves & micro-pores
      for (let row = 0; row < 4; row += 1) {
        const y0 = row * 32;
        ctx.fillStyle = row % 2 === 0 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.035)";
        ctx.fillRect(0, y0, w, 31);
        for (let g = 0; g < 7; g += 1) {
          const gy = y0 + 2 + g * 4.2;
          ctx.strokeStyle = g % 2 === 0 ? "rgba(75,55,38,0.085)" : "rgba(255,255,255,0.12)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          for (let x = 32; x <= w; x += 32) {
            const wave = Math.sin(x * 0.035 + row * 1.9 + g * 0.7) * 1.8;
            ctx.lineTo(x, gy + wave);
          }
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(60,40,25,0.08)";
        ctx.fillRect(0, y0 + 31, w, 1);
      }
      // Subtle oval wood grain knot
      ctx.strokeStyle = "rgba(70,48,30,0.09)";
      ctx.lineWidth = 1.4;
      for (const r of [6, 11, 16]) {
        ctx.beginPath();
        ctx.ellipse(184, 52, r * 1.9, r * 0.55, 0.05, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    { repeatX: 1, repeatY: 1, anisotropy },
  );
}

/** Painted vertical tongue-and-groove timber beadboard wainscoting texture for Studio & Playroom walls. */
export function createBeadboardWainscotTexture(
  three: typeof THREE,
  baseHex = "#84AC8D",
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
      // Soft vertical bounce gradient (warmer light near chair rail, subtle floor AO at base)
      const shade = ctx.createLinearGradient(0, 0, 0, size);
      shade.addColorStop(0, "rgba(255,255,255,0.11)");
      shade.addColorStop(0.25, "rgba(255,255,255,0)");
      shade.addColorStop(1, "rgba(18,32,22,0.16)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, size, size);
      // Vertical tongue-and-groove slats with crisp left highlight & right groove shadow
      const slatW = 16;
      for (let x = 0; x < size; x += slatW) {
        const tint = (hash2d(x, 3, 55) - 0.5) * 0.07;
        if (tint > 0) {
          ctx.fillStyle = `rgba(255,255,255,${tint.toFixed(3)})`;
          ctx.fillRect(x, 0, slatW - 2, size);
        } else {
          ctx.fillStyle = `rgba(15,28,20,${(-tint).toFixed(3)})`;
          ctx.fillRect(x, 0, slatW - 2, size);
        }
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fillRect(x + 1, 0, 1.5, size);
        ctx.fillStyle = "rgba(18,34,24,0.28)";
        ctx.fillRect(x + slatW - 2, 0, 2, size);
      }
      // Subtle painted brush micro-grain
      for (let i = 0; i < 320; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(16,32,22,0.05)";
        ctx.fillRect(Math.floor(hash2d(i, 1, 57) * size), Math.floor(hash2d(i, 2, 57) * size), 2, 6);
      }
    },
    { repeatX: 5, repeatY: 1, anisotropy },
  );
}

/** Tactile multi-tone speckled natural cork texture for the Studio wall corkboard. */
export function createCorkboardTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#C99665";
      ctx.fillRect(0, 0, size, size);
      const tones = ["#B57D4C", "#D8A979", "#A26B3D", "#E2BA8E", "#8D5A32"];
      for (let i = 0; i < 1600; i += 1) {
        const x = hash2d(i, 1, 61) * size;
        const y = hash2d(i, 2, 61) * size;
        const w = 2 + hash2d(i, 3, 61) * 5;
        const h = 1.5 + hash2d(i, 4, 61) * 3.5;
        ctx.fillStyle = tones[i % tones.length]!;
        ctx.fillRect(x, y, w, h);
      }
      // Recessed wood-frame inner bevel shadow around edges
      const edge = ctx.createLinearGradient(0, 0, 0, 18);
      edge.addColorStop(0, "rgba(48,28,12,0.34)");
      edge.addColorStop(1, "rgba(48,28,12,0)");
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, size, 18);
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}

/** Crisp mechanical keyboard keycap layout texture (65% layout w/ accent Esc, Enter & Spacebar). */
export function createKeyboardTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 256, 96);
      const rows = 5;
      const pad = 6;
      const rowH = (96 - pad * 2) / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = pad + r * rowH + 2;
        const kh = rowH - 3.5;
        if (r === 4) {
          // Bottom row with wide spacebar & modifier keys
          const segs = [
            [6, 28, "#CBD5E1"], [38, 22, "#CBD5E1"], [64, 24, "#CBD5E1"],
            [92, 86, "#F8FAFC"], [182, 20, "#CBD5E1"], [206, 18, "#94A3B8"], [228, 22, "#94A3B8"],
          ] as const;
          for (const [kx, kw, col] of segs) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.roundRect(kx, y, kw, kh, 2.5);
            ctx.fill();
            ctx.fillStyle = "rgba(15,23,42,0.2)";
            ctx.fillRect(kx + 1, y + kh - 2, kw - 2, 2);
          }
          continue;
        }
        const cols = r === 0 ? 15 : 14;
        const kw = (256 - pad * 2 - (cols - 1) * 2.5) / cols;
        for (let c = 0; c < cols; c += 1) {
          const kx = pad + c * (kw + 2.5);
          const isEsc = r === 0 && c === 0;
          const isEnter = r === 2 && c === cols - 1;
          const isMod = c === 0 || c === cols - 1;
          ctx.fillStyle = isEsc ? "#F97316" : isEnter ? "#38BDF8" : isMod ? "#CBD5E1" : "#F1F5F9";
          ctx.beginPath();
          ctx.roundRect(kx, y, kw, kh, 2);
          ctx.fill();
          ctx.fillStyle = "rgba(15,23,42,0.22)";
          ctx.fillRect(kx + 1, y + kh - 2, kw - 2, 2);
        }
      }
    },
    { anisotropy },
  );
}

/** Painterly leaf-cluster canopy detail texture (neutral white/light-shaded so instanceColor tints cleanly!). */
export function createCanopyLeafTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#DFDFDF";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 140; i += 1) {
        const x = hash2d(i, 1, 73) * size;
        const y = hash2d(i, 2, 73) * size;
        const rx = 10 + hash2d(i, 3, 73) * 14;
        const ry = 6 + hash2d(i, 4, 73) * 8;
        const ang = hash2d(i, 5, 73) * Math.PI;
        const tone = i % 3 === 0 ? "rgba(255,255,255,0.42)" : i % 3 === 1 ? "rgba(165,165,165,0.34)" : "rgba(225,225,225,0.36)";
        ctx.fillStyle = tone;
        drawWrapped(size, x, y, rx + 2, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, rx, ry, ang, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // Crisp sunlit leaf-cluster flecks
      for (let i = 0; i < 90; i += 1) {
        const x = hash2d(i, 6, 79) * size;
        const y = hash2d(i, 7, 79) * size;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.38)" : "rgba(130,130,130,0.26)";
        drawWrapped(size, x, y, 6, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, 3 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 2, repeatY: 2, anisotropy },
  );
}

/** Subtle neutral woven textile micro-grain for live avatars (preserves any shirt/pants color cleanly!). */
export function createClothWeaveTexture(
  three: typeof THREE,
  anisotropy = 2,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#F4F4F4";
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.32)" : "rgba(0,0,0,0.065)";
        ctx.fillRect(0, y, size, 2);
      }
      for (let x = 0; x < size; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.055)";
        ctx.fillRect(x, 0, 2, size);
      }
      // Subtle soft fold shading band
      const g = ctx.createLinearGradient(0, 0, size, size);
      g.addColorStop(0, "rgba(255,255,255,0.08)");
      g.addColorStop(0.5, "rgba(0,0,0,0.04)");
      g.addColorStop(1, "rgba(255,255,255,0.08)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
    { repeatX: 3, repeatY: 3, anisotropy },
  );
}

/** Corrugated roll-up steel garage shutter texture for Karting GP Pit Bays (`PIT 01..04`). */
export function createGpGarageDoorTexture(
  three: typeof THREE,
  accentHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    192,
    (ctx) => {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 256, 192);
      // Horizontal corrugated steel roll-up shutter slats
      for (let y = 18; y < 176; y += 10) {
        const g = ctx.createLinearGradient(0, y, 0, y + 10);
        g.addColorStop(0, "#334155");
        g.addColorStop(0.35, "#475569");
        g.addColorStop(0.7, "#1E293B");
        g.addColorStop(1, "#0F172A");
        ctx.fillStyle = g;
        ctx.fillRect(10, y, 236, 10);
      }
      // Top pit-bay header band + subtle racing stripe
      ctx.fillStyle = accentHex;
      ctx.fillRect(8, 6, 240, 14);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "900 11px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("OJT GP · TEAM PIT GARAGE", 128, 13, 224);
      // Bottom hazard kick-strip (yellow/black chevrons)
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(10, 174, 236, 12);
      ctx.fillStyle = "#0F172A";
      for (let x = 10; x < 246; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 186);
        ctx.lineTo(x + 10, 174);
        ctx.lineTo(x + 20, 174);
        ctx.lineTo(x + 10, 186);
        ctx.closePath();
        ctx.fill();
      }
      // Heavy outer steel door frame
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 184);
    },
    { anisotropy },
  );
}
