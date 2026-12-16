import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export const RACQUET_OPT_OPTS = {
  mergeVertexColors: true,
  keepRootDynamic: true,
  freezeMatrices: false,
  disposeReplaced: true,
} as const;

function normalizePlanarUvs(geo: THREE.BufferGeometry): void {
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  if (!pos || !uv) return;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i), y = pos.getY(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(1e-4, maxX - minX);
  const spanY = Math.max(1e-4, maxY - minY);
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, (pos.getX(i) - minX) / spanX, (pos.getY(i) - minY) / spanY);
  }
  uv.needsUpdate = true;
}

function createBadmintonStringBedTexture(
  three: typeof THREE,
  accentHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(248, 250, 252, 0.14)";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(241, 245, 249, 0.88)";
    ctx.lineWidth = 1.4;
    for (let i = 4; i < 128; i += 8) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
    }
    // Pro stencil emblem across string center
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(42, 78); ctx.lineTo(64, 44); ctx.lineTo(86, 78);
    ctx.moveTo(50, 66); ctx.lineTo(78, 66);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }, { anisotropy });
}

function createPickleballCarbonTexture(
  three: typeof THREE,
  accentHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 128, (ctx) => {
    ctx.fillStyle = "#18181B";
    ctx.fillRect(0, 0, 128, 128);
    // Diagonal carbon-fiber twill weave
    for (let y = 0; y < 128; y += 6) {
      for (let x = 0; x < 128; x += 6) {
        ctx.fillStyle = ((x / 6 + y / 6) % 2 === 0) ? "#27272A" : "#1F2024";
        ctx.fillRect(x, y, 4, 4);
      }
    }
    // Bold high-contrast tournament stripe + chevron emblem
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 50, 128, 26);
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(0, 46, 128, 4);
    ctx.fillRect(0, 76, 128, 4);
    ctx.beginPath();
    ctx.moveTo(64, 24); ctx.lineTo(84, 42); ctx.lineTo(74, 42);
    ctx.lineTo(64, 33); ctx.lineTo(54, 42); ctx.lineTo(44, 42);
    ctx.closePath();
    ctx.fill();
  }, { anisotropy });
}

function createShuttleFeatherTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 128, (ctx) => {
    ctx.clearRect(0, 0, 256, 128);
    const vanes = 16;
    const step = 256 / vanes;
    // Overlapping sculpted goose-feather tips along top edge (v=1 -> y=0)
    for (let i = 0; i < vanes; i += 1) {
      const cx = i * step + step * 0.5;
      ctx.fillStyle = i % 2 === 0 ? "#FFFFFF" : "#F1F5F9";
      ctx.beginPath();
      ctx.moveTo(cx - step * 0.56, 128);
      ctx.lineTo(cx - step * 0.52, 22);
      ctx.quadraticCurveTo(cx, 2, cx + step * 0.52, 22);
      ctx.lineTo(cx + step * 0.56, 128);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, 12); ctx.lineTo(cx, 128);
      ctx.stroke();
    }
    // Stitched cotton thread bands
    ctx.strokeStyle = "#94A3B8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 74); ctx.lineTo(256, 74);
    ctx.moveTo(0, 102); ctx.lineTo(256, 102);
    ctx.stroke();
  }, { anisotropy });
}

/** Creates a translucent cyan-gold hexagonal shield dome texture for Badminton Bubble Guard (`B`). */
export function createBubbleGuardTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 128, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "rgba(34, 211, 238, 0.08)");
    grad.addColorStop(0.55, "rgba(56, 189, 248, 0.24)");
    grad.addColorStop(0.84, "rgba(250, 204, 21, 0.48)");
    grad.addColorStop(0.95, "rgba(245, 158, 11, 0.78)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.62)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "rgba(186, 230, 253, 0.46)";
    ctx.lineWidth = 1.4;
    for (let x = 0; x < 256; x += 24) {
      for (let y = 14; y < 110; y += 22) {
        const ox = ((y / 22) % 2) * 12;
        ctx.beginPath();
        for (let k = 0; k < 6; k += 1) {
          const a = (Math.PI / 3) * k + Math.PI / 6;
          const px = x + ox + Math.cos(a) * 10;
          const py = y + Math.sin(a) * 10;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(254, 240, 138, 0.85)";
    ctx.fillRect(0, 115, 256, 4);
  }, { anisotropy });
}

/**
 * Sculpted isometric teardrop tournament Badminton Racket (2 draw calls total:
 * 1 vertex-colored frame/throat/shaft/wrapped-grip mesh + 1 translucent woven string-bed mesh).
 */
export function createBadmintonRacketProp(
  three: typeof THREE,
  accentHex = "#38BDF8",
  anisotropy = 2,
): THREE.Group {
  const g = new three.Group();
  const darkMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const gripMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const ridgeMat = new three.MeshLambertMaterial({ color: "#334155" });
  const shaftMat = new three.MeshLambertMaterial({ color: "#475569" });
  const accentMat = new three.MeshLambertMaterial({ color: accentHex });

  // Butt cap + wrapped grip tape with diagonal ridge accents + finishing collar
  const butt = new three.Mesh(new three.CylinderGeometry(0.022, 0.025, 0.02, 8), darkMat);
  butt.position.y = 0.01;
  const buttBadge = new three.Mesh(new three.CylinderGeometry(0.017, 0.017, 0.004, 8), accentMat);
  buttBadge.position.y = 0.001;
  const grip = new three.Mesh(new three.CylinderGeometry(0.0185, 0.0215, 0.165, 8), gripMat);
  grip.position.y = 0.102;
  g.add(butt, buttBadge, grip);
  for (let i = 0; i < 6; i += 1) {
    const ridge = new three.Mesh(new three.TorusGeometry(0.0205 - i * 0.0004, 0.0032, 5, 10), ridgeMat);
    ridge.position.y = 0.036 + i * 0.025;
    ridge.rotation.set(Math.PI / 2 + 0.24, 0, i * 0.22);
    g.add(ridge);
  }
  const gripCollar = new three.Mesh(new three.CylinderGeometry(0.0195, 0.0195, 0.014, 8), accentMat);
  gripCollar.position.y = 0.184;

  // Tapered ferrule cone + graphite shaft + accent band
  const cone = new three.Mesh(new three.CylinderGeometry(0.0082, 0.0185, 0.048, 8), darkMat);
  cone.position.y = 0.214;
  const shaft = new three.Mesh(new three.CylinderGeometry(0.0072, 0.0082, 0.22, 7), shaftMat);
  shaft.position.y = 0.346;
  const shaftStripe = new three.Mesh(new three.CylinderGeometry(0.008, 0.0082, 0.032, 7), accentMat);
  shaftStripe.position.y = 0.34;

  // Sculpted T-joint throat + twin V-struts
  const tJoint = new three.Mesh(softBox(three, 0.03, 0.026, 0.018, 0.005), darkMat);
  tJoint.position.y = 0.462;
  const tAccent = new three.Mesh(softBox(three, 0.022, 0.012, 0.02, 0.003), accentMat);
  tAccent.position.y = 0.464;
  for (const sx of [-1, 1] as const) {
    const strut = new three.Mesh(new three.CylinderGeometry(0.0068, 0.0078, 0.082, 6), accentMat);
    strut.position.set(sx * 0.024, 0.495, 0);
    strut.rotation.z = -sx * 0.44;
    g.add(strut);
  }

  // Isometric teardrop graphite head frame (closed smooth TubeGeometry)
  const headPts: ReadonlyArray<readonly [number, number]> = [
    [0, 0.486], [0.056, 0.506], [0.108, 0.562], [0.132, 0.642],
    [0.126, 0.728], [0.084, 0.794], [0, 0.818], [-0.084, 0.794],
    [-0.126, 0.728], [-0.132, 0.642], [-0.108, 0.562], [-0.056, 0.506],
  ];
  const headCurve = new three.CatmullRomCurve3(
    headPts.map(([x, y]) => new three.Vector3(x, y, 0)),
    true,
    "catmullrom",
    0.45,
  );
  const frameMesh = new three.Mesh(new three.TubeGeometry(headCurve, 30, 0.0115, 7, true), gripMat);
  // Accent side-frame sleeves at 3 & 9 o'clock + top crown
  for (const sx of [-1, 1] as const) {
    const sleeve = new three.Mesh(new three.CapsuleGeometry(0.0124, 0.068, 4, 7), accentMat);
    sleeve.position.set(sx * 0.13, 0.665, 0);
    sleeve.rotation.z = sx * 0.06;
    g.add(sleeve);
  }
  const crownAccent = new three.Mesh(new three.CapsuleGeometry(0.0124, 0.072, 4, 7), accentMat);
  crownAccent.position.set(0, 0.814, 0);
  crownAccent.rotation.z = Math.PI / 2;
  g.add(gripCollar, cone, shaft, shaftStripe, tJoint, tAccent, frameMesh, crownAccent);

  // Optimize all opaque frame/shaft/grip meshes into 1 single vertex-colored draw!
  optimizeStaticSubtree(three, g, RACQUET_OPT_OPTS);

  // Fine woven translucent string-bed matching exact isometric head contour (1 draw)
  const innerPts = headCurve.getPoints(28);
  const bedShape = new three.Shape();
  innerPts.forEach((p, idx) => {
    const ix = p.x * 0.94;
    const iy = 0.654 + (p.y - 0.654) * 0.94;
    if (idx === 0) bedShape.moveTo(ix, iy); else bedShape.lineTo(ix, iy);
  });
  bedShape.closePath();
  const bedGeo = new three.ShapeGeometry(bedShape);
  normalizePlanarUvs(bedGeo);
  const bedMat = new three.MeshBasicMaterial({
    map: createBadmintonStringBedTexture(three, accentHex, anisotropy),
    transparent: true,
    opacity: 0.86,
    side: three.DoubleSide,
    depthWrite: false,
  });
  g.add(new three.Mesh(bedGeo, bedMat));
  return g;
}

/**
 * Sculpted carbon-weave Pickleball Paddle (2 draw calls total:
 * 1 vertex-colored beveled edge-guard/throat/wrapped-grip mesh + 1 carbon-weave textured face mesh).
 */
export function createPickleballPaddleProp(
  three: typeof THREE,
  accentHex = "#F472B6",
  anisotropy = 2,
): THREE.Group {
  const g = new three.Group();
  const darkMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const gripMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const ridgeMat = new three.MeshLambertMaterial({ color: "#334155" });
  const accentMat = new three.MeshLambertMaterial({ color: accentHex });

  // Butt cap + wrapped cushioned grip + collar
  const butt = new three.Mesh(new three.CylinderGeometry(0.024, 0.027, 0.02, 8), darkMat);
  butt.position.y = 0.01;
  const buttBadge = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.004, 8), accentMat);
  buttBadge.position.y = 0.001;
  const grip = new three.Mesh(new three.CylinderGeometry(0.021, 0.0235, 0.158, 8), gripMat);
  grip.position.y = 0.098;
  g.add(butt, buttBadge, grip);
  for (let i = 0; i < 5; i += 1) {
    const ridge = new three.Mesh(new three.TorusGeometry(0.0225 - i * 0.0004, 0.0034, 5, 10), ridgeMat);
    ridge.position.y = 0.038 + i * 0.028;
    ridge.rotation.set(Math.PI / 2 + 0.22, 0, i * 0.25);
    g.add(ridge);
  }
  const collar = new three.Mesh(new three.CylinderGeometry(0.0225, 0.0225, 0.014, 8), accentMat);
  collar.position.y = 0.178;

  // Sculpted throat taper flaring into paddle base
  const throat = new three.Mesh(softBox(three, 0.064, 0.052, 0.024, 0.008), darkMat);
  throat.position.y = 0.204;
  for (const sx of [-1, 1] as const) {
    const gusset = new three.Mesh(softBox(three, 0.056, 0.042, 0.022, 0.007), darkMat);
    gusset.position.set(sx * 0.044, 0.214, 0);
    gusset.rotation.z = sx * 0.36;
    g.add(gusset);
  }

  // Beveled perimeter edge-guard loop (rounded rectangle TubeGeometry)
  const edgePts: ReadonlyArray<readonly [number, number]> = [
    [0, 0.214], [0.088, 0.218], [0.122, 0.252], [0.126, 0.366],
    [0.122, 0.478], [0.086, 0.514], [0, 0.518], [-0.086, 0.514],
    [-0.122, 0.478], [-0.126, 0.366], [-0.122, 0.252], [-0.088, 0.218],
  ];
  const edgeCurve = new three.CatmullRomCurve3(
    edgePts.map(([x, y]) => new three.Vector3(x, y, 0)),
    true,
    "catmullrom",
    0.35,
  );
  const guardMesh = new three.Mesh(new three.TubeGeometry(edgeCurve, 32, 0.016, 7, true), darkMat);
  guardMesh.scale.set(1, 1, 0.88);
  const topTrim = new three.Mesh(new three.CapsuleGeometry(0.0165, 0.11, 4, 7), accentMat);
  topTrim.position.set(0, 0.518, 0);
  topTrim.rotation.z = Math.PI / 2;
  topTrim.scale.set(1, 1, 0.88);

  // Paired front & back carbon-weave textured faces (merged into 1 textured draw by optimizeStaticSubtree!)
  const faceShape = new three.Shape();
  edgeCurve.getPoints(28).forEach((p, idx) => {
    const fx = p.x * 0.94;
    const fy = 0.366 + (p.y - 0.366) * 0.94;
    if (idx === 0) faceShape.moveTo(fx, fy); else faceShape.lineTo(fx, fy);
  });
  faceShape.closePath();
  const faceGeo = new three.ShapeGeometry(faceShape);
  normalizePlanarUvs(faceGeo);
  const carbonMat = new three.MeshLambertMaterial({
    map: createPickleballCarbonTexture(three, accentHex, anisotropy),
  });
  const frontFace = new three.Mesh(faceGeo, carbonMat);
  frontFace.position.z = 0.0125;
  const backFace = new three.Mesh(faceGeo, carbonMat);
  backFace.position.z = -0.0125;
  backFace.rotation.y = Math.PI;

  g.add(collar, throat, guardMesh, topTrim, frontFace, backFace);
  optimizeStaticSubtree(three, g, RACQUET_OPT_OPTS);
  return g;
}

/**
 * Sculpted multi-ribbed tournament Shuttlecock (2 draw calls total:
 * 1 vertex-colored cork + red/gold double band + 12 radial feather quills + thread rings,
 * + 1 flared LatheGeometry feather skirt with scalloped goose-feather vanes).
 */
export function buildTournamentShuttlecock(three: typeof THREE, anisotropy = 2): THREE.Group {
  const g = new three.Group();
  const corkMat = new three.MeshLambertMaterial({ color: "#F3E0B5" });
  const redBandMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const goldBandMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const quillMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const threadMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });

  // Hemispherical cork base (nose toward -Y) + red/gold double cork band
  const corkGeo = turnedProfile(three, [
    [0.002, -0.072], [0.034, -0.066], [0.056, -0.048], [0.068, -0.02],
    [0.069, 0.008], [0.066, 0.024], [0.002, 0.024],
  ], 12);
  g.add(new three.Mesh(corkGeo, corkMat));

  const redBand = new three.Mesh(new three.CylinderGeometry(0.068, 0.069, 0.02, 12), redBandMat);
  redBand.position.y = 0.018;
  const goldBand = new three.Mesh(new three.CylinderGeometry(0.065, 0.068, 0.012, 12), goldBandMat);
  goldBand.position.y = 0.033;
  g.add(redBand, goldBand);

  // 12 sculpted radial feather ribs/quills + 2 stitched thread rings
  const ribGeo = new three.CylinderGeometry(0.0046, 0.0058, 0.205, 4);
  for (let i = 0; i < 12; i += 1) {
    const a = (Math.PI * 2 * i) / 12;
    const rib = new three.Mesh(ribGeo, quillMat);
    const midR = 0.106;
    rib.position.set(Math.cos(a) * midR, 0.136, Math.sin(a) * midR);
    rib.rotation.order = "YXZ";
    rib.rotation.y = -a;
    rib.rotation.z = -0.46;
    g.add(rib);
  }
  const ringLow = new three.Mesh(new three.TorusGeometry(0.086, 0.005, 5, 14), threadMat);
  ringLow.rotation.x = Math.PI / 2;
  ringLow.position.y = 0.086;
  const ringMid = new three.Mesh(new three.TorusGeometry(0.116, 0.0045, 5, 14), threadMat);
  ringMid.rotation.x = Math.PI / 2;
  ringMid.position.y = 0.144;
  g.add(ringLow, ringMid);

  // Merge all cork + bands + ribs + thread rings into 1 single vertex-colored draw!
  optimizeStaticSubtree(three, g, RACQUET_OPT_OPTS);

  // Flared LatheGeometry goose-feather skirt (1 textured draw)
  const skirtGeo = turnedProfile(three, [
    [0.056, 0.036], [0.084, 0.088], [0.116, 0.146], [0.148, 0.202], [0.168, 0.242],
  ], 16);
  const skirtMat = new three.MeshLambertMaterial({
    map: createShuttleFeatherTexture(three, anisotropy),
    side: three.DoubleSide,
    alphaTest: 0.35,
  });
  g.add(new three.Mesh(skirtGeo, skirtMat));
  return g;
}

export interface RacquetEquipmentRig {
  rackRoot: THREE.Group;
  badm: THREE.Group;
  pick: THREE.Group;
}

export function buildRacquetEquipment(
  three: typeof THREE,
  _mats: DistrictMaterials,
  accentHex: string,
): RacquetEquipmentRig {
  const rackRoot = new three.Group();
  const badm = createBadmintonRacketProp(three, accentHex);
  const pick = createPickleballPaddleProp(three, accentHex);
  rackRoot.add(badm, pick);
  return { rackRoot, badm, pick };
}
