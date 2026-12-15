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
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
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
  canvas: HTMLCanvasElement,
  name: string,
  jersey: number,
  team: FullCourtTeam,
  isUser: boolean,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isUser ? "rgba(14, 165, 233, 0.9)" : "rgba(9, 13, 20, 0.76)";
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
  r: HooperRig,
  by: number, bz: number, brx: number, bry: number, brz: number,
  lLeg: number, rLeg: number, lArmX: number, lArmZ: number, rArmX: number, rArmZ: number,
) {
  r.body.position.set(0, by, bz);
  r.body.rotation.set(brx, bry, brz);
  r.leftLeg.rotation.x = lLeg;
  r.rightLeg.rotation.x = rLeg;
  r.leftArm.rotation.set(lArmX, 0, lArmZ);
  r.rightArm.rotation.set(rArmX, 0, rArmZ);
}

/** Zero-allocation pooled 6-Player Articulated 3D NBA Hooper Renderer. */
export function buildBasketballTeamPool(
  three: typeof THREE,
  parent: THREE.Object3D,
): BasketballTeamPoolHandles {
  const group = new three.Group();
  parent.add(group);

  const torsoGeo = new three.CylinderGeometry(0.21, 0.185, 0.48, 16);
  const collarGeo = new three.TorusGeometry(0.132, 0.02, 6, 14);
  const shortsGeo = new three.CylinderGeometry(0.215, 0.238, 0.23, 14);
  const headGeo = new three.SphereGeometry(0.22, 16, 14);
  const hairGeo = new three.SphereGeometry(0.232, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const hairTuftGeo = new three.SphereGeometry(0.125, 10, 8);
  const headbandGeo = new three.CylinderGeometry(0.228, 0.228, 0.048, 16, 1, true);
  const scleraGeo = new three.SphereGeometry(0.032, 8, 6);
  const pupilGeo = new three.SphereGeometry(0.019, 7, 6);
  const browGeo = new three.BoxGeometry(0.056, 0.014, 0.018);
  const mouthGeo = new three.BoxGeometry(0.055, 0.012, 0.014);
  const armGeo = new three.CapsuleGeometry(0.055, 0.25, 5, 8);
  const shoulderGeo = new three.SphereGeometry(0.068, 9, 8);
  const legGeo = new three.CapsuleGeometry(0.066, 0.25, 5, 8);
  const shoeGeo = softBox(three, 0.138, 0.088, 0.235, 0.028);
  const soleGeo = softBox(three, 0.144, 0.028, 0.245, 0.01);
  const starGeo = new three.OctahedronGeometry(0.046, 0);
  const ringGeo = new three.RingGeometry(0.35, 0.44, 28);
  const shadowGeo = new three.CircleGeometry(0.33, 18);
  const chevronGeo = new three.CircleGeometry(0.11, 3);
  const sharedGeos = [
    torsoGeo, collarGeo, shortsGeo, headGeo, hairGeo, hairTuftGeo, headbandGeo,
    scleraGeo, pupilGeo, browGeo, mouthGeo, armGeo, shoulderGeo, legGeo,
    shoeGeo, soleGeo, starGeo, ringGeo, shadowGeo, chevronGeo,
  ];

  const shadowMat = new three.MeshBasicMaterial({ color: "#090D14", transparent: true, opacity: 0.34, depthWrite: false });
  const chevronMat = new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.92, side: three.DoubleSide, depthWrite: false });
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
    jerseyCanvas.width = 256;
    jerseyCanvas.height = 128;
    const jerseyTex = new three.CanvasTexture(jerseyCanvas);
    jerseyTex.colorSpace = three.SRGBColorSpace;

    const jerseyMat = new three.MeshStandardMaterial({ map: jerseyTex, roughness: 0.65 });
    const shortsMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.7 });
    const trimMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.55 });
    const shoeMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.48 });
    const skinMat = new three.MeshStandardMaterial({ color: "#E8BE9E", roughness: 0.68 });
    const hairMat = new three.MeshStandardMaterial({ color: "#111827", roughness: 0.85 });

    const torso = new three.Mesh(torsoGeo, jerseyMat); torso.position.y = 0.68; torso.scale.set(1.08, 1, 0.86); torso.castShadow = true;
    const collar = new three.Mesh(collarGeo, trimMat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.92;
    const shorts = new three.Mesh(shortsGeo, shortsMat); shorts.position.y = 0.39; shorts.castShadow = true;
    const head = new three.Mesh(headGeo, skinMat); head.position.y = 1.12; head.castShadow = true;
    const hair = new three.Mesh(hairGeo, hairMat); hair.position.set(0, 1.15, -0.018);
    const hairTuft = new three.Mesh(hairTuftGeo, hairMat);
    hairTuft.scale.set(1.15, 0.62, 1.1);
    hairTuft.position.set(0, 1.32, 0.03);
    const headband = new three.Mesh(headbandGeo, trimMat); headband.position.y = 1.18;
    body.add(torso, collar, shorts, head, hair, hairTuft, headband);

    // Expressive athletic face (white sclera + dark pupils + focused brows + mouth)
    for (const s of [-1, 1] as const) {
      const sclera = new three.Mesh(scleraGeo, scleraMat);
      sclera.scale.set(0.95, 1.12, 0.6);
      sclera.position.set(s * 0.072, 1.135, 0.198);
      const pupil = new three.Mesh(pupilGeo, eyeDarkMat);
      pupil.position.set(s * 0.072, 1.135, 0.215);
      const brow = new three.Mesh(browGeo, hairMat);
      brow.position.set(s * 0.072, 1.182, 0.205);
      brow.rotation.z = s * 0.16;
      body.add(sclera, pupil, brow);
    }
    const mouth = new three.Mesh(mouthGeo, eyeDarkMat);
    mouth.position.set(0, 1.055, 0.208);
    body.add(mouth);

    const leftArm = new three.Group(); leftArm.position.set(-0.255, 0.85, 0);
    const lSh = new three.Mesh(shoulderGeo, skinMat);
    const lArmM = new three.Mesh(armGeo, skinMat); lArmM.position.y = -0.15; leftArm.add(lSh, lArmM);
    const rightArm = new three.Group(); rightArm.position.set(0.255, 0.85, 0);
    const rSh = new three.Mesh(shoulderGeo, skinMat);
    const rArmM = new three.Mesh(armGeo, skinMat); rArmM.position.y = -0.15; rightArm.add(rSh, rArmM);

    const leftLeg = new three.Group(); leftLeg.position.set(-0.11, 0.34, 0);
    const lLegM = new three.Mesh(legGeo, skinMat); lLegM.position.y = -0.15;
    const lShoe = new three.Mesh(shoeGeo, shoeMat); lShoe.position.set(0, -0.292, 0.032);
    const lSole = new three.Mesh(soleGeo, soleMat); lSole.position.set(0, -0.33, 0.034);
    leftLeg.add(lLegM, lShoe, lSole);
    const rightLeg = new three.Group(); rightLeg.position.set(0.11, 0.34, 0);
    const rLegM = new three.Mesh(legGeo, skinMat); rLegM.position.y = -0.15;
    const rShoe = new three.Mesh(shoeGeo, shoeMat); rShoe.position.set(0, -0.292, 0.032);
    const rSole = new three.Mesh(soleGeo, soleMat); rSole.position.set(0, -0.33, 0.034);
    rightLeg.add(rLegM, rShoe, rSole);

    // 3 Crisp Orbiting Dizzy Stars instead of flat yellow ring
    const stunHalo = new three.Group();
    stunHalo.position.y = 1.48;
    stunHalo.visible = false;
    for (let st = 0; st < 3; st += 1) {
      const a = (st * Math.PI * 2) / 3;
      const star = new three.Mesh(starGeo, haloMat);
      star.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
      stunHalo.add(star);
    }
    body.add(leftArm, rightArm, leftLeg, rightLeg, stunHalo);

    const ringGroup = new three.Group(); ringGroup.position.y = 0.01;
    const shadowDisc = new three.Mesh(shadowGeo, shadowMat); shadowDisc.rotation.x = -Math.PI / 2;
    const ringMat = new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.85, side: three.DoubleSide, depthWrite: false });
    const ringMesh = new three.Mesh(ringGeo, ringMat); ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.y = 0.002;
    const chevron = new three.Mesh(chevronGeo, chevronMat);
    chevron.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); chevron.position.set(0, 0.004, 0.52);
    ringGroup.add(shadowDisc, ringMesh, chevron);
    root.add(ringGroup);

    const nameCanvas = document.createElement("canvas"); nameCanvas.width = 256; nameCanvas.height = 64;
    const nameTex = new three.CanvasTexture(nameCanvas); nameTex.colorSpace = three.SRGBColorSpace;
    const nameMat = new three.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false });
    const nameSprite = new three.Sprite(nameMat);
    nameSprite.scale.set(1.06, 0.26, 1); nameSprite.position.set(0, 1.72, 0); nameSprite.renderOrder = 10;
    root.add(nameSprite);

    group.add(root);
    rigs.push({
      root, body, leftArm, rightArm, leftLeg, rightLeg, headband, stunHalo, ringGroup, ringMat,
      chevron, nameSprite, nameMat, nameCanvas, nameTex, jerseyCanvas, jerseyTex,
      jerseyMat, shortsMat, trimMat, shoeMat, skinMat, hairMat,
      cachedLabelKey: "", cachedJerseyKey: "", smoothX: 0, smoothZ: 0, smoothYaw: 0, initialized: false,
    });
  }

  function animateHooper(r: HooperRig, p: FullCourtPlayerState, nowSec: number, reducedMotion: boolean): void {
    const spd = Math.min(1.4, Math.hypot(p.vx, p.vz) / 3.5);
    const ap = p.actionProgress;
    const stride = reducedMotion ? 0 : Math.sin(nowSec * (9.5 + spd * 5.2)) * Math.min(1, spd);
    r.stunHalo.visible = p.action === "stunned";

    if (p.action === "stunned") {
      poseRig(r, -0.22, -0.14, -0.78, 0, 0.24, -0.68, -0.4, -0.4, 0.9, -0.4, -0.9);
      r.stunHalo.rotation.y = nowSec * 5.5;
    } else if (p.action === "dunk") {
      const slam = ap > 0.55 ? Math.min(1, (ap - 0.55) * 2.4) : 0;
      poseRig(r, p.jumpY, 0, 0.24 + slam * 0.22, -0.18, 0, -0.58, 0.48, -0.6, 0.65, -Math.PI * 1.12 + slam * 1.9, -0.14);
    } else if (p.action === "layup") {
      poseRig(r, p.jumpY, 0, 0.18, -0.2, 0.08, -0.52, 0.42, -0.45, 0.5, -Math.PI * 0.96, -0.15);
    } else if (p.action === "shoot") {
      const air = p.jumpY > 0.05;
      poseRig(r, air ? p.jumpY : -0.06, 0, air ? -0.08 : 0.12, -0.1, 0, air ? 0.14 : -0.2, air ? -0.16 : 0.2, air ? -Math.PI * 0.78 : -1.55, -0.16, air ? -Math.PI * 0.96 : -1.85, 0.08);
    } else if (p.action === "pass") {
      const t = Math.sin(ap * Math.PI);
      poseRig(r, -0.04, t * 0.08, 0.2 * t, 0, 0, -0.22 * t, 0.22 * t, -1.35 * t - 0.3, 0.18, -1.35 * t - 0.3, -0.18);
    } else if (p.action === "crossover") {
      const s = Math.sin(ap * Math.PI);
      poseRig(r, -0.14 * s, 0, 0.3, p.dribbleHand * 0.36 * s, -p.dribbleHand * 0.32 * s, -0.5 * s, 0.5 * s, -0.75, -0.48 * s, -0.95, 0.48 * s);
    } else if (p.action === "block") {
      poseRig(r, p.jumpY, 0, -0.12, 0, 0, 0.18, -0.18, -Math.PI * 1.02, 0.14, -Math.PI * 1.02, -0.14);
    } else if (p.action === "steal") {
      const rc = Math.sin(ap * Math.PI);
      poseRig(r, -0.08, rc * 0.1, 0.32 * rc, 0.25 * rc, 0, -0.35 * rc, 0.35 * rc, -0.5, 0.55, -1.45 * rc, -0.25);
    } else if (p.action === "celebrate") {
      const hop = reducedMotion ? 0.12 : Math.abs(Math.sin(nowSec * 12)) * 0.28;
      poseRig(r, hop, 0, -0.08, 0, 0, -0.16, 0.16, -Math.PI * 0.88, 0.35, -Math.PI * 0.95, -0.35);
    } else if (p.action === "dribble" || p.action === "drive") {
      const beat = reducedMotion ? 0.35 : Math.sin(nowSec * (8.8 + spd * 4.8));
      const dX = -0.88 + beat * 0.38; const dZ = -0.18 * p.dribbleHand;
      const gX = -0.62; const gZ = 0.48 * p.dribbleHand;
      poseRig(
        r, -0.05 + Math.abs(stride) * 0.06, 0, p.action === "drive" ? 0.26 : 0.11 + spd * 0.12, 0, 0,
        spd > 0.08 ? stride * 0.68 : -0.12, spd > 0.08 ? -stride * 0.68 : 0.12,
        p.dribbleHand === 1 ? gX : dX, p.dribbleHand === 1 ? gZ : dZ,
        p.dribbleHand === 1 ? dX : gX, p.dribbleHand === 1 ? dZ : gZ,
      );
    } else if (p.action === "defend") {
      const sh = reducedMotion ? 0 : Math.sin(nowSec * 13) * Math.min(1, spd * 0.9);
      poseRig(r, -0.1, 0, 0.2, 0, sh * 0.1, sh * 0.48, -sh * 0.48, -0.78, 0.88, -0.78, -0.88);
    } else {
      poseRig(r, Math.abs(stride) * 0.055, 0, spd * 0.14, 0, 0, stride * 0.62, -stride * 0.62, -stride * 0.48, 0.14, stride * 0.48, -0.14);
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
      if (!rig.initialized) { rig.smoothX = wx; rig.smoothZ = wz; rig.smoothYaw = p.yaw; rig.initialized = true; }
      else { rig.smoothX += (wx - rig.smoothX) * posLerp; rig.smoothZ += (wz - rig.smoothZ) * posLerp; rig.smoothYaw = lerpAngle(rig.smoothYaw, p.yaw, posLerp); }
      rig.root.position.set(rig.smoothX, 0.036, rig.smoothZ);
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
      if (p.isUserControlled) {
        rig.ringMat.color.set("#38BDF8"); rig.ringMat.opacity = 0.92; rig.chevron.visible = true;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1 : 1 + Math.sin(nowSec * 6.5) * 0.06);
      } else if (p.isPassTarget) {
        rig.ringMat.color.set("#FACC15"); rig.ringMat.opacity = 0.9; rig.chevron.visible = false;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1.06 : 1.04 + Math.sin(nowSec * 10) * 0.1);
      } else {
        rig.ringMat.color.set(p.team === "blue" ? "#FFFFFF" : "#EF4444"); rig.ringMat.opacity = 0.42;
        rig.chevron.visible = false; rig.ringGroup.scale.setScalar(1);
      }
      rig.nameSprite.position.y = 1.72 + p.jumpY;
      animateHooper(rig, p, nowSec, reducedMotion);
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
