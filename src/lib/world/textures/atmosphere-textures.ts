import type * as THREE from "three";
import type { SkyPalette } from "@/lib/world/sky";
import { drawWrapped, hash2d, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

/**
 * Equirectangular procedural sky dome with multi-stop atmospheric gradient,
 * sun/moon-azimuth Mie scattering glow, phase-tinted cirrus streaks, and
 * deep-sky Milky Way band at night (0 extra draw calls / 0 extra shaders).
 */
export function createSkyDomeTexture(
  three: typeof THREE,
  skyOrTop: SkyPalette | string,
  skyHorizonArg?: string,
  isNightArg?: boolean,
): THREE.CanvasTexture {
  const skyTop = typeof skyOrTop === "string" ? skyOrTop : skyOrTop.skyTop;
  const skyHorizon = typeof skyOrTop === "string" ? (skyHorizonArg ?? "#CEF2FF") : skyOrTop.skyHorizon;
  const isNight = typeof skyOrTop === "string" ? Boolean(isNightArg) : skyOrTop.isNight;
  const phase = typeof skyOrTop === "string" ? (isNight ? "night" : "day") : skyOrTop.phase;
  const sunPos = typeof skyOrTop === "string" ? ([12, 17, -10] as const) : skyOrTop.sunPos;
  const sunColor = typeof skyOrTop === "string" ? "#FFF8E1" : skyOrTop.sunColor;

  const W = 1024;
  const H = 512;
  const mag = Math.hypot(sunPos[0], sunPos[1], sunPos[2]) || 1;
  const sx = sunPos[0] / mag;
  const sy = Math.max(-0.98, Math.min(0.98, sunPos[1] / mag));
  const sz = sunPos[2] / mag;
  // Match Three.js SphereGeometry BackSide equirectangular UV azimuth
  const sunU = (((0.5 - Math.atan2(sz, sx) / (Math.PI * 2)) % 1) + 1) % 1;
  const sunV = 0.5 - Math.asin(sy) / Math.PI;
  const sunX = sunU * W;
  const sunY = sunV * H;

  return makeCanvasTexture(
    three,
    W,
    H,
    (ctx) => {
      // 1. Multi-stop atmospheric zenith-to-horizon-to-ground gradient
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(0.22, skyTop);
      if (phase === "uwian") {
        grad.addColorStop(0.36, "#6A3B8F");
        grad.addColorStop(0.45, "#DF5E72");
      } else if (phase === "dawn") {
        grad.addColorStop(0.36, "#6E8AD8");
        grad.addColorStop(0.45, "#F29A8C");
      } else if (phase === "night") {
        grad.addColorStop(0.36, "#0C1940");
        grad.addColorStop(0.48, skyHorizon);
      } else {
        grad.addColorStop(0.36, "#3EB0FA");
      }
      grad.addColorStop(0.51, skyHorizon);
      grad.addColorStop(0.58, skyHorizon);
      grad.addColorStop(1, isNight ? "#0B1328" : skyHorizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // 2. Soft horizon atmospheric haze belt bridging hills & ocean into the sky
      const hazeGrad = ctx.createLinearGradient(0, H * 0.4, 0, H * 0.58);
      if (phase === "uwian") {
        hazeGrad.addColorStop(0, "rgba(255, 174, 114, 0)");
        hazeGrad.addColorStop(0.55, "rgba(255, 180, 120, 0.34)");
        hazeGrad.addColorStop(1, "rgba(255, 160, 108, 0)");
      } else if (phase === "dawn") {
        hazeGrad.addColorStop(0, "rgba(255, 214, 172, 0)");
        hazeGrad.addColorStop(0.55, "rgba(255, 214, 176, 0.28)");
        hazeGrad.addColorStop(1, "rgba(255, 206, 168, 0)");
      } else if (isNight) {
        hazeGrad.addColorStop(0, "rgba(48, 76, 134, 0)");
        hazeGrad.addColorStop(0.58, "rgba(52, 84, 146, 0.24)");
        hazeGrad.addColorStop(1, "rgba(24, 38, 76, 0)");
      } else {
        hazeGrad.addColorStop(0, "rgba(232, 250, 255, 0)");
        hazeGrad.addColorStop(0.56, "rgba(232, 250, 255, 0.28)");
        hazeGrad.addColorStop(1, "rgba(210, 242, 255, 0)");
      }
      ctx.fillStyle = hazeGrad;
      ctx.fillRect(0, H * 0.4, W, H * 0.18);

      // 3. Sun/Moon-azimuth Mie scattering glow (seam-wrapped across [-W, 0, W])
      const mieRad = phase === "uwian" ? 260 : phase === "dawn" ? 230 : isNight ? 155 : 190;
      for (const ox of [-W, 0, W]) {
        const cx = sunX + ox;
        if (cx < -mieRad || cx > W + mieRad) continue;
        const mie = ctx.createRadialGradient(cx, sunY, 6, cx, sunY, mieRad);
        if (phase === "uwian") {
          mie.addColorStop(0, "rgba(255, 232, 184, 0.62)");
          mie.addColorStop(0.32, "rgba(255, 166, 102, 0.34)");
          mie.addColorStop(0.7, "rgba(240, 114, 110, 0.12)");
          mie.addColorStop(1, "rgba(240, 114, 110, 0)");
        } else if (phase === "dawn") {
          mie.addColorStop(0, "rgba(255, 238, 204, 0.52)");
          mie.addColorStop(0.38, "rgba(255, 198, 152, 0.24)");
          mie.addColorStop(1, "rgba(255, 188, 150, 0)");
        } else if (isNight) {
          mie.addColorStop(0, "rgba(196, 224, 255, 0.26)");
          mie.addColorStop(0.45, "rgba(116, 162, 235, 0.11)");
          mie.addColorStop(1, "rgba(70, 110, 190, 0)");
        } else {
          mie.addColorStop(0, "rgba(255, 252, 232, 0.46)");
          mie.addColorStop(0.35, "rgba(255, 246, 212, 0.18)");
          mie.addColorStop(1, "rgba(220, 245, 255, 0)");
        }
        ctx.fillStyle = mie;
        ctx.beginPath();
        ctx.arc(cx, sunY, mieRad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Night Milky Way dust band + subtle deep-sky wisps OR daytime high-altitude cirrus
      if (isNight) {
        ctx.save();
        ctx.translate(W * 0.52, H * 0.22);
        ctx.rotate(-0.26);
        const mw = ctx.createLinearGradient(0, -56, 0, 56);
        mw.addColorStop(0, "rgba(128, 164, 238, 0)");
        mw.addColorStop(0.45, "rgba(148, 184, 246, 0.085)");
        mw.addColorStop(0.55, "rgba(182, 168, 245, 0.075)");
        mw.addColorStop(1, "rgba(128, 164, 238, 0)");
        ctx.fillStyle = mw;
        ctx.fillRect(-W * 0.65, -56, W * 1.3, 112);
        for (let i = 0; i < 42; i += 1) {
          const mx = (hash2d(i, 1, 71) - 0.5) * W * 1.1;
          const my = (hash2d(i, 2, 71) - 0.5) * 62;
          const mr = 14 + hash2d(i, 3, 71) * 32;
          const neb = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
          neb.addColorStop(0, i % 3 === 0 ? "rgba(196, 178, 255, 0.06)" : "rgba(142, 188, 255, 0.065)");
          neb.addColorStop(1, "rgba(120, 160, 240, 0)");
          ctx.fillStyle = neb;
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        // Faint backlit silver cloud wisps near horizon
        ctx.fillStyle = "rgba(150, 184, 236, 0.045)";
        for (let i = 0; i < 18; i += 1) {
          const x = 12 + ((i * 397 + 41) % (W - 24));
          const y = H * 0.34 + (i % 5) * 14;
          for (const dx of [-W, 0, W]) {
            ctx.beginPath();
            ctx.ellipse(x + dx, y, 28 + (i % 5) * 10, 2.2 + (i % 2), -0.03, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return;
      }

      // Layered sunlit high-altitude cirrus streaks
      const streakColor =
        phase === "uwian"
          ? "rgba(255, 214, 166, 0.13)"
          : phase === "dawn"
            ? "rgba(255, 232, 204, 0.11)"
            : "rgba(255, 254, 246, 0.095)";
      ctx.fillStyle = streakColor;
      for (let i = 0; i < 46; i += 1) {
        const x = 4 + ((i * 467 + 19) % (W - 8));
        const y = 38 + ((i * 97 + i * i * 0.21) % 192);
        const rx = 24 + (i % 7) * 10;
        const ry = 1.6 + (i % 3) * 0.9;
        for (const dx of [-W, 0, W]) {
          ctx.beginPath();
          ctx.ellipse(x + dx, y, rx, ry, -0.04 + (i % 3) * 0.02, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Subtle sun-rim highlight on lower horizon wisps
      ctx.fillStyle = sunColor;
      ctx.globalAlpha = phase === "uwian" ? 0.09 : 0.05;
      for (let i = 0; i < 14; i += 1) {
        const x = (sunX + (i - 7) * 34 + W) % W;
        const y = H * 0.42 + (i % 4) * 9;
        for (const dx of [-W, 0, W]) {
          ctx.beginPath();
          ctx.ellipse(x + dx, y, 32 + (i % 4) * 12, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },
    { mipmaps: false },
  );
}

/** Soft lunar maria & warm-silver rim shading for the night moon orb. */
export function createMoonSurfaceTexture(three: typeof THREE): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#F3F6FF";
      ctx.fillRect(0, 0, size, size);
      const maria: ReadonlyArray<[number, number, number, number, string]> = [
        [44, 48, 22, 18, "rgba(148, 166, 206, 0.28)"],
        [78, 42, 18, 14, "rgba(136, 156, 198, 0.24)"],
        [62, 74, 26, 16, "rgba(142, 162, 204, 0.22)"],
        [30, 72, 14, 12, "rgba(152, 172, 210, 0.2)"],
        [92, 68, 16, 13, "rgba(140, 158, 198, 0.22)"],
      ];
      for (const [cx, cy, rx, ry, col] of maria) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 24; i += 1) {
        const cx = hash2d(i, 1, 83) * size;
        const cy = hash2d(i, 2, 83) * size;
        const r = 2 + hash2d(i, 3, 83) * 5;
        ctx.fillStyle = i % 2 === 0 ? "rgba(130, 148, 190, 0.18)" : "rgba(255, 255, 255, 0.24)";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { mipmaps: false },
  );
}

/**
 * Tileable forested tropical mountain ridge texture (Sierra Madre / Tagaytay feel)
 * with canopy dapple, valley contour strata, and subtle sunlit slope highlights.
 */
export function createMountainRidgeTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  return makeCanvasTexture(
    three,
    W,
    H,
    (ctx) => {
      // Base vertical atmospheric valley-to-ridge gradient (bright enough to avoid darkening instance hues)
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#F6FBF2");
      bg.addColorStop(0.38, "#E0EFE0");
      bg.addColorStop(0.75, "#C5DDD4");
      bg.addColorStop(1, "#B0CDD4");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle terraced elevation strata lines
      for (let row = 0; row < 12; row += 1) {
        const baseY = 16 + row * 20;
        ctx.strokeStyle = row % 2 === 0 ? "rgba(38, 66, 56, 0.11)" : "rgba(232, 248, 226, 0.09)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= W; x += 32) {
          ctx.lineTo(x, baseY + Math.sin((x / W) * Math.PI * 4 + row * 1.1) * 5.5);
        }
        ctx.stroke();
      }

      // Forest canopy clusters (wrapped horizontally for seamless ridge mapping)
      for (let i = 0; i < 420; i += 1) {
        const cx = hash2d(i, 1, 91) * W;
        const cy = hash2d(i, 2, 91) * H;
        const rx = 5 + hash2d(i, 3, 91) * 11;
        const ry = 3.5 + hash2d(i, 4, 91) * 7;
        const col =
          i % 4 === 0
            ? "rgba(242, 252, 224, 0.16)"
            : i % 4 === 1
              ? "rgba(34, 68, 54, 0.2)"
              : i % 4 === 2
                ? "rgba(56, 98, 76, 0.15)"
                : "rgba(182, 214, 198, 0.12)";
        ctx.fillStyle = col;
        for (const ox of [-W, 0, W]) {
          if (cx + ox < -rx || cx + ox > W + rx) continue;
          ctx.beginPath();
          ctx.ellipse(cx + ox, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}

/**
 * Architectural Manila / BGC horizon curtain-wall tower facade with floor slabs,
 * vertical mullions, varied warm/cool lit office clusters, and rooftop louvers.
 */
export function createSkylineFacadeTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  return makeCanvasTexture(
    three,
    W,
    H,
    (ctx) => {
      ctx.clearRect(0, 0, W, H);
      const floors = 32;
      const bays = 10;
      const floorH = H / floors;
      const bayW = W / bays;

      // Subtle glass curtain-wall reflection band across upper floors
      const sheen = ctx.createLinearGradient(0, 0, W, H * 0.65);
      sheen.addColorStop(0, "rgba(180, 216, 255, 0.16)");
      sheen.addColorStop(0.5, "rgba(140, 184, 232, 0.06)");
      sheen.addColorStop(1, "rgba(180, 216, 255, 0.12)");
      ctx.fillStyle = sheen;
      ctx.fillRect(4, 6, W - 8, H - 12);

      for (let row = 0; row < floors; row += 1) {
        const y = row * floorH;
        const isMechanical = row === 0 || row === 15 || row === 31;
        // Horizontal spandrel slab
        ctx.fillStyle = "rgba(18, 28, 48, 0.42)";
        ctx.fillRect(0, y, W, 3);
        if (isMechanical) {
          ctx.fillStyle = "rgba(110, 140, 180, 0.16)";
          ctx.fillRect(6, y + 4, W - 12, floorH - 6);
          continue;
        }
        // Office floor occupancy cluster (realistic horizontal lit bands)
        const floorLit = hash2d(row, 3, 103) > 0.34;
        for (let col = 0; col < bays; col += 1) {
          const seed = hash2d(col, row, 107);
          const lit = floorLit ? seed > 0.36 : seed > 0.72;
          if (!lit) continue;
          const x = col * bayW + 3;
          const w = bayW - 6;
          const h = floorH - 6;
          const tone = hash2d(col * 3, row * 5, 113);
          ctx.fillStyle =
            tone < 0.28
              ? "#9AC8F0"
              : tone < 0.62
                ? "#FFD28E"
                : tone < 0.86
                  ? "#FFF1C4"
                  : "#FDE68A";
          ctx.fillRect(x, y + 4, w, h);
          // Subtle interior ceiling-to-desk vertical falloff
          ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
          ctx.fillRect(x, y + 4, w, Math.max(2, h * 0.32));
        }
      }

      // Crisp vertical curtain-wall mullions
      ctx.fillStyle = "rgba(15, 23, 42, 0.38)";
      for (let col = 0; col <= bays; col += 1) {
        ctx.fillRect(col * bayW - 1, 0, 2, H);
      }
    },
    { anisotropy },
  );
}

/** Layered coastal terracotta/limestone cliff strata texture for island bluff edges. */
export function createCliffStrataTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#A47449";
      ctx.fillRect(0, 0, size, size);
      const bands = ["#B38255", "#96673E", "#AD7B4F", "#875B37", "#BA8A5E", "#8F613B"];
      const bandH = size / bands.length;
      for (let i = 0; i < bands.length; i += 1) {
        ctx.fillStyle = bands[i]!;
        ctx.fillRect(0, i * bandH, size, bandH + 1);
        ctx.fillStyle = "rgba(58, 36, 20, 0.22)";
        ctx.fillRect(0, (i + 1) * bandH - 2, size, 2);
        ctx.fillStyle = "rgba(244, 214, 178, 0.16)";
        ctx.fillRect(0, i * bandH + 1, size, 2);
      }
      for (let i = 0; i < 340; i += 1) {
        const x = hash2d(i, 1, 127) * size;
        const y = hash2d(i, 2, 127) * size;
        drawWrapped(size, x, y, 5, (ox, oy) => {
          ctx.fillStyle = i % 3 === 0 ? "rgba(62, 38, 22, 0.2)" : "rgba(236, 204, 164, 0.16)";
          ctx.fillRect(ox, oy, 3 + (i % 5), 2 + (i % 2));
        });
      }
    },
    { repeatX: 18, repeatY: 1, anisotropy },
  );
}
