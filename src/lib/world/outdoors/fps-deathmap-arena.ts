import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  type FpsBlockKind,
  type FpsRampSurface,
} from "@/lib/world/fps/fps-deathmap-layout";
import { FPS_MAPS } from "@/lib/world/fps/fps-maps";
import type { FpsCombatantState, FpsLiveFrame, FpsMapId } from "@/lib/world/fps/fps-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import {
  addFpsArenaTacticalProps,
  addFpsCanyonTacticalProps,
} from "@/lib/world/outdoors/fps-arena-props";
import {
  createArticulatedOpponentRig,
  createFpsOpponentAssetCache,
  syncArticulatedOpponentRig,
  type ArticulatedOpponentRig,
} from "@/lib/world/outdoors/fps-opponent-rig";
import type { SkyPalette } from "@/lib/world/sky";
import {
  createFpsCanyonGrassTexture,
  createFpsSlateDividerTexture,
  createFpsStoneBrickTexture,
} from "@/lib/world/textures/fps-canyon-textures";
import {
  createFpsArenaGroundTexture,
  createFpsConcreteWallTexture,
  createFpsCrateTexture,
  createFpsMasonryBumpTexture,
  createFpsSandstoneTexture,
} from "@/lib/world/textures/fps-textures";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface BuiltFpsDeathmapArena {
  root: THREE.Group;
  applySky: (sky: SkyPalette) => void;
  syncFrame: (frame: FpsLiveFrame, nowSec: number, quality: WorldGraphicsQuality, dt?: number) => void;
  dispose: () => void;
}

interface ShellCasingParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  ttl: number;
}

function buildRampGeometry(three: typeof THREE, r: FpsRampSurface): THREE.BufferGeometry {
  const x0 = r.minX;
  const x1 = r.maxX;
  const z0 = r.minZ;
  const z1 = r.maxZ;
  const y00 = r.riseDir === "+z" || r.riseDir === "+x" ? r.yLow : r.yHigh;
  const y10 = r.riseDir === "+z" ? r.yLow : r.riseDir === "-z" ? r.yHigh : r.riseDir === "+x" ? r.yHigh : r.yLow;
  const y01 = r.riseDir === "+z" ? r.yHigh : r.riseDir === "-z" ? r.yLow : r.riseDir === "+x" ? r.yLow : r.yHigh;
  const y11 = r.riseDir === "+z" || r.riseDir === "+x" ? r.yHigh : r.yLow;

  const pos = new Float32Array([
    x0, y00, z0, x0, y01, z1, x1, y11, z1,
    x0, y00, z0, x1, y11, z1, x1, y10, z0,
    x0, 0, z0, x0, 0, z1, x0, y01, z1,
    x0, 0, z0, x0, y01, z1, x0, y00, z0,
    x1, 0, z0, x1, y10, z0, x1, y11, z1,
    x1, 0, z0, x1, y11, z1, x1, 0, z1,
  ]);
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds the isolated full-scale 90m x 90m CS 1.6 `cs_deathmap` 3D arena.
 * Static geometry & tactical diorama props are merged via `optimizeStaticSubtree()`.
 */
export function buildFullScaleFpsDeathmapArena(
  three: typeof THREE,
  quality: WorldGraphicsQuality,
  anisotropy: number,
  mapId: FpsMapId = "cs_deathmap",
  isCompactDevice = false,
): BuiltFpsDeathmapArena {
  const map = FPS_MAPS[mapId] ?? FPS_MAPS.cs_deathmap;
  const isCanyon = map.theme === "canyon";
  const root = new three.Group();
  root.name = `fps-arena-${map.id}`;
  const staticGroup = new three.Group();
  root.add(staticGroup);

  // Skip per-fragment bumpMap derivatives on mobile/low tiers for locked mobile FPS
  const useBump = !isLowQuality(quality) && !isCompactDevice;
  const masonryBump = useBump ? createFpsMasonryBumpTexture(three, anisotropy) : null;

  const groundMat = new three.MeshStandardMaterial({
    map: isCanyon
      ? createFpsCanyonGrassTexture(three, anisotropy)
      : createFpsArenaGroundTexture(three, anisotropy),
    roughness: 0.92,
    metalness: 0.02,
  });
  const perimeterMat = new three.MeshStandardMaterial({
    map: isCanyon
      ? createFpsStoneBrickTexture(three, anisotropy)
      : createFpsSandstoneTexture(three, anisotropy),
    bumpMap: masonryBump,
    bumpScale: useBump ? 0.035 : 0,
    roughness: 0.86,
    metalness: 0.02,
  });
  const sandstoneMat = new three.MeshStandardMaterial({
    map: isCanyon
      ? createFpsSlateDividerTexture(three, anisotropy)
      : createFpsSandstoneTexture(three, anisotropy),
    bumpMap: masonryBump,
    bumpScale: useBump ? 0.032 : 0,
    roughness: 0.85,
    metalness: 0.04,
  });
  const concreteMat = new three.MeshStandardMaterial({
    map: createFpsConcreteWallTexture(three, anisotropy),
    bumpMap: masonryBump,
    bumpScale: useBump ? 0.024 : 0,
    roughness: 0.84,
    metalness: 0.05,
  });
  const crateMat = new three.MeshStandardMaterial({
    map: createFpsCrateTexture(three, anisotropy),
    roughness: 0.82,
    metalness: 0.02,
  });
  const catwalkMat = new three.MeshStandardMaterial({
    color: "#64748B",
    roughness: 0.74,
    metalness: 0.18,
    side: three.DoubleSide,
  });

  // 1. Arena Ground Plane + surrounding desert floor apron
  const ground = new three.Mesh(
    new three.PlaneGeometry(map.halfX * 2 + 4, map.halfZ * 2 + 4),
    groundMat,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  staticGroup.add(ground);

  const outerDesert = new three.Mesh(
    new three.PlaneGeometry(360, 360),
    new three.MeshLambertMaterial({ color: isCanyon ? "#C8A684" : "#D6C098" }),
  );
  outerDesert.rotation.x = -Math.PI / 2;
  outerDesert.position.y = -0.05;
  staticGroup.add(outerDesert);

  // Atmospheric Desert / Canyon Sky Dome
  const skyTex = makeCanvasTexture(three, 16, 128, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, isCanyon ? "#1B6ED2" : "#1D78D6");
    grad.addColorStop(0.45, isCanyon ? "#84C5F4" : "#7CC7F7");
    grad.addColorStop(0.72, isCanyon ? "#E2D2BC" : "#E8DEC8");
    grad.addColorStop(1, isCanyon ? "#C8A684" : "#D6C098");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 128);
  });
  const skyDome = new three.Mesh(
    new three.SphereGeometry(210, 16, 12),
    new three.MeshBasicMaterial({ map: skyTex, side: three.BackSide, fog: false, depthWrite: false }),
  );
  root.add(skyDome);

  // 2. Build all 1:1 boxes from active map
  const matByKind: Record<FpsBlockKind, THREE.Material> = {
    perimeter: perimeterMat,
    sandstone: sandstoneMat,
    concrete: concreteMat,
    crate: crateMat,
    catwalk: catwalkMat,
    pillar: concreteMat,
    tunnel_roof: concreteMat,
  };
  for (let i = 0; i < map.boxes.length; i += 1) {
    const b = map.boxes[i]!;
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    const d = b.maxZ - b.minZ;
    const mesh = new three.Mesh(new three.BoxGeometry(w, h, d), matByKind[b.kind]);
    mesh.position.set((b.minX + b.maxX) * 0.5, (b.minY + b.maxY) * 0.5, (b.minZ + b.maxZ) * 0.5);
    mesh.castShadow = !isPotatoQuality(quality) && b.kind !== "tunnel_roof";
    mesh.receiveShadow = true;
    staticGroup.add(mesh);
  }

  // 3. Build 1:1 ramps + merged map-specific diorama props
  for (let i = 0; i < map.ramps.length; i += 1) {
    const ramp = new three.Mesh(buildRampGeometry(three, map.ramps[i]!), catwalkMat);
    ramp.receiveShadow = true;
    staticGroup.add(ramp);
  }
  if (isCanyon) addFpsCanyonTacticalProps(three, staticGroup, quality);
  else addFpsArenaTacticalProps(three, staticGroup, quality);

  optimizeStaticSubtree(three, staticGroup, {
    keepRootDynamic: true,
    disposeReplaced: false,
  });
  // Prevent frustum-culling pop-out on merged static arena chunks at steep/close FPS angles
  staticGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.frustumCulled = false;
    }
  });

  // 4. Dynamic Pickup Pads (rotating glowing icons, including Ammo Crates)
  const pickupMeshes = new Map<string, THREE.Group>();
  const pickupColors = { awp: "#10B981", medkit: "#EF4444", armor: "#38BDF8", ammo: "#F59E0B" } as const;

  // 5. Dynamic Articulated Opponent Rigs Pool (shared geometries + zero-GC seenIds set!)
  const opponentCache = createFpsOpponentAssetCache(three);
  const opponentRigs = new Map<string, ArticulatedOpponentRig>();
  const seenIds = new Set<string>();

  // 5b. Visual Buy Zone Ground Borders (subtle translucent green CS buy-zone perimeter strips)
  const bzMat = new three.MeshBasicMaterial({ color: "#22C55E", transparent: true, opacity: 0.22, depthWrite: false });
  for (let i = 0; i < map.buyZones.length; i += 1) {
    const bz = map.buyZones[i]!;
    const bw = bz.maxX - bz.minX;
    const strip = new three.Mesh(new three.PlaneGeometry(bw, 0.35), bzMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set((bz.minX + bz.maxX) * 0.5, 0.04, bz.minZ > 0 ? bz.minZ : bz.maxZ);
    staticGroup.add(strip);
  }

  // 6. Pooled Tracer Lines (zero per-frame geometry allocation)
  const MAX_TRACERS = 24;
  const tracerPosArr = new Float32Array(MAX_TRACERS * 2 * 3);
  const tracerGeo = new three.BufferGeometry();
  const tracerAttr = new three.BufferAttribute(tracerPosArr, 3);
  tracerGeo.setAttribute("position", tracerAttr);
  const tracerMat = new three.LineBasicMaterial({ color: "#FDE047", transparent: true, opacity: 0.88 });
  const tracerLines = new three.LineSegments(tracerGeo, tracerMat);
  tracerLines.frustumCulled = false;
  root.add(tracerLines);

  // 7. Pooled Impact Sparks
  const MAX_IMPACTS = 20;
  const impactMeshes: THREE.Mesh[] = [];
  const impactGeo = new three.SphereGeometry(0.11, 6, 6);
  const sparkMat = new three.MeshBasicMaterial({ color: "#FBBF24" });
  const fleshMat = new three.MeshBasicMaterial({ color: "#FB7185" });
  for (let i = 0; i < MAX_IMPACTS; i += 1) {
    const m = new three.Mesh(impactGeo, sparkMat);
    m.visible = false;
    root.add(m);
    impactMeshes.push(m);
  }

  // 8. Pooled Ejected Brass Shell Casings (18 pre-allocated cylinders, disabled on potato)
  const MAX_SHELLS = 18;
  const shellGeo = new three.CylinderGeometry(0.012, 0.012, 0.042, 6);
  const shellMat = new three.MeshStandardMaterial({ color: "#FACC15", roughness: 0.25, metalness: 0.85 });
  const shells: ShellCasingParticle[] = [];
  for (let i = 0; i < MAX_SHELLS; i += 1) {
    const mesh = new three.Mesh(shellGeo, shellMat);
    mesh.visible = false;
    root.add(mesh);
    shells.push({ mesh, vx: 0, vy: 0, vz: 0, ttl: 0 });
  }
  let shellCursor = 0;
  let lastSelfShotSeq = -1;

  // 9. Pooled 3D Grenades & Fiery Explosion / Flash Spheres (zero per-frame allocs)
  const MAX_GRENADES = 8;
  const nadeGeo = new three.CylinderGeometry(0.08, 0.08, 0.22, 8);
  const heMat = new three.MeshStandardMaterial({ color: "#3F6212", roughness: 0.45, metalness: 0.35 });
  const flashNadeMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.35, metalness: 0.65 });
  const nadeMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_GRENADES; i += 1) {
    const m = new three.Mesh(nadeGeo, heMat);
    m.visible = false;
    root.add(m);
    nadeMeshes.push(m);
  }

  const MAX_EXPLOSIONS = 6;
  const expGeo = new three.SphereGeometry(1, 12, 10);
  const expMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  for (let i = 0; i < MAX_EXPLOSIONS; i += 1) {
    const mat = new three.MeshBasicMaterial({ color: "#F97316", transparent: true, opacity: 0.75, depthWrite: false });
    const mesh = new three.Mesh(expGeo, mat);
    mesh.visible = false;
    root.add(mesh);
    expMeshes.push({ mesh, mat });
  }

  // 10. Pooled Bullet Impact Scorch Marks (24 persistent marks on walls/crates, zero GC)
  const MAX_DECALS = 24;
  const decalGeo = new three.SphereGeometry(0.065, 6, 5);
  const decalMat = new three.MeshBasicMaterial({ color: "#1C1917", transparent: true, opacity: 0.78 });
  const decalMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_DECALS; i += 1) {
    const d = new three.Mesh(decalGeo, decalMat);
    d.visible = false;
    root.add(d);
    decalMeshes.push(d);
  }
  let decalCursor = 0;
  let lastDecalImpactId = 0;

  return {
    root,
    applySky() {
      // Arena inherits live scene sun + hemisphere sky mood cleanly
    },
    syncFrame(frame: FpsLiveFrame, nowSec: number, curQuality: WorldGraphicsQuality, dt = 0.016) {
      // Sync pickups
      for (let i = 0; i < frame.pickups.length; i += 1) {
        const pk = frame.pickups[i]!;
        let g = pickupMeshes.get(pk.id);
        if (!g) {
          g = new three.Group();
          const col = pickupColors[pk.kind];
          const orb = new three.Mesh(
            pk.kind === "awp"
              ? new three.BoxGeometry(0.16, 0.2, 1.05)
              : pk.kind === "ammo"
                ? new three.BoxGeometry(0.54, 0.3, 0.36)
                : new three.BoxGeometry(0.46, 0.34, 0.46),
            new three.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.55,
              roughness: 0.25,
            }),
          );
          const ring = new three.Mesh(
            new three.RingGeometry(0.5, 0.66, 16),
            new three.MeshBasicMaterial({ color: col, side: three.DoubleSide, transparent: true, opacity: 0.65 }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = -0.58;
          g.add(orb, ring);
          root.add(g);
          pickupMeshes.set(pk.id, g);
        }
        g.visible = pk.available;
        if (pk.available) {
          g.position.set(pk.x, pk.y + 0.65 + Math.sin(nowSec * 3.2 + i) * 0.1, pk.z);
          g.children[0]!.rotation.y = nowSec * 1.8 + i;
        }
      }

      // Sync articulated opponents (including death collapse & hit flinch!)
      seenIds.clear();
      const self = frame.self;
      const allowShadows = !isPotatoQuality(curQuality) && !isCompactDevice;
      for (let i = 0; i < frame.combatants.length; i += 1) {
        const c: FpsCombatantState = frame.combatants[i]!;
        if (c.isSelf) continue;
        seenIds.add(c.id);
        let rig = opponentRigs.get(c.id);
        if (!rig) {
          const teamHex =
            c.team === "alpha" ? "#38BDF8" : c.team === "bravo" ? "#F43F5E" : "#F59E0B";
          rig = createArticulatedOpponentRig(three, opponentCache, teamHex, allowShadows);
          root.add(rig.root);
          opponentRigs.set(c.id, rig);
        }
        syncArticulatedOpponentRig(rig, c, self);
      }
      for (const [id, rig] of opponentRigs.entries()) {
        if (!seenIds.has(id)) {
          root.remove(rig.root);
          rig.vestMat.dispose();
          (rig.hpFill.material as THREE.Material).dispose();
          opponentRigs.delete(id);
        }
      }

      // Eject pooled brass shell casing when self fires a firearm
      const showFx = !isPotatoQuality(curQuality);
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
        const ejectSpd = 2.1 + Math.random() * 0.8;
        sh.vx = self.vx * 0.4 + rightX * ejectSpd;
        sh.vy = 1.45 + Math.random() * 0.55;
        sh.vz = self.vz * 0.4 + rightZ * ejectSpd;
        sh.ttl = 0.65;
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
        sh.vy -= 14.5 * dt;
        sh.mesh.position.x += sh.vx * dt;
        sh.mesh.position.y += sh.vy * dt;
        sh.mesh.position.z += sh.vz * dt;
        sh.mesh.rotation.x += dt * 16;
        sh.mesh.rotation.z += dt * 12;
      }

      // Sync tracer lines (skip on potato tier)
      tracerLines.visible = showFx && frame.tracers.length > 0;
      if (tracerLines.visible) {
        const count = Math.min(MAX_TRACERS, frame.tracers.length);
        for (let i = 0; i < count; i += 1) {
          const t = frame.tracers[i]!;
          const o = i * 6;
          tracerPosArr[o] = t.x0; tracerPosArr[o + 1] = t.y0; tracerPosArr[o + 2] = t.z0;
          tracerPosArr[o + 3] = t.x1; tracerPosArr[o + 4] = t.y1; tracerPosArr[o + 5] = t.z1;
        }
        tracerGeo.setDrawRange(0, count * 2);
        tracerAttr.needsUpdate = true;
      }

      // Sync impact sparks & stamp persistent wall bullet marks (halved on eco, off on potato)
      const maxImp = !showFx ? 0 : isLowQuality(curQuality) ? 8 : MAX_IMPACTS;
      for (let i = 0; i < MAX_IMPACTS; i += 1) {
        const m = impactMeshes[i]!;
        if (i < maxImp && i < frame.impacts.length) {
          const imp = frame.impacts[i]!;
          m.visible = true;
          m.position.set(imp.x, imp.y, imp.z);
          m.material = imp.isFlesh ? fleshMat : sparkMat;
          const s = Math.max(0.2, imp.ttl * 4.5);
          m.scale.setScalar(s);
          if (!imp.isFlesh && imp.id > lastDecalImpactId) {
            lastDecalImpactId = imp.id;
            const decal = decalMeshes[decalCursor % MAX_DECALS]!;
            decalCursor += 1;
            decal.position.set(imp.x, imp.y, imp.z);
            decal.visible = true;
          }
        } else {
          m.visible = false;
        }
      }

      // Sync flying 3D grenades
      for (let i = 0; i < MAX_GRENADES; i += 1) {
        const m = nadeMeshes[i]!;
        if (i < frame.grenades.length) {
          const g = frame.grenades[i]!;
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
        if (i < frame.explosions.length) {
          const ex = frame.explosions[i]!;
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
    dispose() {
      disposeObject3DTree(three, root);
    },
  };
}
