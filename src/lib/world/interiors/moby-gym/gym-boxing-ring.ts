import type * as THREE from "three";
import type { GymBuildContext } from "@/lib/world/interiors/moby-gym/gym-shell";
import { softBox } from "@/lib/world/model-geometry";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

export const GYM_BOXING_RING_CENTER = { x: 12.5, z: -0.35, deckY: 0.42 } as const;

function createRingCanvasTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      // Deep navy outer perimeter apron rim
      ctx.fillStyle = "#172554";
      ctx.fillRect(0, 0, 512, 512);

      // Athletic royal-to-sky blue canvas field (Stick N Move arena vibe!)
      const grad = ctx.createRadialGradient(256, 256, 36, 256, 256, 240);
      grad.addColorStop(0, "#38BDF8");
      grad.addColorStop(0.55, "#2563EB");
      grad.addColorStop(1, "#1D4ED8");
      ctx.fillStyle = grad;
      ctx.fillRect(24, 24, 464, 464);

      // Crisp white competition perimeter lines
      ctx.strokeStyle = "rgba(248, 250, 252, 0.9)";
      ctx.lineWidth = 6;
      ctx.strokeRect(38, 38, 436, 436);

      // Corner markers (West = Blue Corner on left, East = Red Corner on right)
      ctx.fillStyle = "#1D4ED8";
      ctx.fillRect(38, 176, 22, 160);
      ctx.fillStyle = "#DC2626";
      ctx.fillRect(452, 176, 22, 160);

      // Center championship circle & emblem
      ctx.beginPath();
      ctx.arc(256, 256, 118, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(256, 256, 98, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
      ctx.fill();
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FACC15";
      ctx.font = "900 34px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("MOBY", 256, 236);
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "900 32px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("RING", 256, 274);

      ctx.fillStyle = "rgba(248, 250, 252, 0.8)";
      ctx.font = "800 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("CHAMPIONSHIP ARENA", 256, 396);
    },
    { anisotropy },
  );
}

/**
 * Builds the spacious 3.8m x 3.8m Championship Boxing Ring inside the East Boxing Pavilion:
 * - Elevated canvas deck (deckY = 0.42m) with custom blue MOBY RING canvas & layered crimson apron
 * - 4 steel corner posts with Blue Corner (West) & Red Corner (East) padded turnbuckles
 * - 3-tier taut Red / White / Blue ropes, West entry steps & overhead arena lighting truss rig
 * - Interactive hit proxy ("gym-boxing-ring") for 1v1 PvP & Bot Boxing matches
 */
export function buildGymBoxingRing(ctx: GymBuildContext): void {
  const { three, anisotropy, mats, root, balancedGroup, interactables, makeProxy } = ctx;
  const { steelDarkMat, whiteMat, redPlateMat, bluePlateMat, orangeMat, ledWhiteMat } = mats;
  const cx = GYM_BOXING_RING_CENTER.x;
  const cz = GYM_BOXING_RING_CENTER.z;
  const deckH = GYM_BOXING_RING_CENTER.deckY;
  const ringSize = 3.8;
  const half = ringSize * 0.5;

  const apronDarkMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const apronCrimsonMat = new three.MeshLambertMaterial({ color: "#991B1B" });
  const canvasTex = createRingCanvasTexture(three, anisotropy);
  const canvasMat = new three.MeshLambertMaterial({ map: canvasTex });
  const ropeRedMat = new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.42 });
  const ropeWhiteMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.48 });
  const ropeBlueMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.42 });

  // Elevated Ring Apron Skirt + Crimson Accent Band + Canvas Deck
  const base = new three.Mesh(new three.BoxGeometry(ringSize, deckH - 0.04, ringSize), apronDarkMat);
  base.position.set(cx, (deckH - 0.04) * 0.5, cz);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const apronBand = new three.Mesh(new three.BoxGeometry(ringSize + 0.03, 0.14, ringSize + 0.03), apronCrimsonMat);
  apronBand.position.set(cx, deckH * 0.52, cz);
  root.add(apronBand);

  const matTop = new three.Mesh(
    new three.BoxGeometry(ringSize - 0.08, 0.04, ringSize - 0.08),
    [apronDarkMat, apronDarkMat, canvasMat, apronDarkMat, apronDarkMat, apronDarkMat],
  );
  matTop.position.set(cx, deckH - 0.02, cz);
  matTop.receiveShadow = true;
  root.add(matTop);

  // 4 Corner Posts + Blue (West) & Red (East) Padded Turnbuckles
  const postInset = half - 0.14;
  const postGeo = new three.CylinderGeometry(0.068, 0.075, 1.48, 10);
  const padGeo = new three.CylinderGeometry(0.105, 0.105, 1.02, 10);
  const strapGeo = new three.BoxGeometry(0.14, 0.05, 0.05);
  const corners: ReadonlyArray<[number, number, THREE.Material]> = [
    [-postInset, -postInset, bluePlateMat],
    [-postInset, postInset, bluePlateMat],
    [postInset, -postInset, redPlateMat],
    [postInset, postInset, redPlateMat],
  ];
  for (const [ox, oz, padMat] of corners) {
    const post = new three.Mesh(postGeo, steelDarkMat);
    post.position.set(cx + ox, deckH + 0.72, cz + oz);
    post.castShadow = true;
    root.add(post);

    const pad = new three.Mesh(padGeo, padMat);
    pad.position.set(cx + ox * 0.93, deckH + 0.68, cz + oz * 0.93);
    root.add(pad);

    const cap = new three.Mesh(new three.SphereGeometry(0.085, 8, 6), whiteMat);
    cap.position.set(cx + ox, deckH + 1.46, cz + oz);
    balancedGroup.add(cap);
  }

  // 3-Tier Taut Red / White / Blue Ring Ropes around all 4 sides
  const span = postInset * 2;
  const ropeMats = [ropeBlueMat, ropeWhiteMat, ropeRedMat] as const;
  const ropeY = [deckH + 0.42, deckH + 0.76, deckH + 1.1] as const;
  const ropeGeoX = new three.CylinderGeometry(0.022, 0.022, span, 7);
  ropeGeoX.rotateZ(Math.PI * 0.5);
  const ropeGeoZ = new three.CylinderGeometry(0.022, 0.022, span, 7);
  ropeGeoZ.rotateX(Math.PI * 0.5);

  ropeY.forEach((ry, idx) => {
    const rMat = ropeMats[idx]!;
    for (const sz of [-postInset, postInset]) {
      const r = new three.Mesh(ropeGeoX, rMat);
      r.position.set(cx, ry, cz + sz);
      root.add(r);
    }
    for (const sx of [-postInset, postInset]) {
      const r = new three.Mesh(ropeGeoZ, rMat);
      r.position.set(cx + sx, ry, cz);
      root.add(r);
    }
    for (const [ox, oz] of corners) {
      const strap = new three.Mesh(strapGeo, whiteMat);
      strap.position.set(cx + ox * 0.96, ry, cz + oz * 0.96);
      strap.rotation.y = Math.atan2(oz, ox);
      balancedGroup.add(strap);
    }
  });

  // 2-Step West Entry Staircase leading into the ring from interactX = 9.95
  const stepLow = new three.Mesh(softBox(three, 0.34, 0.16, 0.94, 0.02), steelDarkMat);
  stepLow.position.set(cx - half - 0.34, 0.08, cz);
  const stepHigh = new three.Mesh(softBox(three, 0.3, 0.3, 0.94, 0.02), steelDarkMat);
  stepHigh.position.set(cx - half - 0.14, 0.15, cz);
  const stepTrim = new three.Mesh(new three.BoxGeometry(0.04, 0.04, 0.92), orangeMat);
  stepTrim.position.set(cx - half - 0.49, 0.15, cz);
  root.add(stepLow, stepHigh, stepTrim);

  // Fight-Night North Pavilion Wall Backdrop Banner + Corner Ring Stools & Water Bottles
  const backdropTex = makeCanvasTexture(three, 512, 176, (c) => {
    const g = c.createLinearGradient(0, 0, 512, 176);
    g.addColorStop(0, "#0F172A");
    g.addColorStop(0.5, "#1E293B");
    g.addColorStop(1, "#0F172A");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 176);
    c.fillStyle = "#1D4ED8";
    c.fillRect(0, 0, 18, 176);
    c.fillStyle = "#DC2626";
    c.fillRect(494, 0, 18, 176);
    c.strokeStyle = "#FACC15";
    c.lineWidth = 6;
    c.strokeRect(22, 10, 468, 156);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#FACC15";
    c.font = "900 40px ui-sans-serif, system-ui, sans-serif";
    c.fillText("MOBY FIGHT NIGHT", 256, 68);
    c.fillStyle = "#E2E8F0";
    c.font = "800 20px ui-monospace, SFMono-Regular, monospace";
    c.fillText("BLUE CORNER   VS   RED CORNER", 256, 122);
  }, { anisotropy });
  const backdropBanner = makeFrontPanel(three, 4.8, 1.56, 0.12, backdropTex, steelDarkMat, 0.36);
  backdropBanner.position.set(cx, 2.38, -ctx.halfD + 0.14);
  root.add(backdropBanner);

  // Corner Ring Stools & Hydration Bottles tucked cleanly behind NW/NE ring corners
  const stoolSeatGeo = new three.CylinderGeometry(0.2, 0.2, 0.06, 12);
  const stoolLegGeo = new three.CylinderGeometry(0.022, 0.022, 0.42, 6);
  const bottleGeo = new three.CylinderGeometry(0.042, 0.042, 0.18, 8);
  for (const [sx, sz, mat] of [
    [cx - half - 0.55, cz - 1.55, bluePlateMat],
    [cx + half + 0.55, cz - 1.55, redPlateMat],
  ] as const) {
    const seat = new three.Mesh(stoolSeatGeo, mat);
    seat.position.set(sx, 0.44, sz);
    const leg = new three.Mesh(stoolLegGeo, steelDarkMat);
    leg.position.set(sx, 0.22, sz);
    const bottle = new three.Mesh(bottleGeo, whiteMat);
    bottle.position.set(sx, 0.56, sz);
    balancedGroup.add(seat, leg, bottle);
  }

  // Dramatic Golden Ring Spotlight Pool on Canvas (Balanced/High)
  const ringGlowTex = createSoftRadialTexture(three, "rgba(255, 240, 200, 0.34)", "rgba(255, 240, 200, 0)");
  const ringSpotPool = new three.Mesh(
    new three.PlaneGeometry(3.2, 3.2),
    new three.MeshBasicMaterial({
      map: ringGlowTex, transparent: true, opacity: 0.72, depthWrite: false, blending: three.AdditiveBlending,
    }),
  );
  ringSpotPool.rotation.x = -Math.PI * 0.5;
  ringSpotPool.position.set(cx, deckH + 0.008, cz);
  balancedGroup.add(ringSpotPool);

  // Overhead Rectangular Arena Lighting Truss Rig + Warm Downlight (raised cleanly above side-view camera)
  const rigY = 3.58;
  const rigSpan = 3.6;
  const rigHalf = rigSpan * 0.5;
  const rigBeamX = new three.BoxGeometry(rigSpan + 0.16, 0.14, 0.14);
  const rigBeamZ = new three.BoxGeometry(0.14, 0.14, rigSpan + 0.16);
  const rigLedX = new three.BoxGeometry(rigSpan - 0.24, 0.04, 0.08);
  const rigLedZ = new three.BoxGeometry(0.08, 0.04, rigSpan - 0.24);
  for (const s of [-1, 1] as const) {
    const bx = new three.Mesh(rigBeamX, steelDarkMat);
    bx.position.set(cx, rigY, cz + s * rigHalf);
    const bz = new three.Mesh(rigBeamZ, steelDarkMat);
    bz.position.set(cx + s * rigHalf, rigY, cz);
    const lx = new three.Mesh(rigLedX, ledWhiteMat);
    lx.position.set(cx, rigY - 0.08, cz + s * rigHalf);
    const lz = new three.Mesh(rigLedZ, ledWhiteMat);
    lz.position.set(cx + s * rigHalf, rigY - 0.08, cz);
    balancedGroup.add(bx, bz, lx, lz);
  }
  const cableGeo = new three.CylinderGeometry(0.015, 0.015, 0.62, 5);
  for (const [ox, oz] of [
    [-rigHalf, -rigHalf],
    [rigHalf, -rigHalf],
    [-rigHalf, rigHalf],
    [rigHalf, rigHalf],
  ] as const) {
    const cable = new three.Mesh(cableGeo, steelDarkMat);
    cable.position.set(cx + ox, rigY + 0.31, cz + oz);
    balancedGroup.add(cable);
  }
  const ringDownlight = new three.PointLight("#FFF8E7", 2.8, 12, 1.15);
  ringDownlight.position.set(cx, rigY - 0.24, cz);
  root.add(ringDownlight);

  const ringProxy = makeProxy(
    "experience",
    "gym-boxing-ring",
    ringSize + 0.35,
    2.0,
    ringSize + 0.35,
    cx,
    1.0,
    cz,
  );
  root.add(ringProxy);
  interactables.push(ringProxy);
}
