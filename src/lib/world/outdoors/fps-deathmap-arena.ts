import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  type FpsBlockKind,
  type FpsRampSurface,
} from "@/lib/world/fps/fps-deathmap-layout";
import { FPS_MAPS } from "@/lib/world/fps/fps-maps";
import type {
  FpsCombatantState,
  FpsExplosionVisual,
  FpsGrenadeState,
  FpsImpactVisual,
  FpsMapId,
  FpsPickupState,
  FpsTracerVisual,
} from "@/lib/world/fps/fps-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { createFpsArenaFxPool } from "@/lib/world/outdoors/fps-arena-fx";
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

/** Zero-GC read-only state shape satisfied by both FpsMatchState (directly) and FpsLiveFrame. */
export interface FpsArenaSyncState {
  combatants: readonly FpsCombatantState[];
  pickups: readonly FpsPickupState[];
  tracers: readonly FpsTracerVisual[];
  impacts: readonly FpsImpactVisual[];
  grenades: readonly FpsGrenadeState[];
  explosions: readonly FpsExplosionVisual[];
}

export interface BuiltFpsDeathmapArena {
  root: THREE.Group;
  applySky: (sky: SkyPalette) => void;
  syncFrame: (state: FpsArenaSyncState, nowSec: number, quality: WorldGraphicsQuality, dt?: number) => void;
  dispose: () => void;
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
 * Builds the isolated full-scale 90m x 90m CS 1.6 `cs_deathmap` / `cs_canyon` 3D arena.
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
    const mesh = new three.Mesh(
      new three.BoxGeometry(b.maxX - b.minX, b.maxY - b.minY, b.maxZ - b.minZ),
      matByKind[b.kind],
    );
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
  staticGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) obj.frustumCulled = false;
  });

  // Visual Buy Zone Ground Borders (subtle translucent green CS buy-zone perimeter strips)
  const bzMat = new three.MeshBasicMaterial({ color: "#22C55E", transparent: true, opacity: 0.22, depthWrite: false });
  for (let i = 0; i < map.buyZones.length; i += 1) {
    const bz = map.buyZones[i]!;
    const strip = new three.Mesh(new three.PlaneGeometry(bz.maxX - bz.minX, 0.35), bzMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set((bz.minX + bz.maxX) * 0.5, 0.04, bz.minZ > 0 ? bz.minZ : bz.maxZ);
    strip.frustumCulled = false;
    root.add(strip);
  }

  // 4. Dynamic Pickup Pads (shared geometries + zero-GC pool)
  const pickupMeshes = new Map<string, THREE.Group>();
  const pickupColors = { awp: "#10B981", medkit: "#EF4444", armor: "#38BDF8", ammo: "#F59E0B" } as const;
  const pickupRingGeo = new three.RingGeometry(0.5, 0.66, 16);
  const pickupGeos = {
    awp: new three.BoxGeometry(0.16, 0.2, 1.05),
    ammo: new three.BoxGeometry(0.54, 0.3, 0.36),
    medkit: new three.BoxGeometry(0.46, 0.34, 0.46),
    armor: new three.BoxGeometry(0.46, 0.34, 0.46),
  };

  // 5. Dynamic Articulated Opponent Rigs Pool + Zero-GC FX Pool
  const opponentCache = createFpsOpponentAssetCache(three);
  const opponentRigs = new Map<string, ArticulatedOpponentRig>();
  const seenIds = new Set<string>();
  const fxPool = createFpsArenaFxPool(three, root);

  return {
    root,
    applySky() {
      // Arena inherits live scene sun + hemisphere sky mood cleanly
    },
    syncFrame(state: FpsArenaSyncState, nowSec: number, curQuality: WorldGraphicsQuality, dt = 0.016) {
      const self = state.combatants[0];
      if (!self) return;

      // Sync pickups
      for (let i = 0; i < state.pickups.length; i += 1) {
        const pk = state.pickups[i]!;
        let g = pickupMeshes.get(pk.id);
        if (!g) {
          g = new three.Group();
          const col = pickupColors[pk.kind];
          const orb = new three.Mesh(
            pickupGeos[pk.kind],
            new three.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.55,
              roughness: 0.25,
            }),
          );
          const ring = new three.Mesh(
            pickupRingGeo,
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

      // Sync articulated opponents (including death collapse, hit flinch & reload animations)
      seenIds.clear();
      const allowShadows = !isPotatoQuality(curQuality) && !isCompactDevice;
      for (let i = 0; i < state.combatants.length; i += 1) {
        const c: FpsCombatantState = state.combatants[i]!;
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

      // Sync all pooled combat FX (zero-GC)
      fxPool.sync(
        {
          self,
          tracers: state.tracers,
          impacts: state.impacts,
          grenades: state.grenades,
          explosions: state.explosions,
        },
        curQuality,
        dt,
      );
    },
    dispose() {
      disposeObject3DTree(three, root);
    },
  };
}
