import type * as THREE from "three";
import type { GymBuildContext } from "@/lib/world/interiors/moby-gym/gym-shell";

export const GYM_BOXING_RING_CENTER = { x: 4.35, z: -0.75 } as const;

/**
 * Builds an unmistakable 3D championship Boxing Ring inside Moby Gym's East-Center wing:
 * - Elevated canvas deck (2.65m x 2.65m) with navy mat & crimson apron
 * - 4 steel corner posts with Red / Blue / White turnbuckle cushions
 * - 3-tier taut Red / White / Blue ring ropes & side entry steps
 * - Interactive hit proxy ("gym-boxing-ring") for 1v1 PvP & Bot Boxing matches
 */
export function buildGymBoxingRing(ctx: GymBuildContext): void {
  const { three, mats, root, interactables, makeProxy } = ctx;
  const { steelDarkMat, whiteMat, redPlateMat, bluePlateMat } = mats;
  const cx = GYM_BOXING_RING_CENTER.x;
  const cz = GYM_BOXING_RING_CENTER.z;
  const ringSize = 2.65;
  const half = ringSize * 0.5;
  const deckH = 0.36;

  const apronMat = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.72 });
  const canvasMat = new three.MeshStandardMaterial({ color: "#EFF6FF", roughness: 0.85 });
  const ropeRedMat = new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.45 });
  const ropeWhiteMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.5 });
  const ropeBlueMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.45 });

  // Elevated Ring Platform + Canvas Top
  const base = new three.Mesh(new three.BoxGeometry(ringSize, deckH, ringSize), apronMat);
  base.position.set(cx, deckH * 0.5, cz);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const matTop = new three.Mesh(new three.BoxGeometry(ringSize - 0.14, 0.04, ringSize - 0.14), canvasMat);
  matTop.position.set(cx, deckH + 0.02, cz);
  matTop.receiveShadow = true;
  root.add(matTop);

  // Center Ring Emblem Circle
  const emblem = new three.Mesh(
    new three.RingGeometry(0.42, 0.54, 24),
    new three.MeshBasicMaterial({ color: "#F97316", side: three.DoubleSide }),
  );
  emblem.rotation.x = -Math.PI * 0.5;
  emblem.position.set(cx, deckH + 0.045, cz);
  root.add(emblem);

  // 4 Corner Posts + Red / Blue / White Turnbuckles
  const postGeo = new three.CylinderGeometry(0.06, 0.06, 1.38, 10);
  const padGeo = new three.CylinderGeometry(0.095, 0.095, 0.92, 10);
  const corners: ReadonlyArray<[number, number, THREE.Material]> = [
    [-half + 0.12, -half + 0.12, redPlateMat],
    [half - 0.12, half - 0.12, bluePlateMat],
    [half - 0.12, -half + 0.12, whiteMat],
    [-half + 0.12, half - 0.12, whiteMat],
  ];
  for (const [ox, oz, padMat] of corners) {
    const post = new three.Mesh(postGeo, steelDarkMat);
    post.position.set(cx + ox, deckH + 0.68, cz + oz);
    post.castShadow = true;
    root.add(post);

    const pad = new three.Mesh(padGeo, padMat);
    pad.position.set(cx + ox * 0.92, deckH + 0.62, cz + oz * 0.92);
    root.add(pad);
  }

  // 3-Tier Taut Ring Ropes around all 4 sides
  const span = ringSize - 0.24;
  const ropeMats = [ropeRedMat, ropeWhiteMat, ropeBlueMat] as const;
  const ropeY = [deckH + 0.42, deckH + 0.72, deckH + 1.02] as const;
  const ropeGeoX = new three.CylinderGeometry(0.018, 0.018, span, 7);
  ropeGeoX.rotateZ(Math.PI * 0.5);
  const ropeGeoZ = new three.CylinderGeometry(0.018, 0.018, span, 7);
  ropeGeoZ.rotateX(Math.PI * 0.5);

  ropeY.forEach((ry, idx) => {
    const rMat = ropeMats[idx]!;
    for (const sz of [-half + 0.12, half - 0.12]) {
      const r = new three.Mesh(ropeGeoX, rMat);
      r.position.set(cx, ry, cz + sz);
      root.add(r);
    }
    for (const sx of [-half + 0.12, half - 0.12]) {
      const r = new three.Mesh(ropeGeoZ, rMat);
      r.position.set(cx + sx, ry, cz);
      root.add(r);
    }
  });

  // Side Entry Steps on the West edge
  const step1 = new three.Mesh(new three.BoxGeometry(0.32, 0.18, 0.72), steelDarkMat);
  step1.position.set(cx - half - 0.18, 0.09, cz);
  root.add(step1);

  const ringProxy = makeProxy(
    "experience",
    "gym-boxing-ring",
    ringSize + 0.3,
    1.8,
    ringSize + 0.3,
    cx,
    0.9,
    cz,
  );
  root.add(ringProxy);
  interactables.push(ringProxy);
}
