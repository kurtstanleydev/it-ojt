import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export function makeGpMeadowTex(three: typeof THREE, anisotropy: number) {
  const tex = makeCanvasTexture(three, 256, 256, (ctx) => {
    ctx.fillStyle = "#488E4A"; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#529B53";
    for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 256);
    for (let i = 0; i < 420; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(18,52,24,0.06)";
      ctx.fillRect((i * 53) % 256, (i * 97) % 256, 4, 4);
    }
  }, { anisotropy });
  tex.wrapS = three.RepeatWrapping; tex.wrapT = three.RepeatWrapping;
  tex.repeat.set(32, 28);
  return tex;
}

export function makeGpAsphaltTex(three: typeof THREE, anisotropy: number) {
  const tex = makeCanvasTexture(three, 256, 256, (ctx) => {
    ctx.fillStyle = "#252B35"; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.032)" : "rgba(0,0,0,0.085)";
      ctx.fillRect((i * 71) % 256, (i * 131) % 256, 3, 3);
    }
    ctx.fillStyle = "rgba(12,15,22,0.26)"; ctx.fillRect(58, 0, 34, 256); ctx.fillRect(164, 0, 34, 256);
    ctx.fillStyle = "#F1F5F9"; ctx.fillRect(4, 0, 7, 256); ctx.fillRect(245, 0, 7, 256);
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

export function makeGpGravelTex(three: typeof THREE, anisotropy: number) {
  const tex = makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.fillStyle = "#C9B796"; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(130,108,78,0.22)";
    for (let y = 0; y < 128; y += 8) ctx.fillRect(0, y, 128, 3);
    for (let i = 0; i < 320; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,248,232,0.25)" : "rgba(92,76,54,0.24)";
      ctx.fillRect((i * 37) % 128, (i * 61) % 128, 2, 2);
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
