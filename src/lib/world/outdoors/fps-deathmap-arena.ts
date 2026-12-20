import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  FPS_ARENA_HALF_SIZE,
  FPS_DEATHMAP_BOXES,
  FPS_DEATHMAP_RAMPS,
  type FpsBlockKind,
  type FpsRampSurface,
} from "@/lib/world/fps/fps-deathmap-layout";
import type { FpsCombatantState, FpsLiveFrame } from "@/lib/world/fps/fps-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { SkyPalette } from "@/lib/world/sky";
import {
  createFpsArenaGroundTexture,
  createFpsConcreteWallTexture,
  createFpsCrateTexture,
  createFpsSandstoneTexture,
} from "@/lib/world/textures/fps-textures";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface BuiltFpsDeathmapArena {
  root: THREE.Group;
  applySky: (sky: SkyPalette) => void;
  syncFrame: (frame: FpsLiveFrame, nowSec: number, quality: WorldGraphicsQuality) => void;
  dispose: () => void;
}

interface OpponentRig {
  root: THREE.Group;
  body: THREE.Mesh;
  vest: THREE.Mesh;
  head: THREE.Mesh;
  gun: THREE.Group;
  hpFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
  shieldRing: THREE.Mesh;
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

  // Wedge: top sloped quad + 2 side triangles + back vertical quad
  const pos = new Float32Array([
    // Top slope
    x0, y00, z0, x0, y01, z1, x1, y11, z1,
    x0, y00, z0, x1, y11, z1, x1, y10, z0,
    // Left side
    x0, 0, z0, x0, 0, z1, x0, y01, z1,
    x0, 0, z0, x0, y01, z1, x0, y00, z0,
    // Right side
    x1, 0, z0, x1, y10, z0, x1, y11, z1,
    x1, 0, z0, x1, y11, z1, x1, 0, z1,
  ]);
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function createOpponentRig(three: typeof THREE, teamColor: string): OpponentRig {
  const root = new three.Group();
  const skinMat = new three.MeshLambertMaterial({ color: "#F6D5B0" });
  const bodyMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const vestMat = new three.MeshLambertMaterial({ color: teamColor });
  const helmetMat = new three.MeshLambertMaterial({ color: "#334155" });
  const gunMat = new three.MeshLambertMaterial({ color: "#0F172A" });

  // Cozy stylized chibi tactical fighter (~1.68m tall, matching physics hitbox 1:1!)
  const body = new three.Mesh(new three.CylinderGeometry(0.32, 0.36, 0.92, 10), bodyMat);
  body.position.y = 0.56;
  body.castShadow = true;

  const vest = new three.Mesh(new three.BoxGeometry(0.68, 0.54, 0.48), vestMat);
  vest.position.y = 0.72;
  vest.castShadow = true;

  const head = new three.Mesh(new three.SphereGeometry(0.32, 12, 10), skinMat);
  head.position.y = 1.44;
  head.castShadow = true;

  const helmet = new three.Mesh(new three.SphereGeometry(0.345, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), helmetMat);
  helmet.position.y = 1.48;

  const visor = new three.Mesh(new three.BoxGeometry(0.42, 0.12, 0.14), vestMat);
  visor.position.set(0, 1.46, 0.28);

  const gun = new three.Group();
  const barrel = new three.Mesh(new three.BoxGeometry(0.09, 0.11, 0.72), gunMat);
  barrel.position.set(0.34, 0.92, 0.32);
  gun.add(barrel);

  // Overhead compact HP bar
  const hpBarGroup = new three.Group();
  hpBarGroup.position.set(0, 1.98, 0);
  const hpBg = new three.Mesh(
    new three.PlaneGeometry(0.86, 0.11),
    new three.MeshBasicMaterial({ color: "#0F172A", side: three.DoubleSide }),
  );
  const hpFill = new three.Mesh(
    new three.PlaneGeometry(0.82, 0.075),
    new three.MeshBasicMaterial({ color: teamColor, side: three.DoubleSide }),
  );
  hpFill.position.z = 0.005;
  hpBarGroup.add(hpBg, hpFill);

  const shieldRing = new three.Mesh(
    new three.RingGeometry(0.45, 0.56, 18),
    new three.MeshBasicMaterial({ color: "#38BDF8", side: three.DoubleSide, transparent: true, opacity: 0.7 }),
  );
  shieldRing.rotation.x = -Math.PI / 2;
  shieldRing.position.y = 0.05;
  shieldRing.visible = false;

  root.add(body, vest, head, helmet, visor, gun, hpBarGroup, shieldRing);
  return { root, body, vest, head, gun, hpFill, hpBarGroup, shieldRing };
}

/**
 * Builds the isolated full-scale 90m x 90m CS 1.6 `cs_deathmap` 3D arena.
 * Static geometry is batched via `optimizeStaticSubtree()` for minimal draw calls.
 */
export function buildFullScaleFpsDeathmapArena(
  three: typeof THREE,
  quality: WorldGraphicsQuality,
  anisotropy: number,
): BuiltFpsDeathmapArena {
  const root = new three.Group();
  root.name = "fps-deathmap-arena";
  const staticGroup = new three.Group();
  root.add(staticGroup);

  const groundMat = new three.MeshStandardMaterial({
    map: createFpsArenaGroundTexture(three, anisotropy),
    roughness: 0.9,
    metalness: 0.02,
  });
  const sandstoneMat = new three.MeshStandardMaterial({
    map: createFpsSandstoneTexture(three, anisotropy),
    roughness: 0.88,
    metalness: 0.02,
  });
  const concreteMat = new three.MeshStandardMaterial({
    map: createFpsConcreteWallTexture(three, anisotropy),
    roughness: 0.86,
    metalness: 0.04,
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
  });

  // 1. Arena Ground Plane (94m x 94m) + surrounding desert floor apron
  const ground = new three.Mesh(
    new three.PlaneGeometry(FPS_ARENA_HALF_SIZE * 2 + 4, FPS_ARENA_HALF_SIZE * 2 + 4),
    groundMat,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  staticGroup.add(ground);

  const outerDesert = new three.Mesh(
    new three.PlaneGeometry(360, 360),
    new three.MeshLambertMaterial({ color: "#D6C098" }),
  );
  outerDesert.rotation.x = -Math.PI / 2;
  outerDesert.position.y = -0.05;
  staticGroup.add(outerDesert);

  // Atmospheric Desert Sky Dome (isolated from hidden outdoorRoot skyDome!)
  const skyTex = makeCanvasTexture(three, 16, 128, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#1D78D6");
    grad.addColorStop(0.45, "#7CC7F7");
    grad.addColorStop(0.72, "#E8DEC8");
    grad.addColorStop(1, "#D6C098");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 128);
  });
  const skyDome = new three.Mesh(
    new three.SphereGeometry(210, 16, 12),
    new three.MeshBasicMaterial({ map: skyTex, side: three.BackSide, fog: false, depthWrite: false }),
  );
  root.add(skyDome);

  // 2. Build all 1:1 boxes from FPS_DEATHMAP_BOXES
  const matByKind: Record<FpsBlockKind, THREE.Material> = {
    perimeter: sandstoneMat,
    sandstone: sandstoneMat,
    concrete: concreteMat,
    crate: crateMat,
    catwalk: catwalkMat,
    pillar: concreteMat,
    tunnel_roof: concreteMat,
  };
  for (let i = 0; i < FPS_DEATHMAP_BOXES.length; i += 1) {
    const b = FPS_DEATHMAP_BOXES[i]!;
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    const d = b.maxZ - b.minZ;
    const mesh = new three.Mesh(new three.BoxGeometry(w, h, d), matByKind[b.kind]);
    mesh.position.set((b.minX + b.maxX) * 0.5, (b.minY + b.maxY) * 0.5, (b.minZ + b.maxZ) * 0.5);
    mesh.castShadow = !isPotatoQuality(quality) && b.kind !== "tunnel_roof";
    mesh.receiveShadow = true;
    staticGroup.add(mesh);
  }

  // 3. Build 1:1 catwalk ramps
  for (let i = 0; i < FPS_DEATHMAP_RAMPS.length; i += 1) {
    const ramp = new three.Mesh(buildRampGeometry(three, FPS_DEATHMAP_RAMPS[i]!), catwalkMat);
    ramp.receiveShadow = true;
    staticGroup.add(ramp);
  }

  optimizeStaticSubtree(three, staticGroup, {
    keepRootDynamic: true,
    disposeReplaced: false,
  });

  // 4. Dynamic Pickup Pads (rotating glowing icons)
  const pickupMeshes = new Map<string, THREE.Group>();
  const pickupColors = { awp: "#10B981", medkit: "#EF4444", armor: "#38BDF8" } as const;

  // 5. Dynamic Opponent Rigs Pool
  const opponentRigs = new Map<string, OpponentRig>();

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

  return {
    root,
    applySky() {
      // Arena inherits live scene sun + hemisphere sky mood cleanly
    },
    syncFrame(frame: FpsLiveFrame, nowSec: number, curQuality: WorldGraphicsQuality) {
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

      // Sync opponents
      const seenIds = new Set<string>();
      const self = frame.self;
      for (let i = 0; i < frame.combatants.length; i += 1) {
        const c: FpsCombatantState = frame.combatants[i]!;
        if (c.isSelf) continue;
        seenIds.add(c.id);
        let rig = opponentRigs.get(c.id);
        if (!rig) {
          const teamHex =
            c.team === "alpha" ? "#38BDF8" : c.team === "bravo" ? "#F43F5E" : "#F59E0B";
          rig = createOpponentRig(three, teamHex);
          root.add(rig.root);
          opponentRigs.set(c.id, rig);
        }
        rig.root.visible = c.alive;
        if (!c.alive) continue;
        rig.root.position.set(c.x, c.y, c.z);
        rig.root.rotation.y = c.yaw;
        const crouchScale = c.crouching ? 0.72 : 1.0;
        rig.root.scale.set(1, crouchScale, 1);
        rig.hpBarGroup.lookAt(self.x, self.y + self.eyeHeight, self.z);
        const hpRatio = Math.max(0.01, c.hp / c.maxHp);
        rig.hpFill.scale.x = hpRatio;
        rig.hpFill.position.x = -(1 - hpRatio) * 0.41;
        rig.shieldRing.visible = c.spawnShieldTimer > 0;
      }
      for (const [id, rig] of opponentRigs.entries()) {
        if (!seenIds.has(id)) {
          root.remove(rig.root);
          disposeObject3DTree(three, rig.root);
          opponentRigs.delete(id);
        }
      }

      // Sync tracer lines (skip on potato tier)
      const showFx = !isPotatoQuality(curQuality);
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

      // Sync impact sparks (halved on eco, off on potato)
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
        } else {
          m.visible = false;
        }
      }
    },
    dispose() {
      disposeObject3DTree(three, root);
    },
  };
}
