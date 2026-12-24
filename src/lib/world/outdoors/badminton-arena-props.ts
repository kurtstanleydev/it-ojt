import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { softBox } from "@/lib/world/model-geometry";
import { createCourtNetTexture } from "@/lib/world/outdoors/sports-court-props";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import { enableInstancedFrustumCulling } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export const BWF_PAD_W = 14.4;
export const BWF_PAD_L = 22.8;

export interface BwfStadiumHandles {
  updateScoreboard: (playerScore: number, oppScore: number, rally: number, kph: number) => void;
  updateCrowd: (nowSec: number, cheerEnergy: number, quality: WorldGraphicsQuality, reducedMotion: boolean) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  dispose: () => void;
}

/** 1:1 Regulation BWF Tournament Emerald Mat Texture (9.2m × 17.6m playable inside 14.4m × 22.8m apron). */
export function createBwfCourtTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 1536;
  const toPxX = (x: number) => ((x + BWF_PAD_W * 0.5) / BWF_PAD_W) * W;
  const toPxZ = (z: number) => ((z + BWF_PAD_L * 0.5) / BWF_PAD_L) * H;

  return makeCanvasTexture(three, W, H, (ctx) => {
    // Deep tournament slate-navy outer apron
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    // BWF Championship Emerald Synthetic Mat (x: -4.6..+4.6, z: -8.8..+8.8)
    const x0 = toPxX(-4.6);
    const x1 = toPxX(4.6);
    const z0 = toPxZ(-8.8);
    const z1 = toPxZ(8.8);
    const pw = x1 - x0;
    const ph = z1 - z0;
    ctx.fillStyle = "#0F766E";
    ctx.fillRect(x0 - 18, z0 - 18, pw + 36, ph + 36);

    // Subtle matte grip sheen
    const sheen = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 620);
    sheen.addColorStop(0, "rgba(45, 212, 191, 0.14)");
    sheen.addColorStop(1, "rgba(6, 40, 38, 0.16)");
    ctx.fillStyle = sheen;
    ctx.fillRect(x0 - 18, z0 - 18, pw + 36, ph + 36);

    // Crisp White BWF Regulation Lines
    ctx.strokeStyle = "#F8FAFC";
    ctx.lineWidth = 7;
    // Doubles outer boundary
    ctx.strokeRect(x0, z0, pw, ph);

    // Singles inner sidelines (±3.95m)
    const sx0 = toPxX(-3.95);
    const sx1 = toPxX(3.95);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx0, z0); ctx.lineTo(sx0, z1);
    ctx.moveTo(sx1, z0); ctx.lineTo(sx1, z1);
    ctx.stroke();

    // Doubles back long-service lines (±7.8m)
    const lsz0 = toPxZ(-7.8);
    const lsz1 = toPxZ(7.8);
    ctx.beginPath();
    ctx.moveTo(x0, lsz0); ctx.lineTo(x1, lsz0);
    ctx.moveTo(x0, lsz1); ctx.lineTo(x1, lsz1);
    ctx.stroke();

    // Short service lines (±2.45m)
    const ssz0 = toPxZ(-2.45);
    const ssz1 = toPxZ(2.45);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x0, ssz0); ctx.lineTo(x1, ssz0);
    ctx.moveTo(x0, ssz1); ctx.lineTo(x1, ssz1);
    ctx.stroke();

    // Center service lines (between short service line and baseline)
    const cx = toPxX(0);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, z0); ctx.lineTo(cx, ssz0);
    ctx.moveTo(cx, ssz1); ctx.lineTo(cx, z1);
    ctx.stroke();

    // Subtle net centerline shadow
    ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x0 - 16, toPxZ(0)); ctx.lineTo(x1 + 16, toPxZ(0));
    ctx.stroke();

    // Baseline Tournament Typography
    ctx.fillStyle = "rgba(248, 250, 252, 0.78)";
    ctx.font = "900 28px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OJT  BWF  PRO  OPEN", W / 2, z0 * 0.5);
    ctx.save();
    ctx.translate(W / 2, z1 + (H - z1) * 0.5);
    ctx.rotate(Math.PI);
    ctx.fillText("OJT  BWF  PRO  OPEN", 0, 0);
    ctx.restore();
  }, { anisotropy });
}

/** Regulation 1.55m BWF Badminton Net with steel posts & white top tape. */
export function buildBwfRegulationNet(three: typeof THREE, anisotropy: number): THREE.Group {
  const g = new three.Group();
  const postMat = new three.MeshStandardMaterial({ color: "#334155", roughness: 0.35, metalness: 0.65 });
  const tapeMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.4 });
  const netTex = createCourtNetTexture(three, anisotropy);
  const netMat = new three.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.88,
    side: three.DoubleSide,
    alphaTest: 0.12,
  });

  for (const sx of [-4.72, 4.72] as const) {
    const base = new three.Mesh(softBox(three, 0.24, 0.08, 0.34, 0.02), postMat);
    base.position.set(sx, 0.04, 0);
    const post = new three.Mesh(new three.CylinderGeometry(0.032, 0.036, 1.58, 10), postMat);
    post.position.set(sx, 0.79, 0);
    post.castShadow = true;
    g.add(base, post);
  }
  const mesh = new three.Mesh(new three.PlaneGeometry(9.44, 0.78), netMat);
  mesh.position.set(0, 1.16, 0);
  const topTape = new three.Mesh(new three.BoxGeometry(9.46, 0.075, 0.032), tapeMat);
  topTape.position.set(0, 1.55, 0);
  g.add(mesh, topTape);
  return g;
}

/** Builds Indoor BWF Stadium Bowl: Umpire Chair, LED Boards, Live Scoreboard, Overhead Lights & Instanced Crowd. */
export function buildBwfArenaStadium(
  three: typeof THREE,
  root: THREE.Object3D,
  quality: WorldGraphicsQuality,
  anisotropy: number,
): BwfStadiumHandles {
  const staticGroup = new three.Group();
  const darkSteel = new three.MeshLambertMaterial({ color: "#1E293B" });
  const slateWall = new three.MeshLambertMaterial({ color: "#0F172A" });
  const accentBlue = new three.MeshLambertMaterial({ color: "#0284C7" });
  const seatMat = new three.MeshLambertMaterial({ color: "#1E3A5F" });
  const lightGlow = new three.MeshBasicMaterial({ color: "#F8FAFC" });

  // Outer arena dark floor surround
  const outerFloor = new three.Mesh(new three.PlaneGeometry(54, 62), slateWall);
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.01;
  staticGroup.add(outerFloor);

  // Courtside LED Sponsor Boards (North, West, East)
  const ledTex = makeCanvasTexture(three, 1024, 96, (ctx) => {
    ctx.fillStyle = "#090E1A";
    ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = "#0D9488";
    ctx.fillRect(0, 0, 1024, 8);
    ctx.fillStyle = "#38BDF8";
    ctx.fillRect(0, 88, 1024, 8);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "900 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OJT BWF OPEN   ·   COURT 1 CHAMPIONSHIP   ·   PRO SERIES", 512, 48, 980);
  }, { anisotropy });
  const ledMat = new three.MeshStandardMaterial({
    map: ledTex, emissive: "#0EA5E9", emissiveMap: ledTex, emissiveIntensity: 0.35, roughness: 0.3,
  });
  const northBoard = new three.Mesh(new three.BoxGeometry(15.2, 0.92, 0.16), ledMat);
  northBoard.position.set(0, 0.46, -12.1);
  staticGroup.add(northBoard);
  for (const sx of [-1, 1] as const) {
    const sideBoard = new three.Mesh(new three.BoxGeometry(0.16, 0.92, 23.4), ledMat);
    sideBoard.position.set(sx * 7.8, 0.46, 0);
    staticGroup.add(sideBoard);
  }

  // Elevated Umpire Chair (West side of net at x = -5.85, z = 0)
  const chair = new three.Group();
  chair.position.set(-5.85, 0, 0);
  for (const lx of [-0.28, 0.28] as const) {
    for (const lz of [-0.3, 0.3] as const) {
      const leg = new three.Mesh(new three.CylinderGeometry(0.028, 0.032, 1.85, 6), darkSteel);
      leg.position.set(lx, 0.92, lz);
      chair.add(leg);
    }
  }
  const uSeat = new three.Mesh(softBox(three, 0.62, 0.1, 0.62, 0.02), accentBlue);
  uSeat.position.set(0, 1.86, 0);
  const uBack = new three.Mesh(softBox(three, 0.1, 0.56, 0.6, 0.02), accentBlue);
  uBack.position.set(-0.28, 2.16, 0);
  chair.add(uSeat, uBack);
  staticGroup.add(chair);

  // Tiered Stadium Bleachers (North, West, East)
  for (let tier = 0; tier < 4; tier += 1) {
    const y = 0.65 + tier * 0.72;
    const dOff = tier * 1.15;
    const nRow = new three.Mesh(new three.BoxGeometry(19 + tier * 2, 0.55, 0.98), tier % 2 === 0 ? seatMat : darkSteel);
    nRow.position.set(0, y, -13.4 - dOff);
    staticGroup.add(nRow);
    for (const sx of [-1, 1] as const) {
      const sRow = new three.Mesh(new three.BoxGeometry(0.98, 0.55, 24.5 + tier * 2), tier % 2 === 0 ? seatMat : darkSteel);
      sRow.position.set(sx * (9.2 + dOff), y, 0);
      staticGroup.add(sRow);
    }
  }

  // Overhead Lighting Trusses & Championship Spotlights
  for (const lz of [-6.5, 0, 6.5] as const) {
    const truss = new three.Mesh(new three.BoxGeometry(18, 0.22, 0.24), darkSteel);
    truss.position.set(0, 9.6, lz);
    staticGroup.add(truss);
    for (const lx of [-4.2, 0, 4.2] as const) {
      const lamp = new three.Mesh(new three.BoxGeometry(1.15, 0.12, 0.42), lightGlow);
      lamp.position.set(lx, 9.44, lz);
      staticGroup.add(lamp);
    }
  }

  root.add(staticGroup);
  staticGroup.updateMatrixWorld(true);
  optimizeStaticSubtree(three, staticGroup, { disposeReplaced: false });

  // Live 3D Arena Scoreboard (North Wall)
  const sbCanvas = document.createElement("canvas");
  sbCanvas.width = 512; sbCanvas.height = 192;
  const sbTex = new three.CanvasTexture(sbCanvas);
  sbTex.colorSpace = three.SRGBColorSpace;
  sbTex.anisotropy = anisotropy;
  const sbMat = new three.MeshStandardMaterial({
    map: sbTex, emissive: "#FFFFFF", emissiveMap: sbTex, emissiveIntensity: 0.52, roughness: 0.25,
  });
  const sbFrame = new three.Mesh(softBox(three, 7.2, 2.7, 0.28, 0.08), darkSteel);
  sbFrame.position.set(0, 5.1, -13.1);
  const sbScreen = new three.Mesh(new three.PlaneGeometry(6.8, 2.35), sbMat);
  sbScreen.position.set(0, 5.1, -12.94);
  root.add(sbFrame, sbScreen);

  let lastSbKey = "";
  function updateScoreboard(pScore: number, oScore: number, rally: number, kph: number) {
    const key = `${pScore}:${oScore}:${rally}:${Math.round(kph / 10)}`;
    if (key === lastSbKey) return;
    lastSbKey = key;
    const ctx = sbCanvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#070B14";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = "#0D9488";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 180);
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(10, 10, 492, 40);
    ctx.fillStyle = "#5EEAD4";
    ctx.font = "900 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("OJT BWF PRO OPEN · COURT 1", 256, 30);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "900 54px 'JetBrains Mono', monospace";
    ctx.fillText(String(pScore).padStart(2, "0"), 138, 108);
    ctx.fillStyle = "#64748B";
    ctx.font = "900 32px 'JetBrains Mono', monospace";
    ctx.fillText("–", 256, 106);
    ctx.fillStyle = "#FB7185";
    ctx.font = "900 54px 'JetBrains Mono', monospace";
    ctx.fillText(String(oScore).padStart(2, "0"), 374, 108);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 18px 'JetBrains Mono', monospace";
    ctx.fillText(`RALLY ${rally}   ·   ${kph > 0 ? `${kph} KM/H` : "READY"}`, 256, 164);
    sbTex.needsUpdate = true;
  }
  updateScoreboard(0, 0, 0, 0);

  // Instanced Seated Stadium Crowd (Muted realistic jersey/shirt tones, 1 draw call!)
  const seatPositions: Array<[number, number, number, number]> = [];
  for (let tier = 0; tier < 4; tier += 1) {
    const y = 1.15 + tier * 0.72;
    const dOff = tier * 1.15;
    for (let x = -8.5; x <= 8.5; x += 1.45) {
      seatPositions.push([x + (tier % 2) * 0.4, y, -13.4 - dOff, 0]);
    }
    for (const sx of [-1, 1] as const) {
      for (let z = -10.5; z <= 10.5; z += 1.55) {
        seatPositions.push([sx * (9.2 + dOff), y, z + (tier % 2) * 0.35, sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5]);
      }
    }
  }
  const fanGeo = new three.CapsuleGeometry(0.19, 0.34, 4, 7);
  const fanMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const crowdInst = new three.InstancedMesh(fanGeo, fanMat, seatPositions.length);
  const palette = ["#334155", "#1E3A5F", "#475569", "#0F766E", "#64748B", "#7F1D1D", "#1E40AF"];
  const col = new three.Color();
  const dummy = new three.Object3D();
  for (let i = 0; i < seatPositions.length; i += 1) {
    const [x, y, z, ry] = seatPositions[i]!;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 0.92 + (i % 3) * 0.08, 1);
    dummy.updateMatrix();
    crowdInst.setMatrixAt(i, dummy.matrix);
    col.set(palette[i % palette.length]!);
    crowdInst.setColorAt(i, col);
  }
  crowdInst.instanceMatrix.needsUpdate = true;
  if (crowdInst.instanceColor) crowdInst.instanceColor.needsUpdate = true;
  enableInstancedFrustumCulling(crowdInst);
  crowdInst.visible = !isPotatoQuality(quality);
  root.add(crowdInst);

  let lastCheerSec = 0;
  function updateCrowd(nowSec: number, cheerEnergy: number, q: WorldGraphicsQuality, reducedMotion: boolean) {
    const show = !isPotatoQuality(q);
    if (crowdInst.visible !== show) crowdInst.visible = show;
    if (!show || reducedMotion || cheerEnergy <= 0.02 || nowSec - lastCheerSec < 0.05) return;
    lastCheerSec = nowSec;
    for (let i = 0; i < seatPositions.length; i += 1) {
      const [x, y, z, ry] = seatPositions[i]!;
      const hop = Math.abs(Math.sin(nowSec * 9.5 + i * 0.7)) * 0.24 * cheerEnergy;
      dummy.position.set(x, y + hop, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(1, 0.92 + (i % 3) * 0.08, 1);
      dummy.updateMatrix();
      crowdInst.setMatrixAt(i, dummy.matrix);
    }
    crowdInst.instanceMatrix.needsUpdate = true;
  }

  return {
    updateScoreboard,
    updateCrowd,
    setQuality(q: WorldGraphicsQuality) {
      crowdInst.visible = !isPotatoQuality(q);
    },
    dispose() {
      ledTex.dispose();
      sbTex.dispose();
    },
  };
}
