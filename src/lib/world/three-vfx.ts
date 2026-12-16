import type * as THREE from "three";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import type { WorldEmoteId, WorldGraphicsQuality } from "@/lib/world/types";

interface ParticleSlot {
  active: boolean;
  age: number;
  maxAge: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  baseScale: number;
  spinSpeed: number;
  color: THREE.Color;
}

interface RingSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
}

export interface WorldVfxSystem {
  spawnDust: (x: number, y: number, z: number, count?: number, spread?: number) => void;
  spawnLandingRing: (x: number, y: number, z: number, colorHex?: string) => void;
  spawnEmoteBurst: (x: number, y: number, z: number, emote: WorldEmoteId) => void;
  spawnDeskSparkle: (x: number, y: number, z: number, colorHex?: string, count?: number) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  update: (dt: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

const EMOTE_BURST_PALETTES: Record<
  WorldEmoteId,
  { colors: readonly string[]; count: number; speedY: number; spread: number; gravity: number; scale: number }
> = {
  wave: {
    colors: ["#60A5FA", "#BAE6FD", "#FEF08A"],
    count: 6,
    speedY: 1.5,
    spread: 0.75,
    gravity: -1.6,
    scale: 0.085,
  },
  cheer: {
    colors: ["#FACC15", "#F472B6", "#38BDF8", "#4ADE80"],
    count: 12,
    speedY: 2.5,
    spread: 1.25,
    gravity: -4.2,
    scale: 0.095,
  },
  coffee: {
    colors: ["#FFFDF9", "#FDE68A", "#FED7AA"],
    count: 6,
    speedY: 1.1,
    spread: 0.42,
    gravity: 0.35,
    scale: 0.09,
  },
  focus: {
    colors: ["#38BDF8", "#34D399", "#A5F3FC"],
    count: 8,
    speedY: 1.35,
    spread: 0.9,
    gravity: -0.6,
    scale: 0.08,
  },
  help: {
    colors: ["#FB7185", "#FBBF24", "#F87171"],
    count: 9,
    speedY: 2.1,
    spread: 0.95,
    gravity: -2.8,
    scale: 0.09,
  },
  uwian: {
    colors: ["#C084FC", "#FACC15", "#F472B6", "#38BDF8"],
    count: 14,
    speedY: 2.8,
    spread: 1.35,
    gravity: -4.5,
    scale: 0.1,
  },
  dance: {
    colors: ["#F472B6", "#38BDF8", "#A78BFA", "#FDE047"],
    count: 10,
    speedY: 1.9,
    spread: 1.05,
    gravity: -1.8,
    scale: 0.09,
  },
  stretch: {
    colors: ["#6EE7B7", "#A7F3D0", "#FEF08A"],
    count: 8,
    speedY: 1.45,
    spread: 0.85,
    gravity: 0.25,
    scale: 0.085,
  },
};

/**
 * Zero-allocation instanced 3D particle & shockwave VFX pool.
 * Uses 2 InstancedMeshes (dust spheres + faceted sparkles) and 3 reusable ground rings,
 * keeping per-frame GC allocations at 0 and draw calls to at most 5 total!
 */
export function createWorldVfxSystem(
  three: typeof THREE,
  scene: THREE.Scene,
): WorldVfxSystem {
  const MAX_DUST = 24;
  const MAX_SPARK = 36;
  const dummy = new three.Object3D();
  const whiteCol = new three.Color("#FFFDF7");

  const dustGeo = new three.SphereGeometry(0.1, 6, 5);
  const dustMat = new three.MeshBasicMaterial({
    color: "#FFFDF7",
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const dustInst = new three.InstancedMesh(dustGeo, dustMat, MAX_DUST);
  dustInst.frustumCulled = false;
  dustInst.count = 0;
  scene.add(dustInst);

  const sparkGeo = new three.OctahedronGeometry(1, 0);
  const sparkMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const sparkInst = new three.InstancedMesh(sparkGeo, sparkMat, MAX_SPARK);
  sparkInst.frustumCulled = false;
  sparkInst.count = 0;
  scene.add(sparkInst);

  const makeSlot = (): ParticleSlot => ({
    active: false,
    age: 0,
    maxAge: 0.5,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    gravity: 0,
    baseScale: 1,
    spinSpeed: 4,
    color: new three.Color("#FFFFFF"),
  });

  const dustSlots: ParticleSlot[] = Array.from({ length: MAX_DUST }, makeSlot);
  const sparkSlots: ParticleSlot[] = Array.from({ length: MAX_SPARK }, makeSlot);

  const ringGeo = new three.RingGeometry(0.24, 0.36, 22);
  const ringSlots: RingSlot[] = Array.from({ length: 3 }, () => {
    const mat = new three.MeshBasicMaterial({
      color: "#FFFDF7",
      transparent: true,
      opacity: 0,
      side: three.DoubleSide,
      depthWrite: false,
    });
    const mesh = new three.Mesh(ringGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    return {
      mesh,
      mat,
      active: false,
      age: 0,
      maxAge: 0.42,
      startScale: 0.55,
      endScale: 2.2,
    };
  });

  let potatoMode = false;

  function setQuality(quality: WorldGraphicsQuality) {
    potatoMode = isPotatoQuality(quality);
    if (potatoMode) {
      dustInst.count = 0;
      for (const s of dustSlots) s.active = false;
      for (const r of ringSlots) {
        r.active = false;
        r.mesh.visible = false;
      }
    }
  }

  function spawnDust(x: number, y: number, z: number, count = 3, spread = 0.9) {
    if (potatoMode) return;
    let spawned = 0;
    for (let i = 0; i < MAX_DUST && spawned < count; i += 1) {
      const s = dustSlots[i]!;
      if (s.active) continue;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * spread;
      s.active = true;
      s.age = 0;
      s.maxAge = 0.36 + Math.random() * 0.22;
      s.x = x + (Math.random() - 0.5) * 0.14;
      s.y = y;
      s.z = z + (Math.random() - 0.5) * 0.14;
      s.vx = Math.cos(a) * spd;
      s.vy = 0.35 + Math.random() * 0.35;
      s.vz = Math.sin(a) * spd;
      s.gravity = -0.35;
      s.baseScale = 0.75 + Math.random() * 0.55;
      s.spinSpeed = 0;
      s.color.copy(whiteCol);
      spawned += 1;
    }
  }

  function spawnLandingRing(x: number, y: number, z: number, colorHex = "#FFFDF7") {
    if (potatoMode) return;
    const slot = ringSlots.find((r) => !r.active) ?? ringSlots[0]!;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.38;
    slot.startScale = 0.5;
    slot.endScale = 2.05;
    slot.mat.color.set(colorHex);
    slot.mat.opacity = 0.65;
    slot.mesh.position.set(x, y + 0.03, z);
    slot.mesh.scale.setScalar(slot.startScale);
    slot.mesh.visible = true;
  }

  function spawnEmoteBurst(x: number, y: number, z: number, emote: WorldEmoteId) {
    const cfg = EMOTE_BURST_PALETTES[emote];
    const targetCount = potatoMode ? Math.min(4, cfg.count) : cfg.count;
    let spawned = 0;
    for (let i = 0; i < MAX_SPARK && spawned < targetCount; i += 1) {
      const s = sparkSlots[i]!;
      if (s.active) continue;
      const angle = (Math.PI * 2 * spawned) / targetCount + Math.random() * 0.45;
      const spd = (0.45 + Math.random() * 0.55) * cfg.spread;
      s.active = true;
      s.age = 0;
      s.maxAge = 0.72 + Math.random() * 0.48;
      s.x = x + Math.cos(angle) * 0.22;
      s.y = y + 1.05 + Math.random() * 0.35;
      s.z = z + Math.sin(angle) * 0.22;
      s.vx = Math.cos(angle) * spd;
      s.vy = cfg.speedY * (0.7 + Math.random() * 0.5);
      s.vz = Math.sin(angle) * spd;
      s.gravity = cfg.gravity;
      s.baseScale = cfg.scale * (0.75 + Math.random() * 0.5);
      s.spinSpeed = 4 + Math.random() * 5;
      s.color.set(cfg.colors[spawned % cfg.colors.length]!);
      spawned += 1;
    }
    spawnLandingRing(x, y, z, cfg.colors[0]!);
  }

  function spawnDeskSparkle(
    x: number,
    y: number,
    z: number,
    colorHex = "#FACC15",
    count = 10,
  ) {
    const palette = [colorHex, "#FEF08A", "#FFFFFF", "#7DD3FC"];
    const targetCount = potatoMode ? Math.min(4, count) : count;
    let spawned = 0;
    for (let i = 0; i < MAX_SPARK && spawned < targetCount; i += 1) {
      const s = sparkSlots[i]!;
      if (s.active) continue;
      const angle = (Math.PI * 2 * spawned) / targetCount + Math.random() * 0.4;
      const spd = 0.55 + Math.random() * 0.65;
      s.active = true;
      s.age = 0;
      s.maxAge = 0.52 + Math.random() * 0.34;
      s.x = x + Math.cos(angle) * 0.16;
      s.y = y + Math.random() * 0.18;
      s.z = z + Math.sin(angle) * 0.16;
      s.vx = Math.cos(angle) * spd;
      s.vy = 1.15 + Math.random() * 0.95;
      s.vz = Math.sin(angle) * spd;
      s.gravity = -2.4;
      s.baseScale = 0.055 + Math.random() * 0.04;
      s.spinSpeed = 5 + Math.random() * 6;
      s.color.set(palette[spawned % palette.length]!);
      spawned += 1;
    }
  }

  function stepPool(
    slots: ParticleSlot[],
    inst: THREE.InstancedMesh,
    dt: number,
    expandOnFade: boolean,
  ) {
    let visibleCount = 0;
    for (let i = 0; i < slots.length; i += 1) {
      const s = slots[i]!;
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        continue;
      }
      s.vy += s.gravity * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.04, s.y + s.vy * dt);
      s.z += s.vz * dt;
      const t = s.age / s.maxAge;
      const scale = expandOnFade
        ? s.baseScale * (1 + t * 0.85) * (1 - t * 0.65)
        : s.baseScale * Math.sin(Math.min(1, t) * Math.PI) * 1.25;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.age * s.spinSpeed, s.age * s.spinSpeed * 1.3, 0);
      dummy.scale.setScalar(Math.max(0.005, scale));
      dummy.updateMatrix();
      inst.setMatrixAt(visibleCount, dummy.matrix);
      if (!expandOnFade) {
        inst.setColorAt(visibleCount, s.color);
      }
      visibleCount += 1;
    }
    inst.count = visibleCount;
    if (visibleCount > 0) {
      inst.instanceMatrix.needsUpdate = true;
      if (!expandOnFade && inst.instanceColor) {
        inst.instanceColor.needsUpdate = true;
      }
    }
  }

  function update(dt: number, reducedMotion: boolean) {
    if (reducedMotion) {
      dustInst.count = 0;
      sparkInst.count = 0;
      for (const r of ringSlots) {
        r.active = false;
        r.mesh.visible = false;
      }
      return;
    }
    stepPool(dustSlots, dustInst, dt, true);
    stepPool(sparkSlots, sparkInst, dt, false);

    for (const r of ringSlots) {
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.maxAge) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.maxAge;
      const easeOut = 1 - (1 - t) * (1 - t);
      r.mesh.scale.setScalar(r.startScale + (r.endScale - r.startScale) * easeOut);
      r.mat.opacity = (1 - t) * 0.62;
    }
  }

  function dispose() {
    scene.remove(dustInst, sparkInst);
    dustInst.dispose();
    sparkInst.dispose();
    dustGeo.dispose();
    dustMat.dispose();
    sparkGeo.dispose();
    sparkMat.dispose();
    ringGeo.dispose();
    for (const r of ringSlots) {
      scene.remove(r.mesh);
      r.mat.dispose();
    }
  }

  return {
    spawnDust,
    spawnLandingRing,
    spawnEmoteBurst,
    spawnDeskSparkle,
    setQuality,
    update,
    dispose,
  };
}
