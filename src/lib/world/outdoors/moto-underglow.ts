import type * as THREE from "three";
import {
  emitSpeedTrapTrigger,
  getWorldGrindVisualState,
} from "@/lib/world/progression/world-grind-visual-bridge";
import type { MotoUnderglowId } from "@/lib/world/progression/world-shop-catalog";
import { checkSpeedTrapCrossing } from "@/lib/world/progression/world-speed-traps";
import { playWorldChime } from "@/lib/world/sfx";

const speedTrapLastTriggerMs = new Map<string, number>();

const UNDERGLOW_HEX: Record<Exclude<MotoUnderglowId, "none">, number> = {
  cyan: 0x22d3ee,
  gold: 0xfacc15,
  rose: 0xfb7185,
};

let cachedGlowTex: THREE.CanvasTexture | null = null;

function getUnderglowTexture(three: typeof THREE): THREE.CanvasTexture | null {
  if (cachedGlowTex) return cachedGlowTex;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 48, 4, 32, 48, 30);
  grad.addColorStop(0, "rgba(255,255,255,0.88)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.42)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 96);
  const tex = new three.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedGlowTex = tex;
  return tex;
}

const UNDERGLOW_MESH_NAME = "__moto_underglow_decal";

export function syncActiveMotoUnderglow(
  three: typeof THREE,
  bikeGroup: THREE.Object3D,
  isNight: boolean,
): void {
  const equipped = getWorldGrindVisualState().equippedUnderglow;
  let mesh = bikeGroup.getObjectByName(UNDERGLOW_MESH_NAME) as THREE.Mesh | undefined;

  if (equipped === "none") {
    if (mesh) mesh.visible = false;
    return;
  }

  if (!mesh) {
    const tex = getUnderglowTexture(three);
    const mat = new three.MeshBasicMaterial({
      color: UNDERGLOW_HEX[equipped],
      map: tex ?? undefined,
      transparent: true,
      opacity: 0.72,
      blending: three.AdditiveBlending,
      depthWrite: false,
    });
    mesh = new three.Mesh(new three.PlaneGeometry(1.45, 2.35), mat);
    mesh.name = UNDERGLOW_MESH_NAME;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0.035, 0);
    mesh.renderOrder = 2;
    bikeGroup.add(mesh);
  }

  const mat = mesh.material as THREE.MeshBasicMaterial;
  mat.color.setHex(UNDERGLOW_HEX[equipped]);
  mat.opacity = isNight ? 0.84 : 0.56;
  mesh.visible = true;
}

export function hideMotoUnderglow(bikeGroup: THREE.Object3D): void {
  const mesh = bikeGroup.getObjectByName(UNDERGLOW_MESH_NAME);
  if (mesh) mesh.visible = false;
}

export function stepMotorcycleGrindExtras(
  three: typeof THREE,
  bikeGroup: THREE.Object3D,
  isNight: boolean,
  prevWx: number,
  prevWy: number,
  nextWx: number,
  nextWy: number,
  speedKph: number,
  nowMs: number,
): void {
  syncActiveMotoUnderglow(three, bikeGroup, isNight);
  const hit = checkSpeedTrapCrossing(
    prevWx,
    prevWy,
    nextWx,
    nextWy,
    speedKph,
    speedTrapLastTriggerMs,
    nowMs,
  );
  if (hit) {
    speedTrapLastTriggerMs.set(hit.trap.id, nowMs);
    emitSpeedTrapTrigger(hit, nowMs);
    playWorldChime(940);
  }
}
