import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export interface FpsWeaponTexturePack {
  brushedSteel: THREE.CanvasTexture;
  laminatedWood: THREE.CanvasTexture;
  stipplePolymer: THREE.CanvasTexture;
  tacticalFabric: THREE.CanvasTexture;
}

/**
 * Generates lightweight 128x128 procedural surface textures for FPS viewmodels
 * (brushed gunmetal, laminated rifle wood, stippled grip polymer, and tactical sleeve weave).
 * Created once per viewmodel rig (~0.25 MB total VRAM, zero extra draw calls).
 */
export function createFpsWeaponTexturePack(three: typeof THREE): FpsWeaponTexturePack {
  const brushedSteel = makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#526072";
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 2) {
        const v = (y * 19 + 7) % 15;
        ctx.fillStyle = v < 7 ? "rgba(255,255,255,0.06)" : "rgba(10,15,24,0.09)";
        ctx.fillRect(0, y, 128, 1);
      }
      // Subtle machined bevel highlight
      ctx.fillStyle = "rgba(226,232,240,0.14)";
      ctx.fillRect(0, 0, 128, 6);
      ctx.fillStyle = "rgba(15,23,42,0.18)";
      ctx.fillRect(0, 122, 128, 6);
    },
    { repeatX: 1, repeatY: 1 },
  );

  const laminatedWood = makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#9C5A24";
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 3) {
        const wave = Math.sin(y * 0.22) * 0.5 + 0.5;
        ctx.fillStyle = wave > 0.55 ? "rgba(180,108,45,0.28)" : "rgba(58,28,8,0.22)";
        ctx.fillRect(0, y, 128, 2);
      }
      for (let i = 0; i < 140; i += 1) {
        const x = (i * 37) % 128;
        const y = (i * 53) % 128;
        ctx.fillStyle = "rgba(45,20,5,0.14)";
        ctx.fillRect(x, y, 14, 1);
      }
    },
    { repeatX: 1, repeatY: 1 },
  );

  const stipplePolymer = makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#181E29";
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 4) {
        for (let x = 0; x < 128; x += 4) {
          const checker = ((x + y) >> 2) & 1;
          ctx.fillStyle = checker ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.16)";
          ctx.fillRect(x, y, 2, 2);
        }
      }
    },
    { repeatX: 2, repeatY: 2 },
  );

  const tacticalFabric = makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#26303D";
      ctx.fillRect(0, 0, 128, 128);
      // Ripstop grid weave
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < 128; i += 8) {
        ctx.fillRect(i, 0, 1, 128);
        ctx.fillRect(0, i, 128, 1);
      }
      ctx.fillStyle = "rgba(15,23,42,0.18)";
      for (let i = 4; i < 128; i += 8) {
        ctx.fillRect(i, 0, 1, 128);
      }
    },
    { repeatX: 2, repeatY: 2 },
  );

  return { brushedSteel, laminatedWood, stipplePolymer, tacticalFabric };
}
