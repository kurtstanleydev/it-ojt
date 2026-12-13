import type * as THREE from "three";
import { MAX_TRAIL_PIPS, type EngineContext } from "@/lib/world/engine/engine-types";
import { getGroundElevation } from "@/lib/world/layout";
import type { PathPoint2D } from "@/lib/world/pathfinding";
import { to3dX, to3dZ } from "@/lib/world/three-room";

export function createPathTrailAndRipple(three: typeof THREE, scene: THREE.Scene) {
  // Expanding floor tap target ring
  const rippleMat = new three.MeshBasicMaterial({
    color: "#FACC15",
    transparent: true,
    opacity: 0,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const rippleMesh = new three.Mesh(
    new three.RingGeometry(0.18, 0.32, 20),
    rippleMat,
  );
  rippleMesh.rotation.x = -Math.PI / 2;
  rippleMesh.position.y = 0.04;
  rippleMesh.visible = false;
  scene.add(rippleMesh);

  // Lightweight 1-draw-call dotted ground path preview (hidden when idle; zero per-frame allocs!)
  const pathTrailDummy = new three.Object3D();
  const pathTrailInst = new three.InstancedMesh(
    new three.CircleGeometry(0.11, 10),
    new three.MeshBasicMaterial({
      color: "#FEF08A",
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    MAX_TRAIL_PIPS,
  );
  pathTrailInst.visible = false;
  pathTrailInst.frustumCulled = false;
  scene.add(pathTrailInst);

  return { rippleMat, rippleMesh, pathTrailDummy, pathTrailInst };
}

export function clearPathTrail(ctx: EngineContext) {
  ctx.pathTrailInst.visible = false;
  ctx.pathTrailInst.count = 0;
}

export function cancelWalkTargets(ctx: EngineContext) {
  ctx.walkTarget = null;
  ctx.interiorWalkTarget = null;
  ctx.walkStuckSec = 0;
  clearPathTrail(ctx);
}

export function syncOutdoorPathTrail(
  ctx: EngineContext,
  fromX: number,
  fromY: number,
  waypoints: readonly PathPoint2D[],
  startIdx: number,
) {
  if (startIdx >= waypoints.length) {
    clearPathTrail(ctx);
    return;
  }
  const spacing = 48; // ~1.2m between trail pips outdoors
  let pipCount = 0;
  let carry = spacing * 0.65;
  let prevX = fromX;
  let prevY = fromY;

  for (let i = startIdx; i < waypoints.length && pipCount < MAX_TRAIL_PIPS; i += 1) {
    const wp = waypoints[i];
    if (!wp) continue;
    const dx = wp.x - prevX;
    const dy = wp.y - prevY;
    const segLen = Math.hypot(dx, dy);
    if (segLen > 1) {
      let d = carry;
      while (d < segLen - 12 && pipCount < MAX_TRAIL_PIPS) {
        const t = d / segLen;
        const px = prevX + dx * t;
        const py = prevY + dy * t;
        ctx.pathTrailDummy.position.set(
          to3dX(px),
          getGroundElevation(px, py) + 0.036,
          to3dZ(py),
        );
        ctx.pathTrailDummy.rotation.set(-Math.PI / 2, 0, 0);
        ctx.pathTrailDummy.scale.setScalar(1);
        ctx.pathTrailDummy.updateMatrix();
        ctx.pathTrailInst.setMatrixAt(pipCount, ctx.pathTrailDummy.matrix);
        pipCount += 1;
        d += spacing;
      }
      carry = Math.max(0, d - segLen);
    }
    prevX = wp.x;
    prevY = wp.y;
  }
  ctx.pathTrailInst.count = pipCount;
  ctx.pathTrailInst.visible = pipCount > 0;
  if (pipCount > 0) ctx.pathTrailInst.instanceMatrix.needsUpdate = true;
}

export function syncInteriorPathTrail(
  ctx: EngineContext,
  fromX: number,
  fromZ: number,
  waypoints: readonly PathPoint2D[],
  startIdx: number,
) {
  if (startIdx >= waypoints.length) {
    clearPathTrail(ctx);
    return;
  }
  const spacing = 0.95;
  let pipCount = 0;
  let carry = spacing * 0.6;
  let prevX = fromX;
  let prevZ = fromZ;

  for (let i = startIdx; i < waypoints.length && pipCount < MAX_TRAIL_PIPS; i += 1) {
    const wp = waypoints[i];
    if (!wp) continue;
    const dx = wp.x - prevX;
    const dz = wp.y - prevZ;
    const segLen = Math.hypot(dx, dz);
    if (segLen > 0.05) {
      let d = carry;
      while (d < segLen - 0.28 && pipCount < MAX_TRAIL_PIPS) {
        const t = d / segLen;
        ctx.pathTrailDummy.position.set(prevX + dx * t, 0.036, prevZ + dz * t);
        ctx.pathTrailDummy.rotation.set(-Math.PI / 2, 0, 0);
        ctx.pathTrailDummy.scale.setScalar(0.82);
        ctx.pathTrailDummy.updateMatrix();
        ctx.pathTrailInst.setMatrixAt(pipCount, ctx.pathTrailDummy.matrix);
        pipCount += 1;
        d += spacing;
      }
      carry = Math.max(0, d - segLen);
    }
    prevX = wp.x;
    prevZ = wp.y;
  }
  ctx.pathTrailInst.count = pipCount;
  ctx.pathTrailInst.visible = pipCount > 0;
  if (pipCount > 0) ctx.pathTrailInst.instanceMatrix.needsUpdate = true;
}

export function placeRipple3d(ctx: EngineContext, x3: number, y3: number, z3: number) {
  ctx.rippleMesh.position.set(x3, y3, z3);
  ctx.rippleMesh.visible = true;
  ctx.rippleAge = 0;
}

export function placeRipple(ctx: EngineContext, wx: number, wy: number) {
  placeRipple3d(ctx, to3dX(wx), getGroundElevation(wx, wy) + 0.03, to3dZ(wy));
}

export function spawnDust3d(
  ctx: EngineContext,
  x3: number,
  baseY: number,
  z3: number,
  count = 3,
) {
  if (ctx.reducedMotion) return;
  ctx.vfx.spawnDust(x3, baseY, z3, count);
}

export function spawnDust(ctx: EngineContext, wx: number, wy: number, count = 3) {
  spawnDust3d(ctx, to3dX(wx), getGroundElevation(wx, wy) + 0.06, to3dZ(wy), count);
}
