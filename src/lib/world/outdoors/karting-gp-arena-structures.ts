/**
 * Parameterized GP Arena Structures (Pit Complex, Race Control Tower, 4 Garages, Infield Grandstand,
 * Winner's Podium, Pedestrian Skybridge, Corner Warning Chevrons & Floodlights).
 * Every horizontal offset scales dynamically from `track.trackHalfWidth` & `track.wallHalfWidth`
 * so widened 12.4m tracks (`wallHalfWidth = 10.6m`) never clip any pit wall, gantry, or bridge!
 */
import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  makeChevronBoardTex,
  makeGpJumpRampTex,
  makeGpPitGraffitiTex,
  makeNeonTowerTex,
} from "@/lib/world/outdoors/karting-gp-textures";
import { createGpGarageDoorTexture } from "@/lib/world/three-textures";
import { enableInstancedFrustumCulling } from "@/lib/world/three-utils";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";

export function addGpPitComplexAndLandmarks(
  three: typeof THREE,
  staticGroup: THREE.Group,
  track: KartTrackSpec,
  floodLensMat: THREE.MeshStandardMaterial,
  anisotropy: number,
): void {
  const sfX = track.startFinishPos.x;
  const wallHalfW = track.wallHalfWidth;
  const ironMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const accentMat = new three.MeshLambertMaterial({ color: track.accentHex });
  const whiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const concreteMat = new three.MeshLambertMaterial({ color: "#64748B" });
  const darkBayMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const slateMat = new three.MeshLambertMaterial({ color: track.biome === "heritage" ? "#A8825E" : "#334155" });
  const goldMat = new three.MeshLambertMaterial({ color: "#F59E0B" });

  // 1. East Pit Lane Apron + Pit Wall w/ Pinoy Graffiti + 4 Detailed Pit Garages + Race Control Tower
  const pitWallX = sfX + wallHalfW + 0.72;
  const apronX = pitWallX + 5.8;
  const garageX = pitWallX + 9.8;

  const apron = new three.Mesh(
    new three.PlaneGeometry(12.2, 62),
    new three.MeshLambertMaterial({ color: "#3B424F", polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(apronX, 0.02, 16);
  const pitWall = new three.Mesh(softBox(three, 0.6, 1.35, 56, 0.05), whiteMat);
  pitWall.position.set(pitWallX, 0.675, 16);
  pitWall.castShadow = true;
  const wallStripe = new three.Mesh(new three.BoxGeometry(0.64, 0.2, 56), accentMat);
  wallStripe.position.set(pitWallX, 1.2, 16);
  const pitGraf = new three.Mesh(
    new three.PlaneGeometry(26, 1.14),
    new three.MeshLambertMaterial({
      map: makeGpPitGraffitiTex(three, track.pitGraffiti, anisotropy),
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    }),
  );
  pitGraf.rotation.y = -Math.PI / 2;
  pitGraf.position.set(pitWallX - 0.34, 0.64, 14);
  staticGroup.add(apron, pitWall, wallStripe, pitGraf);

  // 4 Pit Garages with corrugated steel roll-up shutter doors, structural canopy piers & accent fascia
  const garageDoorMat = new three.MeshLambertMaterial({
    map: createGpGarageDoorTexture(three, track.accentHex, anisotropy),
  });
  for (let b = 0; b < 4; b += 1) {
    const gz = -2 + b * 11.4;
    const bay = new three.Mesh(softBox(three, 7.0, 4.5, 9.8, 0.08), slateMat);
    bay.position.set(garageX, 2.25, gz);
    bay.castShadow = true;
    const bayDoor = new three.Mesh(new three.PlaneGeometry(6.4, 3.2), garageDoorMat);
    bayDoor.rotation.y = -Math.PI / 2;
    bayDoor.position.set(garageX - 3.53, 1.62, gz);
    const roof = new three.Mesh(softBox(three, 8.6, 0.3, 10.4, 0.04), whiteMat);
    roof.position.set(garageX - 0.75, 4.6, gz);
    const fascia = new three.Mesh(new three.BoxGeometry(0.22, 0.56, 10.4), accentMat);
    fascia.position.set(garageX - 5.0, 4.48, gz);
    for (const pz of [-4.6, 4.6] as const) {
      const pier = new three.Mesh(new three.BoxGeometry(0.32, 4.45, 0.32), ironMat);
      pier.position.set(garageX - 4.75, 2.22, gz + pz);
      staticGroup.add(pier);
    }
    staticGroup.add(bay, bayDoor, roof, fascia);
  }

  // Race Control Observation Tower at North End of Pit Complex (mullioned glazing, balcony rail & radar mast)
  const towerZ = -17.5;
  const towerBase = new three.Mesh(softBox(three, 5.4, 6.2, 6.4, 0.08), slateMat);
  towerBase.position.set(garageX - 0.4, 3.1, towerZ);
  towerBase.castShadow = true;
  const towerDeck = new three.Mesh(softBox(three, 6.8, 2.2, 7.4, 0.08), whiteMat);
  towerDeck.position.set(garageX - 0.9, 7.2, towerZ);
  const towerGlass = new three.Mesh(new three.BoxGeometry(7.0, 1.15, 7.6), darkBayMat);
  towerGlass.position.set(garageX - 0.9, 7.25, towerZ);
  const towerCap = new three.Mesh(softBox(three, 7.2, 0.32, 7.8, 0.04), accentMat);
  towerCap.position.set(garageX - 0.9, 8.45, towerZ);
  const radarMast = new three.Mesh(new three.CylinderGeometry(0.08, 0.14, 2.4, 6), whiteMat);
  radarMast.position.set(garageX - 0.9, 9.75, towerZ);
  const radarCross = new three.Mesh(new three.BoxGeometry(0.14, 0.12, 1.8), accentMat);
  radarCross.position.set(garageX - 0.9, 10.6, towerZ);
  for (const mz of [-2.4, 0, 2.4] as const) {
    const mullion = new three.Mesh(new three.BoxGeometry(7.12, 1.24, 0.14), whiteMat);
    mullion.position.set(garageX - 0.9, 7.25, towerZ + mz);
    staticGroup.add(mullion);
  }
  staticGroup.add(towerBase, towerDeck, towerGlass, towerCap, radarMast, radarCross);

  // 2. Main Infield Grandstand (w/ steel safety railings & roof trusses) + Winner's Podium safely behind West wall
  const standFrontX = sfX - wallHalfW - 3.4;
  for (let t = 0; t < 4; t += 1) {
    const bench = new three.Mesh(softBox(three, 1.0, 0.5, 30, 0.04), t % 2 === 0 ? ironMat : accentMat);
    bench.position.set(standFrontX - t * 1.02, 0.28 + t * 0.52, 14);
    bench.castShadow = true;
    staticGroup.add(bench);
  }
  const frontRail = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 30.2), whiteMat);
  frontRail.position.set(standFrontX + 0.56, 0.98, 14);
  staticGroup.add(frontRail);
  const standRoof = new three.Mesh(softBox(three, 5.6, 0.2, 31, 0.04), whiteMat);
  standRoof.position.set(standFrontX - 1.7, 5.0, 14);
  standRoof.rotation.z = -0.1;
  standRoof.castShadow = true;
  const standFascia = new three.Mesh(new three.BoxGeometry(0.16, 0.34, 31.1), accentMat);
  standFascia.position.set(standFrontX + 1.08, 4.72, 14);
  staticGroup.add(standRoof, standFascia);
  for (const pz of [-0.5, 14, 28.5]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.14, 0.16, 5.0, 8), ironMat);
    post.position.set(standFrontX - 3.4, 2.5, pz);
    const truss = new three.Mesh(new three.BoxGeometry(5.2, 0.16, 0.16), ironMat);
    truss.position.set(standFrontX - 1.6, 4.82, pz);
    truss.rotation.z = -0.1;
    const railPost = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 1.0, 6), ironMat);
    railPost.position.set(standFrontX + 0.56, 0.5, pz);
    staticGroup.add(post, truss, railPost);
  }
  const podiumX = sfX - wallHalfW - 1.9;
  const p1 = new three.Mesh(softBox(three, 1.55, 1.08, 1.65, 0.04), goldMat); p1.position.set(podiumX, 0.54, -4.2);
  const p2 = new three.Mesh(softBox(three, 1.4, 0.78, 1.45, 0.04), whiteMat); p2.position.set(podiumX, 0.39, -5.85);
  const p3 = new three.Mesh(softBox(three, 1.4, 0.52, 1.45, 0.04), concreteMat); p3.position.set(podiumX, 0.26, -2.55);
  // Sculpted 3D Championship Trophy Cup atop P1 + Victory Podium Backdrop Arch (0 extra draws!)
  const trophyStem = new three.Mesh(new three.CylinderGeometry(0.14, 0.22, 0.38, 10), goldMat);
  trophyStem.position.set(podiumX, 1.27, -4.2);
  const trophyCup = new three.Mesh(new three.CylinderGeometry(0.32, 0.16, 0.42, 12), goldMat);
  trophyCup.position.set(podiumX, 1.66, -4.2);
  const podiumArchTop = new three.Mesh(softBox(three, 0.32, 0.42, 5.2, 0.04), accentMat);
  podiumArchTop.position.set(podiumX - 0.95, 3.65, -4.2);
  for (const az of [-6.65, -1.75] as const) {
    const archLeg = new three.Mesh(new three.CylinderGeometry(0.11, 0.13, 3.65, 8), ironMat);
    archLeg.position.set(podiumX - 0.95, 1.82, az);
    staticGroup.add(archLeg);
  }
  // Pit-wall safety catch-fence stanchions along East Pit Straight (0 extra draws!)
  for (let fz = -8; fz <= 40; fz += 8) {
    const post = new three.Mesh(new three.CylinderGeometry(0.05, 0.06, 2.2, 6), ironMat);
    post.position.set(pitWallX, 2.35, fz);
    staticGroup.add(post);
  }
  const fenceTopRail = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 48.5), whiteMat);
  fenceTopRail.position.set(pitWallX, 3.42, 16);
  staticGroup.add(p1, p2, p3, trophyStem, trophyCup, podiumArchTop, fenceTopRail);

  // 3. Parameterized Pedestrian Skybridge spanning `track.wallHalfWidth * 2 + 2.0` cleanly on ALL 8 circuits!
  const sbElev = track.skybridgeSpot.y ?? 0;
  const sbGroup = new three.Group();
  sbGroup.position.set(track.skybridgeSpot.x, sbElev, track.skybridgeSpot.z);
  sbGroup.rotation.y = track.skybridgeSpot.yaw;
  const towerHalfSpan = wallHalfW + 1.0;
  const bridgeSpan = wallHalfW * 2 + 3.6;
  const towerH = 6.2 + sbElev;
  for (const sx of [-towerHalfSpan, towerHalfSpan] as const) {
    const tower = new three.Mesh(softBox(three, 1.65, towerH, 1.65, 0.06), ironMat);
    tower.position.set(sx, 3.1 - sbElev * 0.5, 0);
    tower.castShadow = true;
    sbGroup.add(tower);
  }
  const span = new three.Mesh(softBox(three, bridgeSpan, 1.48, 2.0, 0.06), whiteMat);
  span.position.set(0, 5.85, 0);
  span.castShadow = true;
  const brTex = createMiniSignTexture(three, track.skybridgeTitle, track.skybridgeSub, "#0F172A", track.accentHex, anisotropy);
  const brMat = new three.MeshStandardMaterial({ map: brTex, emissive: "#FFFFFF", emissiveMap: brTex, emissiveIntensity: 0.34, roughness: 0.35 });
  const signW = Math.min(19.2, bridgeSpan - 4.0);
  const brFront = new three.Mesh(new three.PlaneGeometry(signW, 1.18), brMat);
  brFront.position.set(0, 5.85, 1.02);
  const brBack = new three.Mesh(new three.PlaneGeometry(signW, 1.18), brMat);
  brBack.position.set(0, 5.85, -1.02);
  brBack.rotation.y = Math.PI;
  sbGroup.add(span, brFront, brBack);
  staticGroup.add(sbGroup);

  // 4. Corner Warning Chevron Boards auto-placed outside the 4 sharpest turns (grounded w/ twin iron legs!)
  const chevTex = makeChevronBoardTex(three, anisotropy);
  const chevMat = new three.MeshLambertMaterial({ map: chevTex });
  for (const c of track.chevronSpots) {
    const g = new three.Group();
    g.position.set(c.x, c.y ?? 0, c.z); g.rotation.y = c.yaw;
    const board = new three.Mesh(new three.BoxGeometry(6.8, 1.45, 0.18), ironMat);
    board.position.set(0, 1.5, 0);
    const face = new three.Mesh(new three.PlaneGeometry(6.5, 1.24), chevMat);
    face.position.set(0, 1.5, 0.1);
    const legL = new three.Mesh(new three.BoxGeometry(0.16, 1.55, 0.16), ironMat); legL.position.set(-2.4, 0.77, 0);
    const legR = new three.Mesh(new three.BoxGeometry(0.16, 1.55, 0.16), ironMat); legR.position.set(2.4, 0.77, 0);
    g.add(board, face, legL, legR);
    staticGroup.add(g);
  }

  // 5. Stadium Floodlights cleanly outside the perimeter
  for (const fl of track.floodlightSpots) {
    const pole = new three.Mesh(new three.CylinderGeometry(0.16, 0.24, 11.4, 7), ironMat);
    pole.position.set(fl.x, 5.7, fl.z);
    const head = new three.Mesh(softBox(three, 1.75, 0.3, 0.65, 0.04), ironMat);
    head.position.set(fl.x, 11.45, fl.z);
    const lens = new three.Mesh(new three.PlaneGeometry(1.5, 0.48), floodLensMat);
    lens.position.set(fl.x, 11.29, fl.z);
    lens.rotation.x = Math.PI / 2;
    staticGroup.add(pole, head, lens);
  }
}

/** Adds the widened Start/Finish Gantry structure (span = trackHalfWidth * 2 + 2.4) to `staticGroup`. */
export function addGpStartGantryStructure(
  three: typeof THREE,
  staticGroup: THREE.Group,
  track: KartTrackSpec,
  anisotropy: number,
): { lightY: number; lightZ: number } {
  const sfX = track.startFinishPos.x;
  const sfZ = track.startFinishPos.z;
  const gantrySpan = track.trackHalfWidth * 2 + 2.4;
  const legHalf = gantrySpan * 0.5;
  const gantryIron = new three.MeshLambertMaterial({ color: "#1E293B" });
  const gantryAccent = new three.MeshLambertMaterial({ color: track.accentHex });

  for (const lx of [sfX - legHalf, sfX + legHalf]) {
    const plinth = new three.Mesh(softBox(three, 0.95, 0.52, 0.95, 0.04), gantryIron);
    plinth.position.set(lx, 0.26, sfZ);
    const leg = new three.Mesh(new three.CylinderGeometry(0.2, 0.24, 5.2, 8), gantryIron);
    leg.position.set(lx, 2.6, sfZ);
    leg.castShadow = true;
    staticGroup.add(plinth, leg);
  }
  const beam = new three.Mesh(new three.BoxGeometry(gantrySpan + 0.8, 0.36, 0.42), gantryAccent);
  beam.position.set(sfX, 5.1, sfZ);
  const upperBeam = new three.Mesh(new three.BoxGeometry(gantrySpan + 0.6, 0.14, 0.22), gantryIron);
  upperBeam.position.set(sfX, 5.56, sfZ);
  staticGroup.add(upperBeam);
  for (let gx = -legHalf + 1.4; gx <= legHalf - 1.4; gx += 2.4) {
    if (Math.abs(gx) < 5.0) continue;
    const strut = new three.Mesh(new three.BoxGeometry(0.1, 0.56, 0.14), gantryIron);
    strut.position.set(sfX + gx, 5.34, sfZ);
    strut.rotation.z = gx < 0 ? 0.45 : -0.45;
    staticGroup.add(strut);
  }
  const board = new three.Mesh(new three.BoxGeometry(9.6, 1.32, 0.28), gantryIron);
  board.position.set(sfX, 5.92, sfZ);
  const lightPod = new three.Mesh(new three.BoxGeometry(4.4, 0.46, 0.32), gantryIron);
  lightPod.position.set(sfX, 4.68, sfZ + 0.08);
  const gTex = createMiniSignTexture(three, track.gantryTitle, track.gantrySubtitle, "#0F172A", track.accentHex, anisotropy);
  const gFace = new three.MeshStandardMaterial({ map: gTex, emissive: "#FFFFFF", emissiveMap: gTex, emissiveIntensity: 0.38, roughness: 0.35 });
  const gFront = new three.Mesh(new three.PlaneGeometry(9.3, 1.14), gFace);
  gFront.position.set(sfX, 5.92, sfZ + 0.15);
  const gBack = new three.Mesh(new three.PlaneGeometry(9.3, 1.14), gFace);
  gBack.position.set(sfX, 5.92, sfZ - 0.15);
  gBack.rotation.y = Math.PI;
  // Twin racing signal flags flanking the Start/Finish Gantry board (0 extra draws!)
  for (const side of [-1, 1] as const) {
    const fx = sfX + side * 5.65;
    const fPole = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 1.85, 6), gantryIron);
    fPole.position.set(fx, 6.25, sfZ);
    const fBlade = new three.Mesh(softBox(three, 0.92, 0.56, 0.05, 0.01), gantryAccent);
    fBlade.position.set(fx + side * 0.48, 6.85, sfZ);
    staticGroup.add(fPole, fBlade);
  }
  staticGroup.add(beam, board, lightPod, gFront, gBack);
  return { lightY: 4.68, lightZ: sfZ + 0.26 };
}

/** Adds static 3D Jump Ramps into `staticGroup` before vertex-color batching (Oil Slicks are instanced in 1 draw). */
export function addGpStaticObstacles(
  three: typeof THREE,
  staticGroup: THREE.Group,
  track: KartTrackSpec,
  anisotropy: number,
): void {
  const rampShape = new three.Shape();
  rampShape.moveTo(-2.3, 0);
  rampShape.lineTo(2.3, 0);
  rampShape.lineTo(2.3, 0.88);
  rampShape.closePath();
  const rampWedgeGeo = new three.ExtrudeGeometry(rampShape, { depth: 3.6, bevelEnabled: false });
  rampWedgeGeo.translate(0, 0, -1.8);
  rampWedgeGeo.rotateY(-Math.PI / 2);

  const rampSideMat = new three.MeshLambertMaterial({ color: "#EA580C" });
  const rampDeckMat = new three.MeshStandardMaterial({
    map: makeGpJumpRampTex(three, anisotropy),
    roughness: 0.45,
    metalness: 0.12,
    emissive: "#F59E0B",
    emissiveIntensity: 0.2,
  });
  const railMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const deckGeo = new three.PlaneGeometry(3.55, 4.68);

  for (const ramp of track.jumpRamps) {
    const g = new three.Group();
    g.position.set(ramp.x, (ramp.y ?? 0) + 0.032, ramp.z);
    g.rotation.y = ramp.yaw;
    const base = new three.Mesh(rampWedgeGeo, rampSideMat);
    base.castShadow = true;
    g.add(base);
    const deck = new three.Mesh(deckGeo, rampDeckMat);
    deck.position.set(0, 0.46, 0);
    deck.rotation.x = -Math.PI / 2 - Math.atan2(0.88, 4.6);
    g.add(deck);
    for (const sx of [-1.82, 1.82] as const) {
      const rail = new three.Mesh(new three.BoxGeometry(0.14, 0.24, 4.65), railMat);
      rail.position.set(sx, 0.56, 0);
      rail.rotation.x = -Math.atan2(0.88, 4.6);
      g.add(rail);
    }
    staticGroup.add(g);
  }
}

/** Upgraded multi-tier instanced biome landmarks wrapping enlarged 1.5–1.85 km circuits (2–3 frustum-culled draws!). */
export function buildBiomePerimeterScenery(
  three: typeof THREE,
  parent: THREE.Group,
  track: KartTrackSpec,
  dummy: THREE.Object3D,
  anisotropy: number,
): THREE.Group {
  const group = new three.Group();
  let minX = Infinity; let maxX = -Infinity;
  let minZ = Infinity; let maxZ = -Infinity;
  for (const p of track.splinePoints) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
  }
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const radX = (maxX - minX) * 0.5 + 32;
  const radZ = (maxZ - minZ) * 0.5 + 32;
  const minTrackDistSq = (track.wallHalfWidth + 11.5) ** 2;

  const coords: Array<readonly [number, number, number]> = [];
  for (let i = 0; i < 84; i += 1) {
    const a = (i / 84) * Math.PI * 2;
    const ringMult = i % 3 === 0 ? 1.03 : i % 3 === 1 ? 1.15 : 0.42;
    const x = cx + Math.cos(a) * radX * ringMult;
    const z = cz + Math.sin(a) * radZ * ringMult;
    if (x > 66 && x < 154 && z > -36 && z < 60) continue;
    const nearTrap = track.gravelTraps.some((g) => Math.hypot(x - g.x, z - g.z) < Math.max(g.w, g.d) * 0.65 + 6);
    const nearTrack = track.splinePoints.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < minTrackDistSq);
    if (nearTrap || nearTrack) continue;
    coords.push([x, z, 0.94 + (i % 4) * 0.2]);
  }
  const n = Math.max(1, coords.length);

  if (track.biome === "coastal") {
    const trunkGeo = new three.LatheGeometry([
      new three.Vector2(0.36, 0), new three.Vector2(0.29, 2.2),
      new three.Vector2(0.24, 4.4), new three.Vector2(0.18, 6.4),
    ], 7);
    const crownGeo = new three.LatheGeometry([
      new three.Vector2(0.02, 1.9), new three.Vector2(1.4, 1.6), new three.Vector2(3.1, 0.9),
      new three.Vector2(1.9, 0.75), new three.Vector2(3.5, 0.15), new three.Vector2(0.45, 0.0),
    ], 7);
    const trunks = new three.InstancedMesh(trunkGeo, new three.MeshLambertMaterial({ color: "#8D5B34" }), n);
    const fronds = new three.InstancedMesh(crownGeo, new three.MeshLambertMaterial({ color: "#1F9D68" }), n);
    coords.forEach(([x, z, sc], i) => {
      dummy.position.set(x, 0, z); dummy.rotation.set(0.11, i * 1.3, 0.09); dummy.scale.setScalar(sc); dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x + 0.52 * sc, 5.9 * sc, z + 0.35 * sc); dummy.rotation.set(0, i * 0.85, 0); dummy.updateMatrix();
      fronds.setMatrixAt(i, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true; fronds.instanceMatrix.needsUpdate = true;
    enableInstancedFrustumCulling(trunks); enableInstancedFrustumCulling(fronds);
    const bayWater = new three.Mesh(
      new three.PlaneGeometry(340, 1080),
      new three.MeshStandardMaterial({
        color: track.id === "siargao-sky-bridge" ? "#06B6D4" : "#0284C7",
        roughness: 0.2,
        metalness: 0.28,
      }),
    );
    bayWater.rotation.x = -Math.PI / 2;
    // Shifted west (east edge x=-395) so coastal tracks (west to x=-366) never flood or z-fight!
    bayWater.position.set(-565, -0.05, 0);
    group.add(trunks, fronds, bayWater);
  } else if (track.biome === "neon") {
    const towers = new three.InstancedMesh(
      new three.BoxGeometry(10.5, 30, 10.5),
      new three.MeshLambertMaterial({ map: makeNeonTowerTex(three, anisotropy) }),
      n,
    );
    const spireGeo = new three.LatheGeometry([
      new three.Vector2(5.4, 0), new three.Vector2(5.4, 0.9),
      new three.Vector2(2.6, 1.2), new three.Vector2(2.6, 2.2),
      new three.Vector2(0.18, 2.4), new three.Vector2(0.08, 7.2),
    ], 4);
    spireGeo.rotateY(Math.PI / 4);
    const caps = new three.InstancedMesh(spireGeo, new three.MeshBasicMaterial({ color: "#FFFFFF" }), n);
    const cyan = new three.Color("#38BDF8"); const pink = new three.Color("#F472B6");
    coords.forEach(([x, z, sc], i) => {
      const h = (0.75 + (i % 5) * 0.42) * sc;
      dummy.position.set(x, 15 * h, z); dummy.rotation.set(0, (i % 2) * 0.35, 0); dummy.scale.set(sc, h, sc); dummy.updateMatrix();
      towers.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 30 * h, z); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      caps.setColorAt(i, i % 2 === 0 ? cyan : pink);
    });
    towers.instanceMatrix.needsUpdate = true; caps.instanceMatrix.needsUpdate = true;
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
    enableInstancedFrustumCulling(towers); enableInstancedFrustumCulling(caps);
    group.add(towers, caps);
  } else if (track.biome === "volcano") {
    const cragGeo = new three.LatheGeometry([
      new three.Vector2(5.2, 0), new three.Vector2(4.1, 4.2), new three.Vector2(3.4, 6.2),
      new three.Vector2(2.2, 10.8), new three.Vector2(0.9, 14.5), new three.Vector2(0.05, 16.5),
    ], 5);
    const spires = new three.InstancedMesh(cragGeo, new three.MeshLambertMaterial({ color: "#272025" }), n);
    const glow = new three.InstancedMesh(new three.RingGeometry(4.4, 6.2, 10), new three.MeshBasicMaterial({ color: "#F97316", side: three.DoubleSide }), n);
    coords.forEach(([x, z, sc], i) => {
      const h = (0.85 + (i % 4) * 0.34) * sc;
      dummy.position.set(x, 0, z); dummy.rotation.set(0, i * 1.1, 0); dummy.scale.set(sc, h, sc); dummy.updateMatrix();
      spires.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 0.06, z); dummy.rotation.set(-Math.PI / 2, 0, i); dummy.scale.setScalar(sc); dummy.updateMatrix();
      glow.setMatrixAt(i, dummy.matrix);
    });
    spires.instanceMatrix.needsUpdate = true; glow.instanceMatrix.needsUpdate = true;
    enableInstancedFrustumCulling(spires); enableInstancedFrustumCulling(glow);
    group.add(spires, glow);
  } else if (track.biome === "heritage") {
    const wallGeo = new three.LatheGeometry([
      new three.Vector2(4.4, 0), new three.Vector2(3.8, 6.2),
      new three.Vector2(4.3, 6.5), new three.Vector2(4.3, 7.6), new three.Vector2(3.6, 7.6),
    ], 4);
    wallGeo.rotateY(Math.PI / 4);
    const walls = new three.InstancedMesh(wallGeo, new three.MeshLambertMaterial({ color: "#D6C5A8" }), n);
    const roofs = new three.InstancedMesh(new three.ConeGeometry(4.6, 3.2, 4), new three.MeshLambertMaterial({ color: "#B94A32" }), n);
    const banners = new three.InstancedMesh(new three.BoxGeometry(0.95, 2.8, 0.14), new three.MeshLambertMaterial({ color: "#FFFFFF" }), n);
    const red = new three.Color("#E11D48"); const gold = new three.Color("#F59E0B");
    coords.forEach(([x, z, sc], i) => {
      const rot = (i % 2) * 0.25;
      dummy.position.set(x, 0, z); dummy.rotation.set(0, rot, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
      walls.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 9.1 * sc, z); dummy.rotation.set(0, rot + Math.PI / 4, 0); dummy.updateMatrix();
      roofs.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x + Math.sin(rot) * 3.2 * sc, 4.4 * sc, z + Math.cos(rot) * 3.2 * sc);
      dummy.rotation.set(0, rot, 0); dummy.updateMatrix();
      banners.setMatrixAt(i, dummy.matrix);
      banners.setColorAt(i, i % 2 === 0 ? red : gold);
    });
    walls.instanceMatrix.needsUpdate = true; roofs.instanceMatrix.needsUpdate = true; banners.instanceMatrix.needsUpdate = true;
    if (banners.instanceColor) banners.instanceColor.needsUpdate = true;
    enableInstancedFrustumCulling(walls); enableInstancedFrustumCulling(roofs); enableInstancedFrustumCulling(banners);
    group.add(walls, roofs, banners);
  } else {
    const isTouge = track.biome === "touge";
    const trunks = new three.InstancedMesh(
      new three.CylinderGeometry(0.24, 0.42, isTouge ? 5.2 : 3.8, 7),
      new three.MeshLambertMaterial({ color: isTouge ? "#5C3A21" : "#7C4A2D" }),
      n,
    );
    const crownGeo = isTouge
      ? new three.LatheGeometry([
          new three.Vector2(0.1, 0), new three.Vector2(3.1, 0.3), new three.Vector2(1.4, 3.0),
          new three.Vector2(2.6, 3.1), new three.Vector2(1.1, 5.7), new three.Vector2(2.0, 5.8),
          new three.Vector2(0.05, 9.4),
        ], 7)
      : new three.LatheGeometry([
          new three.Vector2(0.1, 0), new three.Vector2(2.6, 0.8), new three.Vector2(2.1, 2.4),
          new three.Vector2(2.4, 3.3), new three.Vector2(1.5, 5.4), new three.Vector2(0.05, 7.2),
        ], 8);
    const crowns = new three.InstancedMesh(
      crownGeo,
      new three.MeshLambertMaterial({ color: isTouge ? "#185636" : "#2D7A3E" }),
      n,
    );
    coords.forEach(([x, z, sc], i) => {
      dummy.position.set(x, (isTouge ? 2.6 : 1.9) * sc, z); dummy.rotation.set(0, i * 0.7, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, (isTouge ? 3.2 : 2.6) * sc, z); dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
    enableInstancedFrustumCulling(trunks); enableInstancedFrustumCulling(crowns);
    group.add(trunks, crowns);
  }

  parent.add(group);
  return group;
}
