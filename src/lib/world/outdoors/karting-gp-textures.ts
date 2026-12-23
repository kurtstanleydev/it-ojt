import type * as THREE from "three";
import { hash2d } from "@/lib/world/textures/texture-helpers";
import { makeCanvasTexture } from "@/lib/world/three-textures";
import type { KartTrackBiome } from "@/lib/world/vehicles/kart-gp-tracks";

export function makeGpGroundTex(three: typeof THREE, biome: KartTrackBiome, anisotropy: number) {
  const tex = makeCanvasTexture(three, 256, 256, (ctx) => {
    if (biome === "coastal") {
      ctx.fillStyle = "#DEC28D"; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#D5B67E";
      for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 12);
      for (let i = 0; i < 720; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,250,235,0.16)" : "rgba(150,115,65,0.14)";
        ctx.fillRect(hash2d(i, 1, 111) * 256, hash2d(i, 2, 111) * 256, 2.5, 2.5);
      }
    } else if (biome === "touge") {
      ctx.fillStyle = "#2E5A44"; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#36664E";
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 28, 256);
      for (let i = 0; i < 760; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(195,236,210,0.075)" : "rgba(14,34,24,0.14)";
        ctx.fillRect(hash2d(i, 1, 113) * 256, hash2d(i, 2, 113) * 256, 3, 2);
      }
    } else if (biome === "neon") {
      ctx.fillStyle = "#19223A"; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(56,189,248,0.28)";
      ctx.lineWidth = 2.5;
      for (let p = 0; p < 256; p += 64) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
      }
      ctx.fillStyle = "rgba(244,114,182,0.24)";
      for (let p = 32; p < 256; p += 64) ctx.fillRect(p - 3, p - 3, 6, 6);
    } else if (biome === "volcano") {
      ctx.fillStyle = "#3A2C2F"; ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 620; i += 1) {
        ctx.fillStyle = i % 3 === 0 ? "rgba(249,115,22,0.26)" : "rgba(24,16,18,0.22)";
        ctx.fillRect(hash2d(i, 1, 115) * 256, hash2d(i, 2, 115) * 256, 4, 4);
      }
      ctx.strokeStyle = "rgba(251,146,60,0.62)";
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(78, 96); ctx.lineTo(142, 184); ctx.lineTo(212, 256); ctx.stroke();
    } else if (biome === "heritage") {
      ctx.fillStyle = "#C6986E"; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(116,74,42,0.22)";
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
        const off = (y / 32) % 2 === 0 ? 0 : 24;
        for (let x = off; x < 256; x += 48) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
        }
      }
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,244,225,0.1)" : "rgba(92,56,28,0.12)";
        ctx.fillRect(hash2d(i, 1, 117) * 256, hash2d(i, 2, 117) * 256, 2, 2);
      }
    } else {
      ctx.fillStyle = "#4A8F4C"; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#509752";
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 256);
      for (let i = 0; i < 900; i += 1) {
        ctx.fillStyle = i % 3 === 0 ? "rgba(210,248,165,0.09)" : i % 3 === 1 ? "rgba(18,52,24,0.11)" : "rgba(72,144,68,0.12)";
        ctx.fillRect(hash2d(i, 1, 119) * 256, hash2d(i, 2, 119) * 256, 3, 2);
      }
    }
  }, { anisotropy });
  tex.wrapS = three.RepeatWrapping; tex.wrapT = three.RepeatWrapping;
  tex.repeat.set(76, 72);
  return tex;
}

export function makeGpAsphaltTex(three: typeof THREE, biome: KartTrackBiome, anisotropy: number) {
  const tex = makeCanvasTexture(three, 512, 512, (ctx) => {
    const base =
      biome === "neon" ? "#1E263B"
        : biome === "volcano" ? "#30272B"
          : biome === "heritage" ? "#665E57"
            : biome === "touge" ? "#323A46"
              : "#2A313D";
    ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
    if (biome === "heritage") {
      for (let y = 0; y < 512; y += 32) {
        const off = (y / 32) % 2 === 0 ? 0 : 24;
        for (let x = off - 48; x < 512; x += 48) {
          ctx.fillStyle = ((x + y) % 96 === 0) ? "#6A625B" : "#5B544E";
          ctx.fillRect(x + 2, y + 2, 44, 28);
          ctx.fillStyle = "rgba(255,248,236,0.1)";
          ctx.fillRect(x + 2, y + 2, 44, 2.5);
        }
      }
      for (let i = 0; i < 1400; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,250,240,0.08)" : "rgba(25,20,16,0.14)";
        ctx.fillRect(hash2d(i, 1, 121) * 512, hash2d(i, 2, 121) * 512, 2, 2);
      }
    } else {
      // Fine true-hashed race-grade basalt tarmac (eliminates coarse repeating bands!)
      for (let i = 0; i < 5400; i += 1) {
        const x = hash2d(i, 1, 123) * 512;
        const y = hash2d(i, 2, 123) * 512;
        ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.055)" : i % 3 === 1 ? "rgba(0,0,0,0.14)" : "rgba(110,124,142,0.07)";
        ctx.fillRect(x, y, i % 5 === 0 ? 2.5 : 1.6, 1.8);
      }
      // Dual feathered dark rubbered racing grooves + shoulder marble wear (no harsh repeating seam!)
      for (const rx of [118, 326] as const) {
        const g = ctx.createLinearGradient(rx, 0, rx + 72, 0);
        g.addColorStop(0, "rgba(10,13,19,0)");
        g.addColorStop(0.5, "rgba(10,13,19,0.34)");
        g.addColorStop(1, "rgba(10,13,19,0)");
        ctx.fillStyle = g;
        ctx.fillRect(rx, 0, 72, 512);
      }
      for (let i = 0; i < 420; i += 1) {
        const sx = i % 2 === 0 ? 22 + hash2d(i, 3, 127) * 58 : 432 + hash2d(i, 3, 127) * 58;
        ctx.fillStyle = "rgba(15,23,42,0.18)";
        ctx.fillRect(sx, hash2d(i, 4, 127) * 512, 3, 3);
      }
    }
    if (biome === "touge") {
      ctx.fillStyle = "#FACC15";
      for (let y = 20; y < 512; y += 96) ctx.fillRect(250, y, 12, 48);
    } else if (biome === "neon") {
      ctx.fillStyle = "#F472B6";
      for (let y = 18; y < 512; y += 88) {
        ctx.fillRect(170, y, 6, 40);
        ctx.fillRect(336, y, 6, 40);
      }
    } else if (biome !== "heritage") {
      // Crisp subtle 3-lane racing dividers across the widened 21.2m superhighway
      ctx.fillStyle = "rgba(241,245,249,0.28)";
      for (let y = 18; y < 512; y += 92) {
        ctx.fillRect(172, y, 5, 38);
        ctx.fillRect(335, y, 5, 38);
      }
    }
    const edge =
      biome === "neon" ? "#38BDF8"
        : biome === "volcano" ? "#F97316"
          : biome === "heritage" ? "#FEF3C7"
            : "#F1F5F9";
    ctx.fillStyle = edge; ctx.fillRect(8, 0, 14, 512); ctx.fillRect(490, 0, 14, 512);
  }, { anisotropy });
  tex.wrapS = three.ClampToEdgeWrapping; tex.wrapT = three.RepeatWrapping;
  return tex;
}

export function makeGpCheckeredTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 256, 64, (ctx) => {
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 16; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#F8FAFC" : "#0F172A";
        ctx.fillRect(c * 16, r * 16, 16, 16);
      }
    }
  }, { anisotropy });
}

export function makeGpRunoffTex(three: typeof THREE, biome: KartTrackBiome, anisotropy: number) {
  const tex = makeCanvasTexture(three, 128, 128, (ctx) => {
    if (biome === "volcano") {
      ctx.fillStyle = "#C2410C"; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = "#F97316";
      for (let i = 0; i < 42; i += 1) {
        ctx.beginPath(); ctx.arc((i * 37) % 128, (i * 61) % 128, 6 + (i % 6), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#FDE047";
      for (let i = 0; i < 24; i += 1) {
        ctx.beginPath(); ctx.arc((i * 53) % 128, (i * 83) % 128, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biome === "neon") {
      ctx.fillStyle = "#1E293B"; ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = "rgba(56,189,248,0.45)"; ctx.lineWidth = 3;
      for (let x = -128; x < 256; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 128, 128); ctx.stroke();
      }
    } else {
      ctx.fillStyle = biome === "coastal" ? "#EBD5A7" : "#C9B796";
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = "rgba(130,108,78,0.16)";
      for (let y = 0; y < 128; y += 8) ctx.fillRect(0, y, 128, 2);
      for (let i = 0; i < 380; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,248,232,0.28)" : "rgba(92,76,54,0.25)";
        ctx.fillRect(hash2d(i, 1, 131) * 128, hash2d(i, 2, 131) * 128, 2.2, 2.2);
      }
    }
  }, { anisotropy });
  tex.wrapS = three.RepeatWrapping; tex.wrapT = three.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function makeChevronBoardTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 256, 96, (ctx) => {
    ctx.fillStyle = "#0F172A"; ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = "#FACC15";
    for (let x = 22; x < 235; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x + 28, 12); ctx.lineTo(x + 52, 12); ctx.lineTo(x + 24, 48);
      ctx.lineTo(x + 52, 84); ctx.lineTo(x + 28, 84); ctx.lineTo(x, 48);
      ctx.closePath(); ctx.fill();
    }
  }, { anisotropy });
}

/** Translucent iridescent Mario-Kart rainbow crystal prism texture (clear glass center + vivid spectral edges). */
export function makeGpItemBoxTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);

    // Vivid spectral rainbow glass rim with crystal-clear translucent center so inner 3D `?` pops sharply
    const rainbow = ctx.createLinearGradient(0, 0, 128, 128);
    rainbow.addColorStop(0.0, "rgba(0, 229, 255, 0.92)");
    rainbow.addColorStop(0.2, "rgba(59, 130, 246, 0.88)");
    rainbow.addColorStop(0.42, "rgba(168, 85, 247, 0.86)");
    rainbow.addColorStop(0.62, "rgba(236, 72, 153, 0.88)");
    rainbow.addColorStop(0.82, "rgba(250, 204, 21, 0.92)");
    rainbow.addColorStop(1.0, "rgba(16, 185, 129, 0.92)");
    ctx.fillStyle = rainbow;
    ctx.fillRect(0, 0, 128, 128);

    // Punch a clear crystal window in the middle of each face so the suspended 3D `?` has maximum clarity
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const clearWin = ctx.createRadialGradient(64, 64, 14, 64, 64, 58);
    clearWin.addColorStop(0.0, "rgba(0, 0, 0, 0.86)");
    clearWin.addColorStop(0.58, "rgba(0, 0, 0, 0.68)");
    clearWin.addColorStop(0.84, "rgba(0, 0, 0, 0.22)");
    clearWin.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    ctx.fillStyle = clearWin;
    ctx.fillRect(0, 0, 128, 128);
    ctx.restore();

    // Cut-crystal diagonal refraction facets & bright glass specular streak
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(128, 0); ctx.lineTo(64, 64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
    ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(128, 128); ctx.lineTo(64, 64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(36, 0); ctx.lineTo(0, 36); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();

    // Crisp iridescent beveled outer frame & bright white crystal corner gleams
    ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 122);
    ctx.strokeStyle = rainbow;
    ctx.lineWidth = 4;
    ctx.strokeRect(9, 9, 110, 110);

    // Subtle prism corner diagonals toward the clear center window
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 10); ctx.lineTo(34, 34);
    ctx.moveTo(118, 10); ctx.lineTo(94, 34);
    ctx.moveTo(10, 118); ctx.lineTo(34, 94);
    ctx.moveTo(118, 118); ctx.lineTo(94, 94);
    ctx.stroke();
  }, { anisotropy });
}

export function makeGpJumpRampTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 128, 256, (ctx) => {
    ctx.fillStyle = "#1E293B"; ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = "#F59E0B";
    for (let y = 14; y < 224; y += 54) {
      ctx.beginPath();
      ctx.moveTo(14, y); ctx.lineTo(64, y + 32); ctx.lineTo(114, y);
      ctx.lineTo(114, y + 18); ctx.lineTo(64, y + 50); ctx.lineTo(14, y + 18);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#FEF08A"; ctx.fillRect(0, 0, 10, 256); ctx.fillRect(118, 0, 10, 256);
  }, { anisotropy });
}

export function makeGpOilSlickTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    const g = ctx.createRadialGradient(60, 58, 8, 64, 64, 58);
    g.addColorStop(0, "rgba(10,12,20,0.96)"); g.addColorStop(0.55, "rgba(28,18,46,0.92)");
    g.addColorStop(0.78, "rgba(14,74,88,0.68)"); g.addColorStop(1, "rgba(10,12,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(64, 64, 56, 48, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(167,139,250,0.34)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(54, 54, 20, 0.3, 2.2); ctx.stroke();
    ctx.strokeStyle = "rgba(45,212,191,0.32)";
    ctx.beginPath(); ctx.arc(72, 70, 16, 3.2, 5.2); ctx.stroke();
  }, { anisotropy });
}

export function makeGpPitGraffitiTex(
  three: typeof THREE,
  lines: readonly [string, string, string],
  anisotropy: number,
) {
  return makeCanvasTexture(three, 1024, 160, (ctx) => {
    ctx.clearRect(0, 0, 1024, 160);
    ctx.fillStyle = "rgba(15,23,42,0.16)";
    ctx.fillRect(18, 122, 988, 22);

    ctx.save(); ctx.translate(46, 56); ctx.rotate(-0.025);
    ctx.font = "900 34px Impact, ui-sans-serif, sans-serif";
    ctx.fillStyle = "#111827"; ctx.fillText(lines[0], 3, 3, 330);
    ctx.fillStyle = "#DC2626"; ctx.fillText(lines[0], 0, 0, 330);
    ctx.font = "700 17px ui-monospace, monospace"; ctx.fillStyle = "#1E293B";
    ctx.fillText("MULTA ₱500 · MAY CCTV (CHAROT)", 4, 28, 320);
    ctx.restore();

    ctx.save(); ctx.translate(415, 86); ctx.rotate(0.04);
    ctx.font = "900 42px 'Comic Sans MS', cursive, sans-serif";
    ctx.lineJoin = "round"; ctx.miterLimit = 2; ctx.lineWidth = 5;
    ctx.strokeStyle = "#0F172A"; ctx.strokeText(lines[1], 0, 0, 270);
    ctx.fillStyle = "#FACC15"; ctx.fillText(lines[1], 0, 0, 270);
    ctx.restore();

    ctx.save(); ctx.translate(715, 72); ctx.rotate(-0.035);
    ctx.font = "900 36px Impact, ui-sans-serif, sans-serif";
    ctx.lineJoin = "round"; ctx.miterLimit = 2; ctx.lineWidth = 5;
    ctx.strokeStyle = "#0F172A"; ctx.strokeText(lines[2], 0, 0, 280);
    ctx.fillStyle = "#38BDF8"; ctx.fillText(lines[2], 0, 0, 280);
    ctx.font = "800 18px ui-sans-serif, sans-serif"; ctx.fillStyle = "#F43F5E";
    ctx.fillText("SANA ALL P1  •  FULL SEND PRE", 12, 30, 260);
    ctx.restore();
  }, { anisotropy });
}

/** Illuminated multi-window skyscraper facade texture for BGC Neon Circuit perimeter towers. */
export function makeNeonTowerTex(three: typeof THREE, anisotropy: number) {
  const tex = makeCanvasTexture(three, 128, 256, (ctx) => {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = "#1E293B";
    for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 3, 256);
    for (let y = 10; y < 246; y += 16) {
      for (let x = 8; x < 120; x += 16) {
        const lit = ((x * 13 + y * 29) % 11);
        if (lit < 5) {
          ctx.fillStyle = lit === 0 ? "#38BDF8" : lit === 1 ? "#F472B6" : lit === 2 ? "#E0F2FE" : "#7DD3FC";
          ctx.fillRect(x, y, 10, 8);
        } else {
          ctx.fillStyle = "#162033";
          ctx.fillRect(x, y, 10, 8);
        }
      }
    }
  }, { anisotropy });
  tex.wrapS = three.RepeatWrapping;
  tex.wrapT = three.RepeatWrapping;
  return tex;
}

/** High-contrast black & yellow industrial hazard stripes + rivets for Overhead Crusher Drop-Blocks. */
export function makeGpCrusherHazardTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 256, 128, (ctx) => {
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#FACC15";
    for (let x = -128; x < 384; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 0);
      ctx.lineTo(x + 76, 128);
      ctx.lineTo(x + 54, 128);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = "#E2E8F0";
    for (const rx of [16, 240]) {
      for (const ry of [16, 112]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, { anisotropy });
}
