import type * as THREE from "three";
import { getRoleSpec } from "@/lib/world/basketball/fullcourt-roles";
import type {
  FullCourtLiveFrame,
  FullCourtPlayerState,
  FullCourtTeam,
} from "@/lib/world/basketball/fullcourt-types";
import type { BasketballLivePose } from "@/lib/world/basketball/kuroko-types";
import { softBox } from "@/lib/world/model-geometry";
import { animateArticulatedHooper, syncKurokoPairInto } from "@/lib/world/outdoors/basketball-hooper-anim";

const MAX_POOL_PLAYERS = 10;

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
  updateKurokoPair: (
    pose: BasketballLivePose | null,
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
  // Subtle athletic mesh weave
  ctx.fillStyle = isBlue ? "rgba(15, 23, 42, 0.045)" : "rgba(255, 255, 255, 0.045)";
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
  // Double-stripe neckline & hem trim
  ctx.fillStyle = isBlue ? "#1D4ED8" : "#F59E0B";
  ctx.fillRect(0, 0, w, 14);
  ctx.fillRect(0, h - 10, w, 10);
  ctx.fillStyle = isBlue ? "#F59E0B" : "#FDE047";
  ctx.fillRect(0, 14, w, 4);
  // Side panel piping
  ctx.fillStyle = isBlue ? "#1E40AF" : "#7F1D1D";
  ctx.fillRect(w * 0.21, 0, 16, h);
  ctx.fillRect(w * 0.73, 0, 16, h);
  ctx.fillStyle = isBlue ? "#F59E0B" : "#FDE047";
  ctx.fillRect(w * 0.21, 0, 3, h);
  ctx.fillRect(w * 0.73 + 13, 0, 3, h);
  // Chest wordmark + crisp outlined front/back jersey numbers
  const numStr = String(jersey);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 14px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillStyle = isBlue ? "#1E3A8A" : "#FEF08A";
  ctx.fillText(isBlue ? "OJT" : "PRO", w * 0.5, h * 0.28);
  ctx.font = "900 42px 'JetBrains Mono', monospace";
  for (const cx of [w * 0.5, w * 0.02, w * 0.98]) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = isBlue ? "#0F172A" : "#450A0A";
    ctx.strokeText(numStr, cx, h * 0.62);
    ctx.fillStyle = isBlue ? "#1D4ED8" : "#FDE047";
    ctx.fillText(numStr, cx, h * 0.62);
  }
}

function paintNameTagCanvas(
  canvas: HTMLCanvasElement, name: string, jersey: number, team: FullCourtTeam, isUser: boolean, iconSlot?: number, pos?: string,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isUser ? "rgba(14, 165, 233, 0.92)" : iconSlot ? "rgba(234, 179, 8, 0.9)" : "rgba(9, 13, 20, 0.78)";
  ctx.beginPath();
  ctx.roundRect(8, 12, w - 16, h - 24, 16);
  ctx.fill();
  ctx.strokeStyle = isUser ? "#FFFFFF" : iconSlot ? "#FEF08A" : team === "blue" ? "rgba(96,165,250,0.85)" : "rgba(248,113,113,0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = "800 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = iconSlot && !isUser ? "#090D16" : "#FFFFFF";
  const prefix = iconSlot && !isUser ? `[${iconSlot}] ` : pos ? `${pos} · ` : "";
  ctx.fillText(`${prefix}${name} #${jersey}`, w / 2, h / 2 + 1, w - 30);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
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
  const waistbandGeo = new three.CylinderGeometry(0.222, 0.222, 0.045, 14);
  const headGeo = new three.SphereGeometry(0.22, 16, 14);
  const earGeo = new three.SphereGeometry(0.036, 7, 6);
  const noseGeo = new three.BoxGeometry(0.026, 0.042, 0.032);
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
  const wristGeo = new three.CylinderGeometry(0.05, 0.049, 0.045, 10);
  const shoulderGeo = new three.SphereGeometry(0.068, 9, 8);
  const thighGeo = new three.CapsuleGeometry(0.066, 0.13, 4, 8);
  const shinGeo = new three.CapsuleGeometry(0.054, 0.13, 4, 8);
  const sockGeo = new three.CylinderGeometry(0.058, 0.055, 0.095, 10);
  const shoeGeo = softBox(three, 0.142, 0.09, 0.245, 0.028);
  const soleGeo = softBox(three, 0.148, 0.028, 0.255, 0.01);
  const starGeo = new three.OctahedronGeometry(0.048, 0);
  const ringGeo = new three.RingGeometry(0.42, 0.52, 28);
  const shadowGeo = new three.CircleGeometry(0.38, 18);
  const chevronGeo = new three.CircleGeometry(0.125, 3);
  const sharedGeos = [
    torsoGeo, collarGeo, shortsGeo, waistbandGeo, headGeo, earGeo, noseGeo, hairGeo, hairTuftGeo, headbandGeo,
    scleraGeo, pupilGeo, browGeo, mouthGeo, upperArmGeo, foreArmGeo, handGeo, sleeveGeo, wristGeo, shoulderGeo,
    thighGeo, shinGeo, sockGeo, shoeGeo, soleGeo, starGeo, ringGeo, shadowGeo, chevronGeo,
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
    const waistband = new three.Mesh(waistbandGeo, trimMat); waistband.position.y = 0.55;
    const headGroup = new three.Group();
    headGroup.position.set(0, 1.18, 0);
    const head = new three.Mesh(headGeo, skinMat); head.castShadow = true;
    const hair = new three.Mesh(hairGeo, hairMat); hair.position.set(0, 0.03, -0.018);
    const hairTuft = new three.Mesh(hairTuftGeo, hairMat); hairTuft.scale.set(1.15, 0.62, 1.1); hairTuft.position.set(0, 0.2, 0.03);
    const headband = new three.Mesh(headbandGeo, trimMat); headband.position.y = 0.06;
    const nose = new three.Mesh(noseGeo, skinMat); nose.position.set(0, -0.012, 0.214);
    headGroup.add(head, hair, hairTuft, headband, nose);

    for (const s of [-1, 1] as const) {
      const ear = new three.Mesh(earGeo, skinMat); ear.position.set(s * 0.215, 0, -0.01);
      const sclera = new three.Mesh(scleraGeo, scleraMat); sclera.scale.set(0.95, 1.12, 0.6); sclera.position.set(s * 0.072, 0.015, 0.198);
      const pupil = new three.Mesh(pupilGeo, eyeDarkMat); pupil.position.set(s * 0.072, 0.015, 0.215);
      const brow = new three.Mesh(browGeo, hairMat); brow.position.set(s * 0.072, 0.062, 0.205); brow.rotation.z = s * 0.16;
      headGroup.add(ear, sclera, pupil, brow);
    }
    const mouth = new three.Mesh(mouthGeo, eyeDarkMat); mouth.position.set(0, -0.065, 0.208);
    headGroup.add(mouth);
    body.add(torso, collar, shorts, waistband, headGroup);

    // Articulated 2-segment arms (shoulder -> elbow -> forearm + hand + shooter sleeve / wristband)
    const buildArm = (side: -1 | 1) => {
      const upper = new three.Group(); upper.position.set(side * 0.26, 0.91, 0);
      const sh = new three.Mesh(shoulderGeo, skinMat);
      const uM = new three.Mesh(upperArmGeo, skinMat); uM.position.y = -0.1;
      const fore = new three.Group(); fore.position.set(0, -0.2, 0);
      const fM = new three.Mesh(foreArmGeo, skinMat); fM.position.y = -0.1;
      const hand = new three.Mesh(handGeo, skinMat); hand.position.y = -0.2;
      fore.add(fM, hand);
      if (side === 1 && i % 2 === 0) {
        const sleeve = new three.Mesh(sleeveGeo, trimMat); sleeve.position.y = -0.09; fore.add(sleeve);
      } else if (side === -1 && i % 2 === 1) {
        const wrist = new three.Mesh(wristGeo, trimMat); wrist.position.y = -0.14; fore.add(wrist);
      }
      upper.add(sh, uM, fore);
      return { upper, fore };
    };
    const lArm = buildArm(-1);
    const rArm = buildArm(1);

    // Articulated 2-segment legs (hip -> knee -> shin + athletic crew sock + high-top sneaker)
    const buildLeg = (side: -1 | 1) => {
      const hip = new three.Group(); hip.position.set(side * 0.115, 0.39, 0);
      const tM = new three.Mesh(thighGeo, skinMat); tM.position.y = -0.1;
      const shin = new three.Group(); shin.position.set(0, -0.2, 0);
      const sM = new three.Mesh(shinGeo, skinMat); sM.position.y = -0.09;
      const sock = new three.Mesh(sockGeo, soleMat); sock.position.y = -0.11;
      const shoe = new three.Mesh(shoeGeo, shoeMat); shoe.position.set(0, -0.155, 0.036);
      const sole = new three.Mesh(soleGeo, soleMat); sole.position.set(0, -0.19, 0.038);
      shin.add(sM, sock, shoe, sole); hip.add(tM, shin);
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

  const kurokoScratch: [FullCourtPlayerState, FullCourtPlayerState] = [
    {
      id: "k-player", name: "You", jersey: 11, team: "blue", isBot: false, isUserControlled: true, isPassTarget: false,
      dx: 0, dz: 0, vx: 0, vz: 0, yaw: Math.PI, jumpY: 0, action: "dribble", actionProgress: 0, dribbleHand: 1,
      stamina: 100, isFatigued: false, streak: 0, skinHex: "#E8BE9E", hairHex: "#111827",
      points: 0, assists: 0, steals: 0, blocks: 0, rebounds: 0,
    },
    {
      id: "k-bot", name: "Rival", jersey: 7, team: "red", isBot: true, isUserControlled: false, isPassTarget: false,
      dx: 0, dz: -2, vx: 0, vz: 0, yaw: 0, jumpY: 0, action: "defend", actionProgress: 0, dribbleHand: 1,
      stamina: 100, isFatigued: false, streak: 0, skinHex: "#D6A17C", hairHex: "#0F172A",
      points: 0, assists: 0, steals: 0, blocks: 0, rebounds: 0,
    },
  ];

  function renderPlayers(
    players: readonly FullCourtPlayerState[],
    courtX: number,
    courtZ: number,
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    userContestLevel: number,
    hideUserRing = false,
  ): void {
    const posLerp = Math.min(1, dt * 18);
    for (let i = 0; i < MAX_POOL_PLAYERS; i += 1) {
      const rig = rigs[i]!;
      const p = players[i];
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
      const lKey = `${p.name}:${p.jersey}:${p.team}:${p.isUserControlled ? 1 : 0}:${p.iconSlot ?? 0}:${p.pos ?? ""}`;
      if (rig.cachedLabelKey !== lKey) {
        rig.cachedLabelKey = lKey;
        paintNameTagCanvas(rig.nameCanvas, p.name, p.jersey, p.team, p.isUserControlled, p.iconSlot, p.pos);
        rig.nameTex.needsUpdate = true;
      }
      const rSpec = getRoleSpec(p.pos);
      if (rig.prevJumpY > 0.14 && p.jumpY <= 0.02) rig.landSquash = 1;
      rig.prevJumpY = p.jumpY;
      if (rig.landSquash > 0) rig.landSquash = Math.max(0, rig.landSquash - dt * 5.8);
      const sq = reducedMotion ? 0 : rig.landSquash * 0.12;
      rig.body.scale.set(rSpec.shoulderScale * (1 + sq), rSpec.heightScale * (1 - sq * 1.15), rSpec.shoulderScale * (1 + sq));

      rig.ringGroup.visible = !(hideUserRing && p.isUserControlled);
      if (p.streak >= 2) {
        rig.ringMat.color.set("#F97316"); rig.ringMat.opacity = 0.95; rig.chevron.visible = p.isUserControlled;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1.08 : 1.08 + Math.sin(nowSec * 11) * 0.09);
      } else if (p.isUserControlled) {
        // Diegetic openness indicator: Emerald when wide open, Sky normal, Amber when tightly contested
        const openColor = userContestLevel < 0.16 ? "#22C55E" : userContestLevel > 0.58 ? "#F59E0B" : "#38BDF8";
        rig.ringMat.color.set(openColor); rig.ringMat.opacity = 0.92; rig.chevron.visible = true;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1 : 1 + Math.sin(nowSec * 6.5) * 0.06);
      } else if (p.isPassTarget) {
        rig.ringMat.color.set("#FACC15"); rig.ringMat.opacity = 0.9; rig.chevron.visible = false;
        rig.ringGroup.scale.setScalar(reducedMotion ? 1.06 : 1.04 + Math.sin(nowSec * 10) * 0.1);
      } else {
        rig.ringMat.color.set(p.team === "blue" ? "#FFFFFF" : "#EF4444"); rig.ringMat.opacity = 0.42;
        rig.chevron.visible = false; rig.ringGroup.scale.setScalar(1);
      }
      rig.nameSprite.position.y = 1.84 * rSpec.heightScale + p.jumpY;
      animateArticulatedHooper(rig, p, dt, nowSec, reducedMotion, !wasInit || reducedMotion);
    }
  }

  function update(frame: FullCourtLiveFrame | null, courtX: number, courtZ: number, nowSec: number, dt: number, reducedMotion: boolean): void {
    if (!frame || !frame.active) {
      for (let i = 0; i < MAX_POOL_PLAYERS; i += 1) { rigs[i]!.root.visible = false; rigs[i]!.initialized = false; }
      return;
    }
    renderPlayers(frame.players, courtX, courtZ, nowSec, dt, reducedMotion, frame.contestLevel);
  }

  function updateKurokoPair(pose: BasketballLivePose | null, courtX: number, courtZ: number, nowSec: number, dt: number, reducedMotion: boolean): void {
    if (!pose || !pose.active) {
      for (let i = 0; i < MAX_POOL_PLAYERS; i += 1) { rigs[i]!.root.visible = false; rigs[i]!.initialized = false; }
      return;
    }
    syncKurokoPairInto(pose, kurokoScratch);
    renderPlayers(kurokoScratch, courtX, courtZ, nowSec, dt, reducedMotion, pose.contestLevel, true);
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

  return { update, updateKurokoPair, dispose };
}
