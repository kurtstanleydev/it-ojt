import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";
import type { KartTrackBiome } from "@/lib/world/vehicles/kart-gp-tracks";

export function makeGpGroundTex(three: typeof THREE, biome: KartTrackBiome, anisotropy: number) {
  const tex = makeCanvasTexture(three, 256, 256, (ctx) => {
    if (biome === "coastal") {
      ctx.fillStyle = "#DEC28D"; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#D5B67E";
      for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 12);
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,250,235,0.12)" : "rgba(150,115,65,0.1)";
        ctx.fillRect((i * 53) % 256, (i * 97) % 256, 3, 3);
      }
    } else if (biome === "touge") {
      ctx.fillStyle = "#2E5A44"; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#36664E";
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 28, 256);
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(200,235,215,0.04)" : "rgba(14,34,24,0.1)";
        ctx.fillRect((i * 61) % 256, (i * 89) % 256, 4, 4);
      }
    } else if (biome === "neon") {
      ctx.fillStyle = "#111624"; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(56,189,248,0.14)";
      ctx.lineWidth = 2;
      for (let p = 0; p < 256; p += 64) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
      }
    } else if (biome === "volcano") {
      ctx.fillStyle = "#251E21"; ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 380; i += 1) {
        ctx.fillStyle = i % 3 === 0 ? "rgba(234,88,12,0.14)" : "rgba(12,8,10,0.22)";
        ctx.fillRect((i * 47) % 256, (i * 103) % 256, 5, 5);
      }
      ctx.strokeStyle = "rgba(249,115,22,0.32)";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(78, 96); ctx.lineTo(142, 184); ctx.lineTo(212, 256); ctx.stroke();
    } else if (biome === "heritage") {
      ctx.fillStyle = "#C6986E"; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(116,74,42,0.18)";
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
        const off = (y / 32) % 2 === 0 ? 0 : 24;
        for (let x = off; x < 256; x += 48) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = "#488E4A"; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#529B53";
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 256);
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(18,52,24,0.06)";
        ctx.fillRect((i * 53) % 256, (i * 97) % 256, 4, 4);
      }
    }
  }, { anisotropy });
  tex.wrapS = three.RepeatWrapping; tex.wrapT = three.RepeatWrapping;
  tex.repeat.set(52, 48);
  return tex;
}

export function makeGpAsphaltTex(three: typeof THREE, biome: KartTrackBiome, anisotropy: number) {
  const tex = makeCanvasTexture(three, 256, 256, (ctx) => {
    const base =
      biome === "neon" ? "#161B29"
        : biome === "volcano" ? "#211B1E"
          : biome === "heritage" ? "#605A55"
            : biome === "touge" ? "#2E353F"
              : "#252B35";
    ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
    if (biome === "heritage") {
      ctx.strokeStyle = "rgba(38,32,26,0.28)";
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
        const off = (y / 24) % 2 === 0 ? 0 : 16;
        for (let x = off; x < 256; x += 32) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 24); ctx.stroke();
        }
      }
    } else {
      for (let i = 0; i < 420; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.032)" : "rgba(0,0,0,0.085)";
        ctx.fillRect((i * 71) % 256, (i * 131) % 256, 3, 3);
      }
      ctx.fillStyle = "rgba(12,15,22,0.26)"; ctx.fillRect(58, 0, 34, 256); ctx.fillRect(164, 0, 34, 256);
    }
    if (biome === "touge") {
      ctx.fillStyle = "#FACC15";
      for (let y = 12; y < 256; y += 52) ctx.fillRect(125, y, 6, 26);
    } else if (biome === "neon") {
      ctx.fillStyle = "#F472B6";
      for (let y = 10; y < 256; y += 48) ctx.fillRect(126, y, 4, 24);
    }
    const edge =
      biome === "neon" ? "#38BDF8"
        : biome === "volcano" ? "#F97316"
          : biome === "heritage" ? "#FEF3C7"
            : "#F1F5F9";
    ctx.fillStyle = edge; ctx.fillRect(4, 0, 7, 256); ctx.fillRect(245, 0, 7, 256);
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
      ctx.fillStyle = "rgba(130,108,78,0.22)";
      for (let y = 0; y < 128; y += 8) ctx.fillRect(0, y, 128, 3);
      for (let i = 0; i < 320; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,248,232,0.25)" : "rgba(92,76,54,0.24)";
        ctx.fillRect((i * 37) % 128, (i * 61) % 128, 2, 2);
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

export function makeGpItemBoxTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, "#38BDF8"); grad.addColorStop(0.5, "#6366F1"); grad.addColorStop(1, "#F59E0B");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#F8FAFC"; ctx.lineWidth = 10; ctx.strokeRect(7, 7, 114, 114);
    ctx.strokeStyle = "rgba(15,23,42,0.45)"; ctx.lineWidth = 3; ctx.strokeRect(15, 15, 98, 98);
    ctx.fillStyle = "#0F172A"; ctx.font = "900 80px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("?", 67, 72);
    ctx.fillStyle = "#FEF08A"; ctx.fillText("?", 64, 68);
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
