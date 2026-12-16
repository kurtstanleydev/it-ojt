import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export function createCourtNetTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 64, (ctx) => {
    ctx.clearRect(0, 0, 128, 64);
    ctx.strokeStyle = "rgba(241, 245, 249, 0.88)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= 128; x += 8) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 64); ctx.stroke(); }
    for (let y = 8; y <= 64; y += 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 128, 9);
  }, { anisotropy, repeatX: 12, repeatY: 1 });
}

export function createPickleballTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 64, 64, (ctx) => {
    ctx.fillStyle = "#D9F99D";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#3F6212";
    for (let y = 8; y < 64; y += 16) {
      for (let x = 8; x < 64; x += 16) {
        ctx.beginPath();
        ctx.arc(x + ((y / 16) % 2) * 6, y, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, { anisotropy });
}

export function addStadiumFloodlights(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials,
  floodLensMat: THREE.MeshStandardMaterial, coords: ReadonlyArray<readonly [number, number]>,
): void {
  const poleGeo = new three.CylinderGeometry(0.055, 0.095, 5.2, 8);
  const baseGeo = new three.CylinderGeometry(0.16, 0.2, 0.28, 8);
  const crossGeo = new three.BoxGeometry(0.68, 0.08, 0.08);
  const headGeo = softBox(three, 0.34, 0.14, 0.22, 0.02);
  const lensGeo = new three.PlaneGeometry(0.28, 0.14);
  for (const [fx, fz] of coords) {
    const base = new three.Mesh(baseGeo, mats.concreteMat); base.position.set(fx, 0.14, fz);
    const pole = new three.Mesh(poleGeo, mats.darkIronMat); pole.position.set(fx, 2.72, fz); pole.castShadow = true;
    const mastHead = new three.Group();
    mastHead.position.set(fx, 5.28, fz);
    mastHead.lookAt(0, 0.8, 0);
    const cross = new three.Mesh(crossGeo, mats.steelMat);
    mastHead.add(cross);
    for (const ox of [-0.22, 0.22]) {
      const head = new three.Mesh(headGeo, mats.steelMat); head.position.set(ox, 0.06, 0.06);
      const lens = new three.Mesh(lensGeo, floodLensMat); lens.position.set(ox, 0.03, 0.18);
      mastHead.add(head, lens);
    }
    group.add(base, pole, mastHead);
  }
}

export function addWindscreenBackdrop(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials,
  zPos: number, spanWidth: number, screenHex: string, accentHex: string,
): void {
  const screenMat = new three.MeshLambertMaterial({ color: screenHex, side: three.DoubleSide });
  const trimMat = new three.MeshLambertMaterial({ color: accentHex });
  const posts = 5;
  for (let i = 0; i < posts; i += 1) {
    const px = -spanWidth * 0.5 + (spanWidth / (posts - 1)) * i;
    const post = new three.Mesh(new three.CylinderGeometry(0.038, 0.044, 2.25, 7), mats.darkIronMat);
    post.position.set(px, 1.125, zPos);
    group.add(post);
  }
  const topRail = new three.Mesh(new three.BoxGeometry(spanWidth, 0.055, 0.055), mats.steelMat);
  topRail.position.set(0, 2.22, zPos);
  const panel = new three.Mesh(new three.PlaneGeometry(spanWidth - 0.12, 1.85), screenMat);
  panel.position.set(0, 1.16, zPos);
  const stripe = new three.Mesh(new three.BoxGeometry(spanWidth - 0.1, 0.1, 0.045), trimMat);
  stripe.position.set(0, 2.02, zPos);
  group.add(topRail, panel, stripe);
}

export function addUmpireChairAndScoreboard(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials,
  x: number, z: number, facingLeft: boolean, accentHex: string,
  title: string, sub: string, anisotropy: number,
): void {
  const chair = new three.Group();
  chair.position.set(x, 0, z);
  chair.rotation.y = facingLeft ? -Math.PI / 2 : Math.PI / 2;
  const frameMat = mats.steelMat;
  const seatMat = new three.MeshLambertMaterial({ color: accentHex });
  for (const sx of [-0.34, 0.34]) {
    const frontLeg = new three.Mesh(new three.CylinderGeometry(0.028, 0.032, 1.75, 7), frameMat);
    frontLeg.position.set(sx, 0.86, 0.28); frontLeg.rotation.x = 0.09;
    const backLeg = new three.Mesh(new three.CylinderGeometry(0.028, 0.032, 1.82, 7), frameMat);
    backLeg.position.set(sx, 0.9, -0.32); backLeg.rotation.x = -0.1;
    chair.add(frontLeg, backLeg);
  }
  for (const rungY of [0.42, 0.86, 1.28]) {
    const rung = new three.Mesh(new three.BoxGeometry(0.68, 0.04, 0.06), frameMat);
    rung.position.set(0, rungY, 0.24);
    chair.add(rung);
  }
  const seat = new three.Mesh(softBox(three, 0.68, 0.09, 0.54, 0.02), seatMat);
  seat.position.set(0, 1.66, -0.02); seat.castShadow = true;
  const backrest = new three.Mesh(softBox(three, 0.66, 0.56, 0.08, 0.02), seatMat);
  backrest.position.set(0, 1.98, -0.28);
  const desk = new three.Mesh(softBox(three, 0.72, 0.05, 0.24, 0.015), mats.whiteMat);
  desk.position.set(0, 2.02, 0.24);
  chair.add(seat, backrest, desk);

  // Adjacent Court Digital Scoreboard Mast
  const sbZ = z - 2.35;
  const sbPost = new three.Mesh(new three.CylinderGeometry(0.048, 0.058, 2.35, 8), mats.darkIronMat);
  sbPost.position.set(x, 1.175, sbZ);
  const sbBox = new three.Mesh(softBox(three, 0.16, 0.86, 1.92, 0.025), mats.darkIronMat);
  sbBox.position.set(x, 2.24, sbZ); sbBox.castShadow = true;
  const sbTex = createMiniSignTexture(three, title, sub, "#0F172A", accentHex, anisotropy);
  const sbMat = new three.MeshStandardMaterial({ map: sbTex, emissive: "#FFFFFF", emissiveMap: sbTex, emissiveIntensity: 0.32, roughness: 0.3 });
  const faceA = new three.Mesh(new three.PlaneGeometry(1.82, 0.76), sbMat);
  faceA.position.set(x + (facingLeft ? -0.085 : 0.085), 2.24, sbZ);
  faceA.rotation.y = facingLeft ? -Math.PI / 2 : Math.PI / 2;
  const faceB = new three.Mesh(new three.PlaneGeometry(1.82, 0.76), sbMat);
  faceB.position.set(x + (facingLeft ? 0.085 : -0.085), 2.24, sbZ);
  faceB.rotation.y = facingLeft ? Math.PI / 2 : -Math.PI / 2;
  group.add(chair, sbPost, sbBox, faceA, faceB);
}

export function addTeamDugoutShelter(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials,
  x: number, z: number, roofHex: string, benchMat: THREE.Material,
): void {
  const roofMat = new three.MeshLambertMaterial({ color: roofHex });
  for (const dz of [-1.85, 1.85]) {
    const pBack = new three.Mesh(new three.CylinderGeometry(0.042, 0.048, 2.35, 7), mats.darkIronMat);
    pBack.position.set(x - 0.55, 1.175, z + dz);
    const pFront = new three.Mesh(new three.CylinderGeometry(0.042, 0.048, 2.52, 7), mats.darkIronMat);
    pFront.position.set(x + 0.55, 1.26, z + dz);
    group.add(pBack, pFront);
  }
  const canopy = new three.Mesh(softBox(three, 1.55, 0.1, 4.15, 0.02), roofMat);
  canopy.position.set(x, 2.48, z); canopy.rotation.z = -0.14; canopy.castShadow = true;
  const bench = new three.Mesh(softBox(three, 0.56, 0.09, 3.35, 0.018), benchMat);
  bench.position.set(x - 0.08, 0.46, z); bench.castShadow = true;
  for (const lz of [-1.35, 0, 1.35]) {
    const leg = new three.Mesh(new three.BoxGeometry(0.48, 0.42, 0.08), mats.darkIronMat);
    leg.position.set(x - 0.08, 0.21, z + lz);
    group.add(leg);
  }
  // Water jug cooler + shuttlecock tube stand
  const coolerBody = new three.Mesh(new three.CylinderGeometry(0.22, 0.2, 0.52, 10), new three.MeshLambertMaterial({ color: "#0284C7" }));
  coolerBody.position.set(x, 0.72, z - 2.35);
  const coolerStand = new three.Mesh(new three.BoxGeometry(0.52, 0.46, 0.52), mats.steelMat);
  coolerStand.position.set(x, 0.23, z - 2.35);
  const coolerLid = new three.Mesh(new three.CylinderGeometry(0.23, 0.23, 0.08, 10), mats.whiteMat);
  coolerLid.position.set(x, 1.0, z - 2.35);
  group.add(canopy, bench, coolerStand, coolerBody, coolerLid);
}

export function addPickleballClubCabana(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials, x: number, z: number,
): void {
  const pinkMat = new three.MeshLambertMaterial({ color: "#F472B6" });
  const tealMat = new three.MeshLambertMaterial({ color: "#0F766E" });
  const seat = new three.Mesh(softBox(three, 0.58, 0.09, 3.1, 0.02), pinkMat);
  seat.position.set(x, 0.45, z); seat.castShadow = true;
  for (const lz of [-1.2, 0, 1.2]) {
    const leg = new three.Mesh(new three.BoxGeometry(0.5, 0.42, 0.08), tealMat);
    leg.position.set(x, 0.21, z + lz);
    group.add(leg);
  }
  // Striped resort sun umbrella
  const uPole = new three.Mesh(new three.CylinderGeometry(0.036, 0.042, 2.65, 8), mats.whiteMat);
  uPole.position.set(x + 0.32, 1.325, z);
  const uCanopy = new three.Mesh(new three.ConeGeometry(1.65, 0.52, 8), pinkMat);
  uCanopy.position.set(x + 0.32, 2.58, z); uCanopy.castShadow = true;
  const uTrim = new three.Mesh(new three.CylinderGeometry(1.65, 1.66, 0.09, 8, 1, true), mats.whiteMat);
  uTrim.position.set(x + 0.32, 2.31, z);
  group.add(seat, uPole, uCanopy, uTrim);

  // Sculpted Paddle Rack + Ball Hopper Basket filled with optic-lime pickleballs
  const rack = new three.Mesh(softBox(three, 0.36, 0.92, 1.05, 0.025), tealMat);
  rack.position.set(x, 0.46, z - 2.35);
  group.add(rack);
  (["#FB7185", "#2DD4BF", "#FACC15", "#60A5FA"] as const).forEach((hex, idx) => {
    const pMat = new three.MeshLambertMaterial({ color: hex });
    const grip = new three.Mesh(new three.CylinderGeometry(0.018, 0.02, 0.14, 6), mats.darkIronMat);
    grip.position.set(x - 0.14, 0.86, z - 2.71 + idx * 0.24);
    const head = new three.Mesh(softBox(three, 0.035, 0.28, 0.18, 0.03), pMat);
    head.position.set(x - 0.14, 1.08, z - 2.71 + idx * 0.24);
    group.add(grip, head);
  });
  const hopper = new three.Mesh(softBox(three, 0.42, 0.46, 0.42, 0.02), mats.steelMat);
  hopper.position.set(x, 0.62, z + 2.15);
  const hLeg = new three.Mesh(new three.CylinderGeometry(0.035, 0.05, 0.42, 7), mats.darkIronMat);
  hLeg.position.set(x, 0.21, z + 2.15);
  const limeMat = new three.MeshLambertMaterial({ color: "#D9F99D" });
  for (const [bx, bz] of [[-0.1, -0.1], [0.1, -0.08], [0, 0.1], [-0.08, 0.08], [0.09, 0.09]] as const) {
    const b = new three.Mesh(new three.SphereGeometry(0.068, 8, 6), limeMat);
    b.position.set(x + bx, 0.86, z + 2.15 + bz);
    group.add(b);
  }
  group.add(hopper, hLeg);
}

export interface RacquetEquipmentRig {
  rackRoot: THREE.Group;
  badm: THREE.Group;
  pick: THREE.Group;
}

export function buildRacquetEquipment(
  three: typeof THREE, mats: DistrictMaterials, accentHex: string,
): RacquetEquipmentRig {
  const rackRoot = new three.Group();
  const badm = new three.Group();
  const bGrip = new three.Mesh(new three.CylinderGeometry(0.018, 0.021, 0.17, 7), mats.darkIronMat);
  bGrip.position.y = 0.085;
  const bShaft = new three.Mesh(new three.CylinderGeometry(0.01, 0.012, 0.34, 6), mats.steelMat);
  bShaft.position.y = 0.32;
  const bRim = new three.Mesh(new three.TorusGeometry(0.155, 0.018, 7, 16), new three.MeshLambertMaterial({ color: accentHex }));
  bRim.scale.set(0.84, 1.18, 1);
  bRim.position.y = 0.64;
  const bString = new three.Mesh(
    new three.CircleGeometry(0.145, 14),
    new three.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.48, side: three.DoubleSide }),
  );
  bString.scale.set(0.84, 1.18, 1);
  bString.position.y = 0.64;
  badm.add(bGrip, bShaft, bRim, bString);

  const pick = new three.Group();
  const pGrip = new three.Mesh(new three.CylinderGeometry(0.021, 0.024, 0.18, 7), mats.darkIronMat);
  pGrip.position.y = 0.09;
  const pFace = new three.Mesh(softBox(three, 0.25, 0.35, 0.026, 0.04), new three.MeshLambertMaterial({ color: accentHex }));
  pFace.position.y = 0.34;
  const pBand = new three.Mesh(new three.BoxGeometry(0.256, 0.045, 0.03), mats.whiteMat);
  pBand.position.y = 0.34;
  pick.add(pGrip, pFace, pBand);

  rackRoot.add(badm, pick);
  return { rackRoot, badm, pick };
}

export interface ArticulatedRivalRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  leftArmPivot: THREE.Group;
  racketPivot: THREE.Group;
  eq: RacquetEquipmentRig;
}

/** Articulated chibi OJT Rival rig w/ running legs, leaning torso, balance arm & overhead smash arm. */
export function buildArticulatedRivalRig(three: typeof THREE, mats: DistrictMaterials): ArticulatedRivalRig {
  const group = new three.Group();
  const bodyRoot = new three.Group();
  group.add(bodyRoot);

  const jerseyMat = new three.MeshLambertMaterial({ color: "#E11D48" });
  const shortsMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const skinMat = new three.MeshLambertMaterial({ color: "#F2C6A0" });
  const hairMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const eyeMat = new three.MeshLambertMaterial({ color: "#111827" });

  const makeLeg = (sx: number): THREE.Group => {
    const p = new three.Group();
    p.position.set(sx, 0.32, 0);
    const leg = new three.Mesh(new three.CylinderGeometry(0.078, 0.068, 0.26, 8), shortsMat);
    leg.position.y = -0.13;
    const shoe = new three.Mesh(softBox(three, 0.14, 0.08, 0.2, 0.022), mats.whiteMat);
    shoe.position.set(0, -0.27, 0.035);
    p.add(leg, shoe);
    optimizeStaticSubtree(three, p, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    return p;
  };
  const legL = makeLeg(-0.12);
  const legR = makeLeg(0.12);
  group.add(legL, legR);

  const upperStatic = new three.Group();
  const torso = new three.Mesh(new three.CylinderGeometry(0.22, 0.27, 0.52, 12), jerseyMat);
  torso.position.y = 0.56;
  const collar = new three.Mesh(new three.TorusGeometry(0.19, 0.028, 6, 12), mats.whiteMat);
  collar.rotation.x = Math.PI / 2; collar.position.y = 0.81;
  const stripe = new three.Mesh(new three.BoxGeometry(0.46, 0.08, 0.34), mats.whiteMat);
  stripe.position.y = 0.62;
  const head = new three.Mesh(new three.SphereGeometry(0.33, 14, 12), skinMat);
  head.position.y = 1.16;
  const hair = new three.Mesh(new three.SphereGeometry(0.345, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 1.18, -0.02);
  const band = new three.Mesh(new three.TorusGeometry(0.332, 0.026, 6, 16), mats.whiteMat);
  band.rotation.x = Math.PI / 2; band.position.set(0, 1.27, 0.01);
  for (const ex of [-0.105, 0.105]) {
    const eye = new three.Mesh(new three.SphereGeometry(0.036, 7, 6), eyeMat);
    eye.position.set(ex, 1.17, 0.305);
    upperStatic.add(eye);
  }
  upperStatic.add(torso, collar, stripe, head, hair, band);
  optimizeStaticSubtree(three, upperStatic, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  bodyRoot.add(upperStatic);

  const leftArmPivot = new three.Group();
  leftArmPivot.position.set(-0.27, 0.75, 0.03);
  const lArm = new three.Mesh(new three.CapsuleGeometry(0.056, 0.22, 5, 7), jerseyMat);
  lArm.position.set(-0.04, -0.12, 0.04); lArm.rotation.z = -0.28;
  leftArmPivot.add(lArm);
  bodyRoot.add(leftArmPivot);

  const racketPivot = new three.Group();
  racketPivot.position.set(0.29, 0.76, 0.08);
  const rArm = new three.Mesh(new three.CapsuleGeometry(0.056, 0.22, 5, 7), jerseyMat);
  rArm.position.set(0.02, -0.1, 0.07); rArm.rotation.x = -0.58;
  const eq = buildRacquetEquipment(three, mats, "#F43F5E");
  eq.rackRoot.position.set(0.04, -0.03, 0.2);
  eq.rackRoot.rotation.x = 0.55;
  racketPivot.add(rArm, eq.rackRoot);
  bodyRoot.add(racketPivot);

  return { group, bodyRoot, legL, legR, leftArmPivot, racketPivot, eq };
}

export interface TaperedSlashOptions {
  radius?: number;
  maxWidth?: number;
  arcStart?: number;
  arcSpan?: number;
  innerFade?: number;
  peakBrightness?: number;
}

/** Builds a razor-tapered kinetic anime slash crescent with vertex-color tail falloff (1 draw!). */
export function buildTaperedSlashGeometry(
  three: typeof THREE,
  opts: TaperedSlashOptions = {},
): THREE.BufferGeometry {
  const segs = 22;
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const colors = new Float32Array((segs + 1) * 2 * 3);
  const indices: number[] = [];
  const rOuter = opts.radius ?? 1.06;
  const maxWidth = opts.maxWidth ?? 0.44;
  const arcStart = opts.arcStart ?? -1.42;
  const arcSpan = opts.arcSpan ?? 2.34;
  const innerFade = opts.innerFade ?? 0.24;
  const peakBrightness = opts.peakBrightness ?? 0.82;
  for (let i = 0; i <= segs; i += 1) {
    const u = i / segs;
    const ang = arcStart + u * arcSpan;
    const width = Math.pow(Math.sin(u * Math.PI * 0.94), 0.66) * maxWidth;
    const rInner = Math.max(0.08, rOuter - width);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const vi = i * 2;
    positions[vi * 3] = ca * rInner;
    positions[vi * 3 + 1] = sa * rInner;
    positions[vi * 3 + 2] = 0;
    positions[(vi + 1) * 3] = ca * rOuter;
    positions[(vi + 1) * 3 + 1] = sa * rOuter;
    positions[(vi + 1) * 3 + 2] = 0;
    const tipTaper = u > 0.88 ? Math.max(0.15, (1 - u) / 0.12) : 1;
    const tailFade = Math.pow(u, 1.35) * (0.55 + 0.45 * tipTaper) * peakBrightness;
    colors[vi * 3] = tailFade * innerFade;
    colors[vi * 3 + 1] = tailFade * innerFade;
    colors[vi * 3 + 2] = tailFade * innerFade;
    colors[(vi + 1) * 3] = tailFade;
    colors[(vi + 1) * 3 + 1] = tailFade;
    colors[(vi + 1) * 3 + 2] = tailFade;
    if (i < segs) indices.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2);
  }
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.BufferAttribute(positions, 3));
  geo.setAttribute("color", new three.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

/** Stylized chibi-humanoid silhouette profile for pooled dive/air-dash afterimages (1 draw!). */
export function buildDashGhostGeometry(three: typeof THREE): THREE.BufferGeometry {
  const pts = [
    new three.Vector2(0.01, 0.04),
    new three.Vector2(0.15, 0.1),
    new three.Vector2(0.18, 0.36),
    new three.Vector2(0.24, 0.68),
    new three.Vector2(0.22, 0.84),
    new three.Vector2(0.13, 0.92),
    new three.Vector2(0.27, 1.12),
    new three.Vector2(0.25, 1.32),
    new three.Vector2(0.14, 1.44),
    new three.Vector2(0.01, 1.48),
  ];
  return new three.LatheGeometry(pts, 10);
}

/** Crisp flat 3D court aim chevron pointing toward -Z (1 draw!). */
export function buildAimChevronGeometry(three: typeof THREE): THREE.BufferGeometry {
  const pos = new Float32Array([
    0, 0, -0.44,    -0.36, 0, 0.14,   -0.2, 0, 0.22,
    0, 0, -0.44,    -0.2, 0, 0.22,     0, 0, -0.14,
    0, 0, -0.44,     0, 0, -0.14,      0.2, 0, 0.22,
    0, 0, -0.44,     0.2, 0, 0.22,     0.36, 0, 0.14,
  ]);
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Crossed-plane jagged vertical lightning pillar spanning y=0..10m for Thunder Slam (1 draw!). */
export function buildLightningBoltGeometry(three: typeof THREE): THREE.BufferGeometry {
  const pts: ReadonlyArray<readonly [number, number, number, number]> = [
    [0, 10.0, 0, 0.26],
    [0.34, 8.4, -0.14, 0.24],
    [-0.28, 6.7, 0.18, 0.22],
    [0.38, 5.1, 0.12, 0.2],
    [-0.32, 3.4, -0.2, 0.18],
    [0.24, 1.75, 0.14, 0.15],
    [0, 0.04, 0, 0.11],
  ];
  const segs = pts.length - 1;
  const positions = new Float32Array(segs * 2 * 6 * 3);
  let ptr = 0;
  const pushTri = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    positions[ptr++] = ax; positions[ptr++] = ay; positions[ptr++] = az;
    positions[ptr++] = bx; positions[ptr++] = by; positions[ptr++] = bz;
    positions[ptr++] = cx; positions[ptr++] = cy; positions[ptr++] = cz;
  };
  for (let i = 0; i < segs; i += 1) {
    const [x0, y0, z0, w0] = pts[i]!;
    const [x1, y1, z1, w1] = pts[i + 1]!;
    // Plane A (spread along X)
    pushTri(x0 - w0, y0, z0, x0 + w0, y0, z0, x1 + w1, y1, z1);
    pushTri(x0 - w0, y0, z0, x1 + w1, y1, z1, x1 - w1, y1, z1);
    // Plane B (spread along Z)
    pushTri(x0, y0, z0 - w0, x0, y0, z0 + w0, x1, y1, z1 + w1);
    pushTri(x0, y0, z0 - w0, x1, y1, z1 + w1, x1, y1, z1 - w1);
  }
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
