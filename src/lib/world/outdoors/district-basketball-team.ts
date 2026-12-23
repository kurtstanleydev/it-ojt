import type * as THREE from "three";
import type {
  FullCourtLiveFrame,
  FullCourtPlayerState,
  FullCourtTeam,
} from "@/lib/world/basketball/fullcourt-types";
import { softBox } from "@/lib/world/model-geometry";

const MAX_POOL_PLAYERS = 6;

interface HooperRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  headband: THREE.Mesh;
  stunHalo: THREE.Group;
  ringGroup: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  chevron: THREE.Mesh;
  nameSprite: THREE.Sprite;
  nameMat: THREE.SpriteMaterial;
  nameCanvas: HTMLCanvasElement;
  nameTex: THREE.CanvasTexture;
  jerseyCanvas: HTMLCanvasElement;
  jerseyTex: THREE.CanvasTexture;
  jerseyMat: THREE.MeshStandardMaterial;
  shortsMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  cachedLabelKey: string;
  cachedJerseyKey: string;
  smoothX: number;
  smoothZ: number;
  smoothYaw: number;
  sBy: number; sBz: number; sBrx: number; sBry: number; sBrz: number; sHeadX: number;
  sLL: number; sRL: number; sLK: number; sRK: number;
  sLAx: number; sLAz: number; sLE: number;
  sRAx: number; sRAz: number; sRE: number;
  prevJumpY: number;
  landSquash: number;
  initialized: boolean;
}

export interface BasketballTeamPoolHandles {
  update: (
    frame: FullCourtLiveFrame | null,
    courtX: number,
    courtZ: number,
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
  ) => void;
  dispose: () => void;
}

function paintJerseyCanvas(canvas: HTMLCanvasElement, team: FullCourtTeam, jersey: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  const isBlue = team === "blue";
  ctx.fillStyle = isBlue ? "#F8FAFC" : "#991B1B";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = isBlue ? "#1D4ED8" : "#F59E0B";
  ctx.fillRect(0, 0, w, 14);
  ctx.fillRect(0, h - 10, w, 10);
  ctx.fillStyle = isBlue ? "#F59E0B" : "#FDE047";
  ctx.fillRect(0, 14, w, 5);
  ctx.fillRect(w * 0.22, 0, 12, h);
  ctx.fillRect(w * 0.72, 0, 12, h);
  const numStr = String(jersey);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 44px 'JetBrains Mono', monospace";
  for (const cx of [w * 0.5, w * 0.02, w * 0.98]) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = isBlue ? "#0F172A" : "#450A0A";
    ctx.strokeText(numStr, cx, h * 0.54);
    ctx.fillStyle = isBlue ? "#1D4ED8" : "#FDE047";
    ctx.fillText(numStr, cx, h * 0.54);
  }
}

function paintNameTagCanvas(
  canvas: HTMLCanvasElement, name: string, jersey: number, team: FullCourtTeam, isUser: boolean,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isUser ? "rgba(14, 165, 233, 0.92)" : "rgba(9, 13, 20, 0.78)";
  ctx.beginPath();
  ctx.roundRect(8, 12, w - 16, h - 24, 16);
  ctx.fill();
  ctx.strokeStyle = isUser ? "#FFFFFF" : team === "blue" ? "rgba(96,165,250,0.85)" : "rgba(248,113,113,0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = "800 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(`${name} #${jersey}`, w / 2, h / 2 + 1, w - 34);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function poseRig(
  r: HooperRig, dt: number, snap: boolean,
  by: number, bz: number, brx: number, bry: number, brz: number, headX: number,
  lLeg: number, rLeg: number, lKnee: number, rKnee: number,
  lArmX: number, lArmZ: number, lElbow: number,
  rArmX: number, rArmZ: number, rElbow: number,
) {
  const k = snap ? 1 : Math.min(1, dt * 20);
  r.sBy += (by - r.sBy) * k; r.sBz += (bz - r.sBz) * k;
  r.sBrx += (brx - r.sBrx) * k; r.sBry += (bry - r.sBry) * k; r.sBrz += (brz - r.sBrz) * k;
  r.sHeadX += (headX - r.sHeadX) * k;
  r.sLL += (lLeg - r.sLL) * k; r.sRL += (rLeg - r.sRL) * k;
  r.sLK += (lKnee - r.sLK) * k; r.sRK += (rKnee - r.sRK) * k;
  r.sLAx += (lArmX - r.sLAx) * k; r.sLAz += (lArmZ - r.sLAz) * k; r.sLE += (lElbow - r.sLE) * k;
  r.sRAx += (rArmX - r.sRAx) * k; r.sRAz += (rArmZ - r.sRAz) * k; r.sRE += (rElbow - r.sRE) * k;

  r.body.position.set(0, r.sBy, r.sBz);
  r.body.rotation.set(r.sBrx, r.sBry, r.sBrz);
  r.headGroup.rotation.x = r.sHeadX;
  r.leftLeg.rotation.x = r.sLL;
  r.rightLeg.rotation.x = r.sRL;
  r.leftShin.rotation.x = r.sLK;
  r.rightShin.rotation.x = r.sRK;
  r.leftArm.rotation.set(r.sLAx, 0, r.sLAz);
  r.leftForearm.rotation.x = r.sLE;
  r.rightArm.rotation.set(r.sRAx, 0, r.sRAz);
  r.rightForearm.rotation.x = r.sRE;
}

/** Zero-allocation pooled 6-Player Articulated 3D NBA Hooper Renderer with elbows & knees. */
export function buildBasketballTeamPool(
  three: typeof THREE,
  parent: THREE.Object3D,
): BasketballTeamPoolHandles {
  const group = new three.Group();
  parent.add(group);

  const torsoGeo = new three.CylinderGeometry(0.215, 0.188, 0.49, 16);
  const collarGeo = new three.TorusGeometry(0.134, 0.02, 6, 14);
  const shortsGeo = new three.CylinderGeometry(0.218, 0.242, 0.23, 14);
  const headGeo = new three.SphereGeometry(0.22, 16, 14);
  const hairGeo = new three.SphereGeometry(0.232, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const hairTuftGeo = new three.SphereGeometry(0.125, 10, 8);
  const headbandGeo = new three.CylinderGeometry(0.228, 0.228, 0.048, 16, 1, true);
  const scleraGeo = new three.SphereGeometry(0.032, 8, 6);
  const pupilGeo = new three.SphereGeometry(0.019, 7, 6);
  const browGeo = new three.BoxGeometry(0.056, 0.014, 0.018);
  const mouthGeo = new three.BoxGeometry(0.055, 0.012, 0.014);
  const upperArmGeo = new three.CapsuleGeometry(0.052, 0.13, 4, 8);
  const foreArmGeo = new three.CapsuleGeometry(0.046, 0.13, 4, 8);
  const handGeo = new three.SphereGeometry(0.052, 8, 6);
  const sleeveGeo = new three.CylinderGeometry(0.056, 0.05, 0.16, 10);
  const shoulderGeo = new three.SphereGeometry(0.068, 9, 8);
  const thighGeo = new three.CapsuleGeometry(0.066, 0.13, 4, 8);
  const shinGeo = new three.CapsuleGeometry(0.054, 0.13, 4, 8);
  const shoeGeo = softBox(three, 0.142, 0.09, 0.245, 0.028);
  const soleGeo = softBox(three, 0.148, 0.028, 0.255, 0.01);
  const starGeo = new three.OctahedronGeometry(0.048, 0);
  const ringGeo = new three.RingGeometry(0.42, 0.52, 28);
  const shadowGeo = new three.CircleGeometry(0.38, 18);
  const chevronGeo = new three.CircleGeometry(0.125, 3);
  const sharedGeos = [
    torsoGeo, collarGeo, shortsGeo, headGeo, hairGeo, hairTuftGeo, headbandGeo,
    scleraGeo, pupilGeo, browGeo, mouthGeo, upperArmGeo, foreArmGeo, handGeo, sleeveGeo, shoulderGeo,
    thighGeo, shinGeo, shoeGeo, soleGeo, starGeo, ringGeo, shadowGeo, chevronGeo,
  ];

  const shadowMat = new three.MeshBasicMaterial({ color: "#090D14", transparent: true, opacity: 0.36, depthWrite: false });
  const chevronMat = new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.94, side: three.DoubleSide, depthWrite: false });
  const haloMat = new three.MeshBasicMaterial({ color: "#FACC15" });
  const scleraMat = new three.MeshBasicMaterial({ color: "#FFFFFF" });
  const eyeDarkMat = new three.MeshBasicMaterial({ color: "#0F172A" });
  const soleMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.55 });
  const rigs: HooperRig[] = [];

  for (let i = 0; i < MAX_POOL_PLAYERS; i += 1) {
    const root = new three.Group();
    root.visible = false;
    const body = new three.Group();
    root.add(body);

    const jerseyCanvas = document.createElement("canvas");
    jerseyCanvas.width = 256; jerseyCanvas.height = 128;
    const jerseyTex = new three.CanvasTexture(jerseyCanvas);
    jerseyTex.colorSpace = three.SRGBColorSpace;

    const jerseyMat = new three.MeshStandardMaterial({ map: jerseyTex, roughness: 0.65 });
    const shortsMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.7 });
    const trimMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.55 });
    const shoeMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.48 });
    const skinMat = new three.MeshStandardMaterial({ color: "#E8BE9E", roughness: 0.68 });
    const hairMat = new three.MeshStandardMaterial({ color: "#111827", roughness: 0.85 });

    const torso = new three.Mesh(torsoGeo, jerseyMat); torso.position.y = 0.74; torso.scale.set(1.08, 1, 0.86); torso.castShadow = true;
    const collar = new three.Mesh(collarGeo, trimMat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.98;
    const shorts = new three.Mesh(shortsGeo, shortsMat); shorts.position.y = 0.44; shorts.castShadow = true;
    const headGroup = new three.Group();
    headGroup.position.set(0, 1.18, 0);
    const head = new three.Mesh(headGeo, skinMat); head.castShadow = true;
    const hair = new three.Mesh(hairGeo, hairMat); hair.position.set(0, 0.03, -0.018);
    const hairTuft = new three.Mesh(hairTuftGeo, hairMat); hairTuft.scale.set(1.15, 0.62, 1.1); hairTuft.position.set(0, 0.2, 0.03);
    const headband = new three.Mesh(headbandGeo, trimMat); headband.position.y = 0.06;
    headGroup.add(head, hair, hairTuft, headband);

    for (const s of [-1, 1] as const) {
      const sclera = new three.Mesh(scleraGeo, scleraMat); sclera.scale.set(0.95, 1.12, 0.6); sclera.position.set(s * 0.072, 0.015, 0.198);
      const pupil = new three.Mesh(pupilGeo, eyeDarkMat); pupil.position.set(s * 0.072, 0.015, 0.215);
      const brow = new three.Mesh(browGeo, hairMat); brow.position.set(s * 0.072, 0.062, 0.205); brow.rotation.z = s * 0.16;
      headGroup.add(sclera, pupil, brow);
    }
    const mouth = new three.Mesh(mouthGeo, eyeDarkMat); mouth.position.set(0, -0.065, 0.208);
    headGroup.add(mouth);
    body.add(torso, collar, shorts, headGroup);

    // Articulated 2-segment arms (shoulder -> elbow -> forearm + hand + pro shooter sleeve)
    const buildArm = (side: -1 | 1) => {
      const upper = new three.Group(); upper.position.set(side * 0.26, 0.91, 0);
      const sh = new three.Mesh(shoulderGeo, skinMat);
      const uM = new three.Mesh(upperArmGeo, skinMat); uM.position.y = -0.1;
      const fore = new three.Group(); fore.position.set(0, -0.2, 0);
      const fM = new three.Mesh(foreArmGeo, skinMat); fM.position.y = -0.1;
      const hand = new three.Mesh(handGeo, skinMat); hand.position.y = -0.2;
      fore.add(fM, hand);
      if (side === 1 && i % 2 === 0) {
        const sleeve = new three.Mesh(sleeveGeo, trimMat);
        sleeve.position.y = -0.09;
        fore.add(sleeve);
      }
      upper.add(sh, uM, fore);
      return { upper, fore };
    };
    const lArm = buildArm(-1);
    const rArm = buildArm(1);

    // Articulated 2-segment legs (hip -> knee -> shin + sneaker)
    const buildLeg = (side: -1 | 1) => {
      const hip = new three.Group(); hip.position.set(side * 0.115, 0.39, 0);
      const tM = new three.Mesh(thighGeo, skinMat); tM.position.y = -0.1;
      const shin = new three.Group(); shin.position.set(0, -0.2, 0);
      const sM = new three.Mesh(shinGeo, skinMat); sM.position.y = -0.09;
      const shoe = new three.Mesh(shoeGeo, shoeMat); shoe.position.set(0, -0.155, 0.036);
      const sole = new three.Mesh(soleGeo, soleMat); sole.position.set(0, -0.19, 0.038);
      shin.add(sM, shoe, sole); hip.add(tM, shin);
      return { hip, shin };
    };
    const lLeg = buildLeg(-1);
    const rLeg = buildLeg(1);

    const stunHalo = new three.Group(); stunHalo.position.y = 1.56; stunHalo.visible = false;
    for (let st = 0; st < 3; st += 1) {
      const a = (st * Math.PI * 2) / 3;
      const star = new three.Mesh(starGeo, haloMat); star.position.set(Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
      stunHalo.add(star);
    }
    body.add(lArm.upper, rArm.upper, lLeg.hip, rLeg.hip, stunHalo);

    const ringGroup = new three.Group(); ringGroup.position.y = 0.012;
    const shadowDisc = new three.Mesh(shadowGeo, shadowMat); shadowDisc.rotation.x = -Math.PI / 2;
    const ringMat = new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.85, side: three.DoubleSide, depthWrite: false });
    const ringMesh = new three.Mesh(ringGeo, ringMat); ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.y = 0.002;
    const chevron = new three.Mesh(chevronGeo, chevronMat);
    chevron.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); chevron.position.set(0, 0.004, 0.62);
    ringGroup.add(shadowDisc, ringMesh, chevron);
    root.add(ringGroup);

    const nameCanvas = document.createElement("canvas"); nameCanvas.width = 256; nameCanvas.height = 64;
    const nameTex = new three.CanvasTexture(nameCanvas); nameTex.colorSpace = three.SRGBColorSpace;
    const nameMat = new three.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false });
    const nameSprite = new three.Sprite(nameMat);
    nameSprite.scale.set(1.18, 0.29, 1); nameSprite.position.set(0, 1.84, 0); nameSprite.renderOrder = 10;
    root.add(nameSprite);

    group.add(root);
    rigs.push({
      root, body, headGroup,
      leftArm: lArm.upper, leftForearm: lArm.fore, rightArm: rArm.upper, rightForearm: rArm.fore,
      leftLeg: lLeg.hip, leftShin: lLeg.shin, rightLeg: rLeg.hip, rightShin: rLeg.shin,
      headband, stunHalo, ringGroup, ringMat, chevron, nameSprite, nameMat, nameCanvas, nameTex,
      jerseyCanvas, jerseyTex, jerseyMat, shortsMat, trimMat, shoeMat, skinMat, hairMat,
      cachedLabelKey: "", cachedJerseyKey: "", smoothX: 0, smoothZ: 0, smoothYaw: 0,
      sBy: 0, sBz: 0, sBrx: 0, sBry: 0, sBrz: 0, sHeadX: 0,
      sLL: 0, sRL: 0, sLK: 0, sRK: 0, sLAx: 0, sLAz: 0, sLE: 0, sRAx: 0, sRAz: 0, sRE: 0,
      prevJumpY: 0, landSquash: 0, initialized: false,
    });
  }

  function animateHooper(r: HooperRig, p: FullCourtPlayerState, dt: number, nowSec: number, reducedMotion: boolean, snap: boolean): void {
    const spd = Math.min(1.4, Math.hypot(p.vx, p.vz) / 4.8);
    const ap = p.actionProgress;
    const stride = reducedMotion ? 0 : Math.sin(nowSec * (10.2 + spd * 5.6)) * Math.min(1, spd);
    const latVel = p.vx * Math.cos(p.yaw) - p.vz * Math.sin(p.yaw);
    const bank = Math.max(-0.26, Math.min(0.26, -latVel * 0.045));
    r.stunHalo.visible = p.action === "stunned";

    if (p.action === "stunned") {
      const flail = reducedMotion ? 0 : Math.sin(nowSec * 14) * 0.22;
      poseRig(r, dt, snap, -0.24, -0.16, -0.78, flail * 0.5, 0.26, -0.25, -0.65, -0.35, 0.72, 0.55, -0.35 + flail, 0.98, -0.5, -0.35 - flail, -0.98, -0.5);
      r.stunHalo.rotation.y = nowSec * 6.2;
    } else if (p.action === "dunk") {
      const cock = ap < 0.52 ? Math.min(1, ap / 0.35) : 1;
      const slam = ap > 0.54 ? Math.min(1, (ap - 0.54) * 2.7) : 0;
      poseRig(
        r, dt, snap, p.jumpY, slam * 0.1, 0.16 + slam * 0.36, -0.28 * cock + slam * 0.3, -0.08 * cock,
        slam > 0.4 ? 0.22 : -0.28, -0.72, 0.52, 0.92, 0.48,
        -0.55, 0.72, -0.65, -Math.PI * 1.24 * cock + slam * 2.18, -0.16, -0.32 * (1 - slam),
      );
    } else if (p.action === "layup") {
      const ext = Math.sin(Math.min(1, ap) * Math.PI);
      poseRig(r, dt, snap, p.jumpY, 0.06, 0.18, -0.28 * ext, 0.14 * ext, -0.28, -0.78, 0.42, 0.95, 0.35, -0.52, 0.58, -0.7, -Math.PI * 1.05, -0.14, -0.18);
    } else if (p.action === "fadeaway") {
      const lift = Math.sin(Math.min(1, ap) * Math.PI);
      poseRig(r, dt, snap, p.jumpY, -lift * 0.32, -0.48 * lift, -0.22 * lift, 0.24 * lift, -0.14, -0.64 * lift, 0.32 * lift, 0.22, 0.48 * lift, -0.82, 0.45, -0.6, -Math.PI * 0.98, -0.16, -0.12);
    } else if (p.action === "shoot") {
      const air = p.jumpY > 0.06;
      const gather = air ? 0 : Math.sin(Math.min(1, ap) * Math.PI);
      poseRig(
        r, dt, snap, air ? p.jumpY : -0.12 * gather, 0, air ? -0.1 : 0.18 * gather, -0.14, 0, -0.26,
        air ? 0.18 : -0.34 * gather, air ? -0.18 : 0.26 * gather, air ? 0.18 : 0.58 * gather, air ? 0.24 : 0.46 * gather,
        air ? -Math.PI * 0.78 : -1.25, -0.2, air ? -0.25 : -0.95,
        air ? -Math.PI * 0.98 : -1.52, 0.06, air ? -0.12 : -1.15,
      );
    } else if (p.action === "pump-fake") {
      const pf = Math.sin(Math.min(1, ap) * Math.PI);
      poseRig(r, dt, snap, -0.08 + pf * 0.14, 0, 0.14 - pf * 0.24, -0.1, 0, -0.26 * pf, -0.32, 0.26, 0.48, 0.42, -1.05 - pf * 0.95, -0.18, -0.9, -1.15 - pf * 1.05, 0.14, -0.95);
    } else if (p.action === "eurostep") {
      const s = Math.sin(ap * Math.PI);
      const zig = Math.sin(ap * Math.PI * 2);
      poseRig(r, dt, snap, -0.12 * s + Math.abs(zig) * 0.08, 0.08 * s, 0.26 * s, zig * 0.42, -zig * 0.34, -0.14, -0.68 * zig, 0.68 * zig, 0.65, 0.65, -0.95, 0.45 * zig, -0.95, -1.08, -0.45 * zig, -0.92);
    } else if (p.action === "spin") {
      const spinYaw = ap * Math.PI * 2 * p.dribbleHand;
      const dip = Math.sin(ap * Math.PI);
      poseRig(r, dt, snap, -0.14 * dip, 0, 0.22 * dip, spinYaw, -0.18 * p.dribbleHand * dip, -0.08, -0.45 * dip, 0.45 * dip, 0.55, 0.55, -0.82, 0.35, -1.1, -0.82, -0.35, -1.1);
    } else if (p.action === "stepback") {
      const hop = Math.sin(ap * Math.PI);
      poseRig(r, dt, snap, p.jumpY - 0.08 * (1 - hop), -0.16 * hop, -0.22 * hop, -0.18 * p.dribbleHand, 0.14 * hop, -0.16, -0.48 * hop, 0.36 * hop, 0.52, 0.44, -0.92, 0.32, -0.85, -1.12, -0.22, -0.95);
    } else if (p.action === "pass") {
      const t = Math.sin(ap * Math.PI);
      poseRig(r, dt, snap, -0.06 * t, t * 0.14, 0.24 * t, 0, 0, -0.06, -0.28 * t, 0.28 * t, 0.32 * t, 0.28 * t, -1.48 * t - 0.3, 0.28 * t + 0.1, -0.22, -1.48 * t - 0.3, -0.28 * t - 0.1, -0.22);
    } else if (p.action === "crossover") {
      const s = Math.sin(ap * Math.PI);
      poseRig(r, dt, snap, -0.18 * s, 0, 0.34 * s + 0.08, p.dribbleHand * 0.44 * s, -p.dribbleHand * 0.38 * s, -0.12, -0.58 * s, 0.58 * s, 0.62 * s, 0.62 * s, -0.78, -0.56 * s, -0.88, -0.98, 0.56 * s, -0.88);
    } else if (p.action === "block") {
      poseRig(r, dt, snap, p.jumpY, 0, -0.14, 0, 0, -0.28, 0.24, -0.24, 0.32, 0.32, -Math.PI * 1.06, 0.16, -0.1, -Math.PI * 1.06, -0.16, -0.1);
    } else if (p.action === "steal") {
      const rc = Math.sin(ap * Math.PI);
      poseRig(r, dt, snap, -0.12 * rc, rc * 0.16, 0.38 * rc, 0.34 * rc, -0.1 * rc, -0.08, -0.44 * rc, 0.44 * rc, 0.48 * rc, 0.42 * rc, -0.42, 0.62, -0.65, -1.58 * rc - 0.2, -0.28, -0.18);
    } else if (p.action === "celebrate") {
      const hop = reducedMotion ? 0.12 : Math.abs(Math.sin(nowSec * 11)) * 0.3;
      const sway = reducedMotion ? 0 : Math.sin(nowSec * 11) * 0.18;
      poseRig(r, dt, snap, hop, 0, -0.1, sway, -sway * 0.5, -0.18, -0.22, 0.22, 0.28, 0.28, -Math.PI * 0.92 + sway, 0.38, -0.3, -Math.PI * 0.92 - sway, -0.38, -0.3);
    } else if (p.action === "dribble" || p.action === "drive") {
      const beat = reducedMotion ? 0.35 : Math.sin(nowSec * (9.2 + spd * 5.0));
      const dX = -0.62 + beat * 0.32; const dZ = -0.18 * p.dribbleHand; const dE = -0.78 - beat * 0.34;
      const gX = -0.58 - Math.abs(stride) * 0.12; const gZ = 0.52 * p.dribbleHand; const gE = -0.82;
      const lK = spd > 0.08 ? Math.max(0.18, -stride * 0.72 + 0.32) : 0.26;
      const rK = spd > 0.08 ? Math.max(0.18, stride * 0.72 + 0.32) : 0.26;
      poseRig(
        r, dt, snap, -0.07 + Math.abs(stride) * 0.072, 0, p.action === "drive" ? 0.3 : 0.12 + spd * 0.14,
        -p.dribbleHand * 0.12, bank, -0.08,
        spd > 0.08 ? stride * 0.74 : -0.14, spd > 0.08 ? -stride * 0.74 : 0.14, lK, rK,
        p.dribbleHand === 1 ? gX : dX, p.dribbleHand === 1 ? gZ : dZ, p.dribbleHand === 1 ? gE : dE,
        p.dribbleHand === 1 ? dX : gX, p.dribbleHand === 1 ? dZ : gZ, p.dribbleHand === 1 ? dE : gE,
      );
    } else if (p.action === "defend") {
      const sh = reducedMotion ? 0 : Math.sin(nowSec * 13.5) * Math.min(1, spd * 0.95 + 0.15);
      const handWave = reducedMotion ? 0 : Math.sin(nowSec * 7.5) * 0.22;
      poseRig(r, dt, snap, -0.15 + Math.abs(sh) * 0.03, 0, 0.24, 0, sh * 0.12, -0.06, sh * 0.52 - 0.18, -sh * 0.52 - 0.18, 0.52, 0.52, -0.88 + handWave, 0.92, -0.55, -0.68 - handWave, -0.92, -0.55);
    } else {
      const lK = spd > 0.08 ? Math.max(0.12, -stride * 0.65 + 0.24) : 0.12;
      const rK = spd > 0.08 ? Math.max(0.12, stride * 0.65 + 0.24) : 0.12;
      poseRig(r, dt, snap, Math.abs(stride) * 0.06, 0, spd * 0.15, 0, bank * 0.7, -0.04, stride * 0.68, -stride * 0.68, lK, rK, -stride * 0.52, 0.14, -0.45, stride * 0.52, -0.14, -0.45);
    }
  }

  function update(frame: FullCourtLiveFrame | null, courtX: number, courtZ: number, nowSec: number, dt: number, reducedMotion: boolean): void {
    if (!frame || !frame.active) {
      for (let i = 0; i < MAX_POOL_PLAYERS; i += 1) { rigs[i]!.root.visible = false; rigs[i]!.initialized = false; }
      return;
    }
    const posLerp = Math.min(1, dt * 18);
    for (let i = 0; i < MAX_POOL_PLAYERS; i += 1) {
      const rig = rigs[i]!;
      const p = frame.players[i];
      if (!p) { rig.root.visible = false; rig.initialized = false; continue; }
      rig.root.visible = true;
      const wx = courtX + p.dx; const wz = courtZ + p.dz;
      const wasInit = rig.initialized;
      if (!wasInit) { rig.smoothX = wx; rig.smoothZ = wz; rig.smoothYaw = p.yaw; rig.initialized = true; }
      else { rig.smoothX += (wx - rig.smoothX) * posLerp; rig.smoothZ += (wz - rig.smoothZ) * posLerp; rig.smoothYaw = lerpAngle(rig.smoothYaw, p.yaw, posLerp); }
      rig.root.position.set(rig.smoothX, 0.04, rig.smoothZ);
      rig.root.rotation.y = rig.smoothYaw;

      const jKey = `${p.team}:${p.jersey}:${p.skinHex}:${p.hairHex}`;
      if (rig.cachedJerseyKey !== jKey) {
        rig.cachedJerseyKey = jKey;
        const isBlue = p.team === "blue";
        paintJerseyCanvas(rig.jerseyCanvas, p.team, p.jersey);
        rig.jerseyTex.needsUpdate = true;
        rig.shortsMat.color.set(isBlue ? "#F8FAFC" : "#991B1B");
        rig.trimMat.color.set(isBlue ? "#2563EB" : "#F59E0B");
        rig.shoeMat.color.set(isBlue ? "#1D4ED8" : "#DC2626");
        rig.skinMat.color.set(p.skinHex);
        rig.hairMat.color.set(p.hairHex);
        rig.headband.visible = i % 2 === 1;
      }
      const lKey = `${p.name}:${p.jersey}:${p.team}:${p.isUserControlled ? 1 : 0}`;
      if (rig.cachedLabelKey !== lKey) {
        rig.cachedLabelKey = lKey;
        paintNameTagCanvas(rig.nameCanvas, p.name, p.jersey, p.team, p.isUserControlled);
        rig.nameTex.needsUpdate = true;
      }
      // Landing squash-and-stretch impulse when touching down from dunks, blocks & jumpers!
      if (rig.prevJumpY > 0.14 && p.jumpY <= 0.02) rig.landSquash = 1;
      rig.prevJumpY = p.jumpY;
      if (rig.landSquash > 0) rig.landSquash = Math.max(0, rig.landSquash - dt * 5.8);
      const sq = reducedMotion ? 0 : rig.landSquash * 0.12;
      rig.body.scale.set(1 + sq, 1 - sq * 1.15, 1 + sq);

      if (p.streak >= 2) {
        rig.ringMat.color.set("#F97316"); rig.ringMat.opacity = 0.95; rig.chevron.visible = p.isUserControlled;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1.08 : 1.08 + Math.sin(nowSec * 11) * 0.09);
      } else if (p.isUserControlled) {
        rig.ringMat.color.set("#38BDF8"); rig.ringMat.opacity = 0.92; rig.chevron.visible = true;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1 : 1 + Math.sin(nowSec * 6.5) * 0.06);
      } else if (p.isPassTarget) {
        rig.ringMat.color.set("#FACC15"); rig.ringMat.opacity = 0.9; rig.chevron.visible = false;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1.06 : 1.04 + Math.sin(nowSec * 10) * 0.1);
      } else {
        rig.ringMat.color.set(p.team === "blue" ? "#FFFFFF" : "#EF4444"); rig.ringMat.opacity = 0.42;
        rig.chevron.visible = false; rig.ringGroup.scale.setScalar(1);
      }
      rig.nameSprite.position.y = 1.84 + p.jumpY;
      animateHooper(rig, p, dt, nowSec, reducedMotion, !wasInit || reducedMotion);
    }
  }

  function dispose(): void {
    for (const g of sharedGeos) g.dispose();
    shadowMat.dispose(); chevronMat.dispose(); haloMat.dispose();
    scleraMat.dispose(); eyeDarkMat.dispose(); soleMat.dispose();
    for (const r of rigs) {
      r.jerseyTex.dispose(); r.jerseyMat.dispose(); r.shortsMat.dispose(); r.trimMat.dispose();
      r.shoeMat.dispose(); r.skinMat.dispose(); r.hairMat.dispose(); r.ringMat.dispose();
      r.nameTex.dispose(); r.nameMat.dispose();
    }
    parent.remove(group);
  }

  return { update, dispose };
}
