import type * as THREE from "three";
import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  createCorrugatedAwningTexture,
  createCourtAcrylicTexture,
  createSlatePaverDeckTexture,
} from "@/lib/world/textures/stylized-court-textures";
import { makeCanvasTexture } from "@/lib/world/three-textures";

function makeTargetWallTex(
  three: typeof THREE,
  anisotropy: number,
  bgHex: string,
  lineHex: string,
  ringHex: string,
  label: string,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 512, 256, (ctx) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let x = 0; x < 512; x += 32) ctx.fillRect(x, 0, 2, 256);
    // Net-height horizontal tape
    ctx.fillStyle = lineHex;
    ctx.fillRect(0, 152, 512, 10);
    // 3 Target bullseyes
    for (const cx of [120, 256, 392]) {
      ctx.strokeStyle = ringHex;
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, 96, 36, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = ringHex;
      ctx.beginPath(); ctx.arc(cx, 96, 12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "800 22px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 256, 214, 470);
  }, { anisotropy });
}

function addWelcomeArch(
  three: typeof THREE,
  group: THREE.Group,
  mats: DistrictMaterials,
  x: number,
  z: number,
  rotY: number,
  title: string,
  sub: string,
  bgHex: string,
  accentHex: string,
  anisotropy: number,
): void {
  const arch = new three.Group();
  arch.position.set(x, 0, z);
  arch.rotation.y = rotY;
  for (const sx of [-2.2, 2.2]) {
    const col = new three.Mesh(softBox(three, 0.28, 3.65, 0.28, 0.03), mats.darkIronMat);
    col.position.set(sx, 1.825, 0); col.castShadow = true;
    const base = new three.Mesh(softBox(three, 0.44, 0.34, 0.44, 0.03), mats.concreteMat);
    base.position.set(sx, 0.17, 0);
    arch.add(col, base);
  }
  const header = new three.Mesh(softBox(three, 4.9, 0.94, 0.26, 0.03), mats.darkIronMat);
  header.position.set(0, 3.65, 0); header.castShadow = true;
  const tex = createMiniSignTexture(three, title, sub, bgHex, accentHex, anisotropy);
  const faceMat = new three.MeshStandardMaterial({
    map: tex, emissive: "#FFFFFF", emissiveMap: tex, emissiveIntensity: 0.32, roughness: 0.34,
  });
  const front = new three.Mesh(new three.PlaneGeometry(4.65, 0.78), faceMat);
  front.position.set(0, 3.65, 0.136);
  const back = new three.Mesh(new three.PlaneGeometry(4.65, 0.78), faceMat);
  back.position.set(0, 3.65, -0.136); back.rotation.y = Math.PI;
  arch.add(header, front, back);
  group.add(arch);
}

function addDeckCurbBorder(
  three: typeof THREE,
  group: THREE.Group,
  mats: DistrictMaterials,
  cx: number,
  cz: number,
  w: number,
  d: number,
): void {
  const curbW = 0.24;
  const curbH = 0.075;
  const north = new three.Mesh(new three.BoxGeometry(w + curbW, curbH, curbW), mats.concreteMat);
  north.position.set(cx, curbH * 0.5, cz - d * 0.5);
  const south = north.clone();
  south.position.set(cx, curbH * 0.5, cz + d * 0.5);
  const west = new three.Mesh(new three.BoxGeometry(curbW, curbH, d), mats.concreteMat);
  west.position.set(cx - w * 0.5, curbH * 0.5, cz);
  const east = west.clone();
  east.position.set(cx + w * 0.5, curbH * 0.5, cz);
  for (const curb of [north, south, west, east]) {
    curb.receiveShadow = true;
    group.add(curb);
  }
}

/** Fills the entire NW Meadow slot (21.6m x 38.6m) into a Racket Rivals Badminton Sports Complex. */
export function addBadmintonComplexExpansion(
  three: typeof THREE,
  group: THREE.Group,
  mats: DistrictMaterials,
  wallGlowMat: THREE.MeshStandardMaterial,
  anisotropy: number,
): void {
  // Full-slot stylized slate paver complex deck (fills NW Meadow cleanly inside surrounding roads)
  const deck = new three.Mesh(
    new three.PlaneGeometry(21.6, 38.6),
    new three.MeshStandardMaterial({
      map: createSlatePaverDeckTexture(three, "#3B4A5E", anisotropy),
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -0.5,
      polygonOffsetUnits: -0.5,
    }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.018, -6.2);
  deck.receiveShadow = true;
  deck.userData.isFloor = true;
  group.add(deck);
  addDeckCurbBorder(three, group, mats, 0, -6.2, 21.6, 38.6);

  // Racket Rivals Translucent Glass Side Rebound Walls (x = +-5.05m, live-pulsing energy rails!)
  const glassMat = new three.MeshLambertMaterial({
    color: "#38BDF8", transparent: true, opacity: 0.16, side: three.DoubleSide, depthWrite: false,
  });
  for (const sx of [-5.05, 5.05]) {
    const panel = new three.Mesh(new three.PlaneGeometry(17.2, 2.35), glassMat);
    panel.position.set(sx, 1.32, 0);
    panel.rotation.y = Math.PI / 2;
    const topRail = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 17.3), wallGlowMat);
    topRail.position.set(sx, 2.52, 0);
    const botRail = new three.Mesh(new three.BoxGeometry(0.1, 0.14, 17.3), wallGlowMat);
    botRail.position.set(sx, 0.08, 0);
    group.add(panel, topRail, botRail);
    for (const pz of [-8.6, -4.3, 0, 4.3, 8.6]) {
      const post = new three.Mesh(new three.BoxGeometry(0.09, 2.58, 0.09), mats.darkIronMat);
      post.position.set(sx, 1.29, pz);
      group.add(post);
    }
  }

  // North Plaza: Covered 3-Tier Spectator Bleacher Stand facing south toward Pro Court (z = -15.4)
  const stand = new three.Group();
  stand.position.set(0, 0, -15.4);
  const tierHex = ["#0F172A", "#059669", "#F8FAFC"];
  for (let t = 0; t < 3; t += 1) {
    const bench = new three.Mesh(softBox(three, 9.2, 0.34, 0.64, 0.02), new three.MeshLambertMaterial({ color: tierHex[t]! }));
    bench.position.set(0, 0.2 + t * 0.38, -t * 0.62); bench.castShadow = true;
    stand.add(bench);
  }
  for (const px of [-4.25, 0, 4.25]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.055, 0.065, 2.95, 7), mats.darkIronMat);
    post.position.set(px, 1.48, -1.35);
    stand.add(post);
  }
  const awning = new three.Mesh(
    softBox(three, 9.6, 0.1, 2.35, 0.02),
    new three.MeshStandardMaterial({
      map: createCorrugatedAwningTexture(three, "#065F46", anisotropy),
      roughness: 0.56,
      metalness: 0.14,
    }),
  );
  awning.position.set(0, 2.94, -0.68); awning.rotation.x = 0.14; awning.castShadow = true;
  stand.add(awning);
  group.add(stand);

  // North Warm-Up Rally Strip + Practice Target Rebound Wall (z = -22.2 .. -24.4)
  const warmPad = new three.Mesh(
    new three.PlaneGeometry(10.8, 4.4),
    new three.MeshStandardMaterial({
      map: createCourtAcrylicTexture(three, "#047857", anisotropy),
      roughness: 0.86,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  warmPad.rotation.x = -Math.PI / 2; warmPad.position.set(0, 0.028, -22.1); warmPad.receiveShadow = true;
  const wallBox = new three.Mesh(softBox(three, 9.2, 2.6, 0.22, 0.03), mats.darkIronMat);
  wallBox.position.set(0, 1.3, -24.4); wallBox.castShadow = true;
  const wallTex = makeTargetWallTex(three, anisotropy, "#064E3B", "#F8FAFC", "#34D399", "RACKET RIVALS · SMASH WARM-UP WALL");
  const wallFace = new three.Mesh(new three.PlaneGeometry(8.9, 2.35), new three.MeshLambertMaterial({ map: wallTex }));
  wallFace.position.set(0, 1.32, -24.28);
  group.add(warmPad, wallBox, wallFace);

  // East Complex Entrance Welcome Arch facing NW Link Road
  addWelcomeArch(three, group, mats, 9.8, -12.8, Math.PI / 2, "OJT BADMINTON COMPLEX", "RACKET RIVALS ARENA · WALL BOUNCE", "#064E3B", "#34D399", anisotropy);
}

/** Fills the entire SE Meadow slot (31.2m x 20.6m) into a Coastal Pickleball Rivals Resort Club. */
export function addPickleballComplexExpansion(
  three: typeof THREE,
  group: THREE.Group,
  mats: DistrictMaterials,
  anisotropy: number,
): void {
  // Full-slot warm coastal sandstone/slate patio deck bridging East Perim Road to East Express
  const deck = new three.Mesh(
    new three.PlaneGeometry(31.2, 20.6),
    new three.MeshStandardMaterial({
      map: createSlatePaverDeckTexture(three, "#526075", anisotropy),
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -0.5,
      polygonOffsetUnits: -0.5,
    }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(1.5, 0.018, 0);
  deck.receiveShadow = true;
  deck.userData.isFloor = true;
  group.add(deck);
  addDeckCurbBorder(three, group, mats, 1.5, 0, 31.2, 20.6);

  // West Entry Resort Welcome Arch facing East Perim Road
  addWelcomeArch(three, group, mats, -12.6, 0, -Math.PI / 2, "PICKLEBALL RIVALS CLUB", "RESORT COURTS · DINK & VOLLEY", "#1E3A8A", "#FB7185", anisotropy);

  // East Patio: Dink Practice Strip + Target Rebound Wall (x = 12.2 .. 15.2)
  const dinkPad = new three.Mesh(
    new three.PlaneGeometry(5.2, 9.2),
    new three.MeshStandardMaterial({
      map: createCourtAcrylicTexture(three, "#0D9488", anisotropy),
      roughness: 0.86,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  dinkPad.rotation.x = -Math.PI / 2; dinkPad.position.set(12.2, 0.028, -1.6); dinkPad.receiveShadow = true;
  const dinkKitchen = new three.Mesh(
    new three.PlaneGeometry(2.0, 9.2),
    new three.MeshStandardMaterial({
      map: createCourtAcrylicTexture(three, "#FB7185", anisotropy),
      roughness: 0.86,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  dinkKitchen.rotation.x = -Math.PI / 2; dinkKitchen.position.set(13.8, 0.032, -1.6);
  const wallBox = new three.Mesh(softBox(three, 0.24, 2.5, 8.6, 0.03), mats.darkIronMat);
  wallBox.position.set(15.2, 1.25, -1.6); wallBox.castShadow = true;
  const wallTex = makeTargetWallTex(three, anisotropy, "#1E3A8A", "#F8FAFC", "#D9F99D", "DINK & DROP PRACTICE WALL");
  const wallFace = new three.Mesh(new three.PlaneGeometry(8.3, 2.25), new three.MeshLambertMaterial({ map: wallTex }));
  wallFace.position.set(15.07, 1.27, -1.6); wallFace.rotation.y = -Math.PI / 2;
  group.add(dinkPad, dinkKitchen, wallBox, wallFace);

  // SE Resort Patio Lounge Deck (twin sun loungers + teal resort umbrella)
  const tealMat = new three.MeshLambertMaterial({ color: "#0D9488" });
  const pinkMat = new three.MeshLambertMaterial({ color: "#F472B6" });
  for (const lz of [5.5, 7.6]) {
    const frame = new three.Mesh(softBox(three, 1.85, 0.22, 0.72, 0.03), mats.whiteMat);
    frame.position.set(12.6, 0.28, lz); frame.castShadow = true;
    const cushion = new three.Mesh(softBox(three, 1.68, 0.08, 0.62, 0.02), pinkMat);
    cushion.position.set(12.56, 0.42, lz);
    const backRest = new three.Mesh(softBox(three, 0.54, 0.08, 0.62, 0.02), pinkMat);
    backRest.position.set(13.38, 0.58, lz); backRest.rotation.z = -0.58;
    group.add(frame, cushion, backRest);
  }
  const uPole = new three.Mesh(new three.CylinderGeometry(0.036, 0.042, 2.55, 8), mats.whiteMat);
  uPole.position.set(13.2, 1.28, 6.55);
  const uTop = new three.Mesh(new three.ConeGeometry(1.55, 0.48, 8), tealMat);
  uTop.position.set(13.2, 2.48, 6.55); uTop.castShadow = true;
  group.add(uPole, uTop);
}

/** 1:1 colliders for the expanded NW Badminton & SE Pickleball complex structures. */
export function buildSportsComplexExpansionHitboxes(
  bx: number,
  by: number,
  px: number,
  py: number,
): WorldHitbox[] {
  return [
    // NW Badminton Complex: Glass side walls, north bleacher, warm-up wall & east arch pillars
    aabbFromCenter(bx - 202, by, 10, 688),
    aabbFromCenter(bx + 202, by, 10, 688),
    aabbFromCenter(bx, by - 616, 392, 112),
    aabbFromCenter(bx, by - 976, 368, 22),
    circleHitbox(bx + 392, by - 600, 12),
    circleHitbox(bx + 392, by - 424, 12),
    // SE Pickleball Resort: West arch pillars, east dink wall & SE sun loungers
    circleHitbox(px - 504, py - 92, 12),
    circleHitbox(px - 504, py + 92, 12),
    aabbFromCenter(px + 608, py - 64, 24, 344),
    aabbFromCenter(px + 504, py + 264, 108, 124),
  ];
}
