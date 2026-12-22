import type * as THREE from "three";
import type {
  FpsCombatantState,
  FpsExplosionVisual,
  FpsGrenadeState,
  FpsImpactVisual,
  FpsTracerVisual,
} from "@/lib/world/fps/fps-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";

interface ShellCasingParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  ttl: number;
  bounced: boolean;
}

interface DustPuffParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  ttl: number;
  maxTtl: number;
}

export interface FpsArenaFxSyncInput {
  self: FpsCombatantState;
  tracers: readonly FpsTracerVisual[];
  impacts: readonly FpsImpactVisual[];
  grenades: readonly FpsGrenadeState[];
  explosions: readonly FpsExplosionVisual[];
}

export interface FpsArenaFxPool {
  sync: (input: FpsArenaFxSyncInput, curQuality: WorldGraphicsQuality, dt: number) => void;
}

/**
 * Zero-GC pre-allocated 3D combat FX pool:
 * - Pooled bullet tracer LineSegments
 * - Pooled impact sparks + rising dust/blood puffs
 * - Bouncing brass shell casings (floor-collide + spin damping)
 * - Persistent wall scorch decals (ring buffer)
 * - Flying 3D HE / Flash grenades + expanding shockwave spheres
 */
export function createFpsArenaFxPool(three: typeof THREE, root: THREE.Group): FpsArenaFxPool {
  // 1. Pooled Tracer Lines
  const MAX_TRACERS = 24;
  const tracerPosArr = new Float32Array(MAX_TRACERS * 2 * 3);
  const tracerGeo = new three.BufferGeometry();
  const tracerAttr = new three.BufferAttribute(tracerPosArr, 3);
  tracerGeo.setAttribute("position", tracerAttr);
  const tracerMat = new three.LineBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.85 });
  const tracerLines = new three.LineSegments(tracerGeo, tracerMat);
  tracerLines.frustumCulled = false;
  root.add(tracerLines);

  // 2. Pooled Impact Sparks
  const MAX_IMPACTS = 20;
  const impactMeshes: THREE.Mesh[] = [];
  const impactGeo = new three.OctahedronGeometry(0.095, 0);
  const sparkMat = new three.MeshBasicMaterial({ color: "#FDE047" });
  const fleshMat = new three.MeshBasicMaterial({ color: "#FB7185" });
  for (let i = 0; i < MAX_IMPACTS; i += 1) {
    const m = new three.Mesh(impactGeo, sparkMat);
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    impactMeshes.push(m);
  }

  // 3. Pooled Dust / Impact Smoke Puffs (14 lightweight fading billboards)
  const MAX_PUFFS = 14;
  const puffGeo = new three.DodecahedronGeometry(0.14, 0);
  const puffs: DustPuffParticle[] = [];
  for (let i = 0; i < MAX_PUFFS; i += 1) {
    const mat = new three.MeshBasicMaterial({ color: "#D6C7B2", transparent: true, opacity: 0.45, depthWrite: false });
    const mesh = new three.Mesh(puffGeo, mat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    root.add(mesh);
    puffs.push({ mesh, mat, vx: 0, vy: 0, vz: 0, ttl: 0, maxTtl: 0.45 });
  }
  let puffCursor = 0;

  // 4. Pooled Bouncing Brass Shell Casings
  const MAX_SHELLS = 18;
  const shellGeo = new three.CylinderGeometry(0.011, 0.011, 0.042, 6);
  const shellMat = new three.MeshStandardMaterial({ color: "#FACC15", roughness: 0.22, metalness: 0.88 });
  const shells: ShellCasingParticle[] = [];
  for (let i = 0; i < MAX_SHELLS; i += 1) {
    const mesh = new three.Mesh(shellGeo, shellMat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    root.add(mesh);
    shells.push({ mesh, vx: 0, vy: 0, vz: 0, ttl: 0, bounced: false });
  }
  let shellCursor = 0;
  let lastSelfShotSeq = -1;

  // 5. Pooled 3D Grenades
  const MAX_GRENADES = 8;
  const nadeGeo = new three.CylinderGeometry(0.08, 0.08, 0.22, 8);
  const heMat = new three.MeshStandardMaterial({ color: "#3F6212", roughness: 0.45, metalness: 0.35 });
  const flashNadeMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.35, metalness: 0.65 });
  const nadeMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_GRENADES; i += 1) {
    const m = new three.Mesh(nadeGeo, heMat);
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    nadeMeshes.push(m);
  }

  // 6. Pooled Explosion / Flash Shockwaves
  const MAX_EXPLOSIONS = 6;
  const expGeo = new three.SphereGeometry(1, 12, 10);
  const expMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  for (let i = 0; i < MAX_EXPLOSIONS; i += 1) {
    const mat = new three.MeshBasicMaterial({ color: "#F97316", transparent: true, opacity: 0.75, depthWrite: false });
    const mesh = new three.Mesh(expGeo, mat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    root.add(mesh);
    expMeshes.push({ mesh, mat });
  }

  // 7. Pooled Wall Bullet Scorch Decals (28 persistent marks)
  const MAX_DECALS = 28;
  const decalGeo = new three.BoxGeometry(0.095, 0.095, 0.095);
  const decalMat = new three.MeshBasicMaterial({ color: "#1C1917", transparent: true, opacity: 0.72 });
  const decalMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_DECALS; i += 1) {
    const d = new three.Mesh(decalGeo, decalMat);
    d.visible = false;
    d.frustumCulled = false;
    root.add(d);
    decalMeshes.push(d);
  }
  let decalCursor = 0;
  let lastImpactFxId = 0;

  return {
    sync(input: FpsArenaFxSyncInput, curQuality: WorldGraphicsQuality, dt: number) {
      const { self } = input;
      const showFx = !isPotatoQuality(curQuality);

      // Eject pooled brass shell casing when self fires a firearm
      if (showFx && lastSelfShotSeq !== -1 && self.shotSeq !== lastSelfShotSeq && self.weapon !== "knife") {
        const sh = shells[shellCursor % MAX_SHELLS]!;
        shellCursor += 1;
        const rightX = -Math.cos(self.yaw);
        const rightZ = Math.sin(self.yaw);
        const fwdX = Math.sin(self.yaw);
        const fwdZ = Math.cos(self.yaw);
        sh.mesh.position.set(
          self.x + rightX * 0.24 + fwdX * 0.42,
          self.y + self.eyeHeight - 0.14,
          self.z + rightZ * 0.24 + fwdZ * 0.42,
        );
        sh.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        const ejectSpd = 2.1 + Math.random() * 0.85;
        sh.vx = self.vx * 0.35 + rightX * ejectSpd;
        sh.vy = 1.45 + Math.random() * 0.55;
        sh.vz = self.vz * 0.35 + rightZ * ejectSpd;
        sh.ttl = 1.05;
        sh.bounced = false;
        sh.mesh.visible = true;
      }
      lastSelfShotSeq = self.shotSeq;

      for (let i = 0; i < MAX_SHELLS; i += 1) {
        const sh = shells[i]!;
        if (sh.ttl <= 0) continue;
        sh.ttl -= dt;
        if (sh.ttl <= 0 || !showFx) {
          sh.ttl = 0;
          sh.mesh.visible = false;
          continue;
        }
        sh.vy -= 14.8 * dt;
        sh.mesh.position.x += sh.vx * dt;
        sh.mesh.position.y += sh.vy * dt;
        sh.mesh.position.z += sh.vz * dt;
        if (sh.mesh.position.y <= 0.025 && sh.vy < 0) {
          sh.mesh.position.y = 0.025;
          sh.vy = -sh.vy * 0.38;
          sh.vx *= 0.62;
          sh.vz *= 0.62;
          sh.bounced = true;
        }
        const spin = sh.bounced ? 5 : 16;
        sh.mesh.rotation.x += dt * spin;
        sh.mesh.rotation.z += dt * (spin * 0.75);
      }

      // Sync tracer lines
      tracerLines.visible = showFx && input.tracers.length > 0;
      if (tracerLines.visible) {
        const count = Math.min(MAX_TRACERS, input.tracers.length);
        for (let i = 0; i < count; i += 1) {
          const t = input.tracers[i]!;
          const o = i * 6;
          tracerPosArr[o] = t.x0; tracerPosArr[o + 1] = t.y0; tracerPosArr[o + 2] = t.z0;
          tracerPosArr[o + 3] = t.x1; tracerPosArr[o + 4] = t.y1; tracerPosArr[o + 5] = t.z1;
        }
        tracerGeo.setDrawRange(0, count * 2);
        tracerAttr.needsUpdate = true;
      }

      // Sync impact sparks, dust puffs & persistent wall scorch decals
      const maxImp = !showFx ? 0 : isLowQuality(curQuality) ? 8 : MAX_IMPACTS;
      for (let i = 0; i < MAX_IMPACTS; i += 1) {
        const m = impactMeshes[i]!;
        if (i < maxImp && i < input.impacts.length) {
          const imp = input.impacts[i]!;
          m.visible = true;
          m.position.set(imp.x, imp.y, imp.z);
          m.material = imp.isFlesh ? fleshMat : sparkMat;
          m.rotation.y += dt * 14;
          m.scale.setScalar(Math.max(0.25, imp.ttl * 4.4));
          if (imp.id > lastImpactFxId) {
            lastImpactFxId = imp.id;
            if (!imp.isFlesh) {
              const decal = decalMeshes[decalCursor % MAX_DECALS]!;
              decalCursor += 1;
              decal.position.set(imp.x, imp.y, imp.z);
              decal.rotation.set(Math.random() * 0.4, Math.random() * 0.4, Math.random() * 0.4);
              decal.visible = true;
            }
            if (!isLowQuality(curQuality)) {
              const pf = puffs[puffCursor % MAX_PUFFS]!;
              puffCursor += 1;
              pf.mesh.position.set(imp.x, imp.y, imp.z);
              pf.vx = (Math.random() - 0.5) * 0.7;
              pf.vy = 0.55 + Math.random() * 0.45;
              pf.vz = (Math.random() - 0.5) * 0.7;
              pf.maxTtl = imp.isFlesh ? 0.28 : 0.44;
              pf.ttl = pf.maxTtl;
              pf.mat.color.set(imp.isFlesh ? "#FB7185" : "#D6C7B2");
              pf.mesh.scale.setScalar(0.5);
              pf.mesh.visible = true;
            }
          }
        } else {
          m.visible = false;
        }
      }

      // Step dust/hit puffs
      for (let i = 0; i < MAX_PUFFS; i += 1) {
        const pf = puffs[i]!;
        if (pf.ttl <= 0) continue;
        pf.ttl -= dt;
        if (pf.ttl <= 0 || !showFx) {
          pf.ttl = 0;
          pf.mesh.visible = false;
          continue;
        }
        const prog = 1 - pf.ttl / pf.maxTtl;
        pf.mesh.position.x += pf.vx * dt;
        pf.mesh.position.y += pf.vy * dt;
        pf.mesh.position.z += pf.vz * dt;
        pf.mesh.scale.setScalar(0.5 + prog * 1.6);
        pf.mat.opacity = Math.max(0, (1 - prog) * 0.42);
      }

      // Sync flying 3D grenades
      for (let i = 0; i < MAX_GRENADES; i += 1) {
        const m = nadeMeshes[i]!;
        if (i < input.grenades.length) {
          const g = input.grenades[i]!;
          m.visible = true;
          m.position.set(g.x, g.y, g.z);
          m.material = g.kind === "he" ? heMat : flashNadeMat;
          m.rotation.x += dt * 9;
          m.rotation.z += dt * 7;
        } else {
          m.visible = false;
        }
      }

      // Sync expanding explosion / flash shockwaves
      for (let i = 0; i < MAX_EXPLOSIONS; i += 1) {
        const slot = expMeshes[i]!;
        if (i < input.explosions.length) {
          const ex = input.explosions[i]!;
          const progress = 1 - Math.max(0, ex.ttl) / Math.max(0.01, ex.maxTtl);
          slot.mesh.visible = true;
          slot.mesh.position.set(ex.x, ex.y + 0.3, ex.z);
          const radius = ex.kind === "he" ? 0.6 + progress * 4.4 : 0.4 + progress * 2.8;
          slot.mesh.scale.setScalar(radius);
          slot.mat.color.set(ex.kind === "he" ? "#F97316" : "#FFFFFF");
          slot.mat.opacity = Math.max(0, (1 - progress) * (ex.kind === "he" ? 0.72 : 0.9));
        } else {
          slot.mesh.visible = false;
        }
      }
    },
  };
}
