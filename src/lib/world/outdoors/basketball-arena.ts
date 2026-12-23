import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import { ARC_CENTER_DZ, ARC_RADIUS, COURT_RIM_DZ } from "@/lib/world/basketball/kuroko-styles";
import type { BasketballLivePose, BasketballShotLaunch, KurokoShotKind } from "@/lib/world/basketball/kuroko-types";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import {
  ARENA_PAD_L, ARENA_PAD_W, buildArenaStadiumBowl, buildProArenaHoop,
  createArenaShotClockTexture, createProArenaCourtTexture,
} from "@/lib/world/outdoors/basketball-arena-props";
import { buildBasketballCourtFx, createBasketballTexture } from "@/lib/world/outdoors/district-basketball-fx";
import { buildBasketballTeamPool } from "@/lib/world/outdoors/district-basketball-team";
import type { getSkyPalette } from "@/lib/world/sky";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface BuiltBasketballArena {
  root: THREE.Group;
  syncBasketballMode: (pose: BasketballLivePose | null) => void;
  syncFullCourtFrame: (frame: FullCourtLiveFrame | null) => void;
  launchKurokoShot: (shot: BasketballShotLaunch) => void;
  animate: (nowSec: number, dt: number, reducedMotion: boolean, quality: WorldGraphicsQuality) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  applySky: (sky: ReturnType<typeof getSkyPalette>) => void;
  dispose: () => void;
}

function stepRimAndNet(
  rimPivot: THREE.Group, net: THREE.Mesh, flexT: number, flexPow: number, netT: number, dt: number,
): [number, number] {
  let nf = flexT;
  if (nf > 0) {
    nf = Math.max(0, nf - dt);
    rimPivot.rotation.x = Math.sin(nf * 30) * 0.34 * flexPow * (nf / 0.55);
  } else if (rimPivot.rotation.x !== 0) {
    rimPivot.rotation.x = 0;
  }
  let nn = netT;
  if (nn > 0) {
    nn = Math.max(0, nn - dt);
    const wave = Math.sin(nn * 28) * (nn / 0.52);
    net.scale.set(1 + wave * 0.3, 1 - Math.abs(wave) * 0.2, 1 + wave * 0.3);
  } else if (net.scale.x !== 1) {
    net.scale.set(1, 1, 1);
  }
  return [nf, nn];
}

/**
 * Dedicated full-scale Pro Basketball Arena mounted at world origin (0, 0, 0),
 * mirroring Karting GP's isolated arena architecture:
 * - 14.0m × 22.8m playable maple hardwood (18.4m × 27.2m apron)
 * - Regulation 3.05m hoops at z = ±9.85m
 * - Merged stadium bowl, Jumbotron, LED ribbons, and instanced cheering crowd
 */
export function buildFullScaleBasketballArena(
  three: typeof THREE,
  quality: WorldGraphicsQuality,
  anisotropy: number,
): BuiltBasketballArena {
  const root = new three.Group();

  // 1. Pro Varnished Maple Hardwood Floor (18.4m × 27.6m apron, 1:1 with physics!)
  const courtTex = createProArenaCourtTexture(three, anisotropy);
  const concreteMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const floorMat = new three.MeshStandardMaterial({
    map: courtTex,
    roughness: quality === "high" ? 0.34 : 0.55,
    metalness: 0.04,
  });
  const courtPad = new three.Mesh(new three.BoxGeometry(ARENA_PAD_W, 0.04, ARENA_PAD_L), [
    concreteMat, concreteMat, floorMat, concreteMat, concreteMat, concreteMat,
  ]);
  courtPad.position.set(0, 0.02, 0);
  courtPad.receiveShadow = true;
  root.add(courtPad);

  // 2. Regulation North & South Championship Hoops (placed behind ±12.0m baseline -> rim centers at z = ±10.85, y = 3.05!)
  const boardMat = new three.MeshStandardMaterial({
    color: "#F8FAFC", transparent: true, opacity: 0.58, roughness: 0.08, metalness: 0.2,
  });
  const rimMat = new three.MeshStandardMaterial({ color: "#F97316", roughness: 0.3, metalness: 0.5 });
  const netMat = new three.MeshBasicMaterial({ color: "#FFFDF9", wireframe: true });
  const shotClockTex = createArenaShotClockTexture(three, anisotropy);
  const shotClockMat = new three.MeshStandardMaterial({
    map: shotClockTex, emissive: "#EF4444", emissiveMap: shotClockTex, emissiveIntensity: 0.58, roughness: 0.28,
  });

  const northHoop = buildProArenaHoop(three, "#1D4ED8", boardMat, rimMat, netMat, shotClockMat);
  northHoop.group.position.set(0, 0, -11.85);
  root.add(northHoop.group);
  northHoop.group.updateMatrixWorld(true);
  optimizeStaticSubtree(three, northHoop.group, {
    liveRoots: new Set<THREE.Object3D>([northHoop.rimPivot]),
    disposeReplaced: false,
  });

  const southHoop = buildProArenaHoop(three, "#DC2626", boardMat, rimMat, netMat, shotClockMat);
  southHoop.group.position.set(0, 0, 11.85);
  southHoop.group.rotation.y = Math.PI;
  root.add(southHoop.group);
  southHoop.group.updateMatrixWorld(true);
  optimizeStaticSubtree(three, southHoop.group, {
    liveRoots: new Set<THREE.Object3D>([southHoop.rimPivot]),
    disposeReplaced: false,
  });

  // 3. Stadium Bowl, LED Ribbons, Benches, Jumbotron & Instanced Crowd
  const crowd = buildArenaStadiumBowl(three, root, quality, anisotropy);

  // 4. Pebbled NBA Basketball Mesh + FX Trails + Articulated Team Pool
  const ballTex = createBasketballTexture(three);
  const ballMat = new three.MeshStandardMaterial({
    map: ballTex, roughness: 0.52, transparent: true, opacity: 1,
    emissive: "#000000", emissiveIntensity: 0,
  });
  const basketball = new three.Mesh(new three.SphereGeometry(0.16, 18, 14), ballMat);
  basketball.position.set(0, 0.16, 0);
  basketball.castShadow = true;
  root.add(basketball);

  const fx = buildBasketballCourtFx(three, root, 0, 0, ARC_CENTER_DZ, ARC_RADIUS);
  const teamPool = buildBasketballTeamPool(three, root);

  const rimWorldX = 0;
  const rimWorldY = 3.05;
  const rimWorldZ = COURT_RIM_DZ;

  let activePose: BasketballLivePose | null = null;
  let activeFullCourt: FullCourtLiveFrame | null = null;
  let lastNorthRimSeq = 0;
  let lastSouthRimSeq = 0;
  let shotActive = false;
  let shotAge = 0;
  let shotStartX = 0;
  let shotStartZ = 0;
  let shotReboundX = 0;
  let shotReboundZ = 0;
  let shotMade = true;
  let shotBlocked = false;
  let shotKind: KurokoShotKind = "standard";
  let shotTrailHex = "#38BDF8";
  let shotInZone = false;
  let shotPerfect = false;
  let shotBankShot = false;
  let shotRimRattle = false;
  let trailAcc = 0;
  let northFlexT = 0;
  let northFlexPow = 0;
  let northNetT = 0;
  let southFlexT = 0;
  let southFlexPow = 0;
  let southNetT = 0;
  let cheerEnergy = 0;

  function syncBasketballMode(pose: BasketballLivePose | null) {
    activePose = pose;
    if (!pose) {
      shotActive = false;
      ballMat.opacity = 1;
      ballMat.emissiveIntensity = 0;
    }
  }

  let lastShotClockInt = 24;
  function updateLiveShotClock(sec: number) {
    const val = Math.max(0, Math.min(24, Math.ceil(sec)));
    if (val === lastShotClockInt) return;
    lastShotClockInt = val;
    const canvas = shotClockTex.image as HTMLCanvasElement | undefined;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#090D16";
    ctx.fillRect(0, 0, 128, 80);
    ctx.strokeStyle = val <= 5 ? "#EF4444" : "#334155";
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 122, 74);
    ctx.fillStyle = val <= 5 ? "#FCA5A5" : "#EF4444";
    ctx.font = "900 48px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(val).padStart(2, "0"), 64, 44);
    shotClockTex.needsUpdate = true;
  }

  function syncFullCourtFrame(frame: FullCourtLiveFrame | null) {
    activeFullCourt = frame;
    if (!frame || !frame.active) {
      lastNorthRimSeq = 0;
      lastSouthRimSeq = 0;
      ballMat.opacity = 1;
      ballMat.emissiveIntensity = 0;
      fx.clearTrail();
      return;
    }
    updateLiveShotClock(frame.shotClockSec);
    if (frame.northRimSeq > lastNorthRimSeq) {
      lastNorthRimSeq = frame.northRimSeq;
      northFlexT = 0.55;
      northFlexPow = Math.max(0.28, frame.northRimPower);
      northNetT = 0.52;
      if (frame.northRimPower >= 0.35) cheerEnergy = Math.min(1, cheerEnergy + frame.northRimPower * 0.9);
    }
    if (frame.southRimSeq > lastSouthRimSeq) {
      lastSouthRimSeq = frame.southRimSeq;
      southFlexT = 0.55;
      southFlexPow = Math.max(0.28, frame.southRimPower);
      southNetT = 0.52;
      if (frame.southRimPower >= 0.35) cheerEnergy = Math.min(1, cheerEnergy + frame.southRimPower * 0.9);
    }
  }

  function launchKurokoShot(shot: BasketballShotLaunch) {
    shotKind = shot.shotKind;
    shotMade = shot.made;
    shotBlocked = shot.blocked;
    shotInZone = shot.inZone;
    shotPerfect = shot.perfect;
    shotBankShot = Boolean(shot.bankShot);
    shotRimRattle = Boolean(shot.rimRattle);
    shotTrailHex = shot.trailHex;
    shotStartX = shot.fromDx;
    shotStartZ = shot.fromDz;
    shotReboundX = shot.reboundDx;
    shotReboundZ = shot.reboundDz;
    shotAge = 0;
    trailAcc = 0;
    shotActive = true;
    fx.clearTrail();
    ballMat.emissive.set(shot.accentHex);
    ballMat.emissiveIntensity = shot.inZone ? 0.65 : shot.perfect ? 0.34 : 0.08;
    if (shot.made && (shot.shotKind === "meteor-jam" || shot.perfect || shot.inZone)) {
      cheerEnergy = 1;
    }
  }

  function animate(nowSec: number, dt: number, reducedMotion: boolean, q: WorldGraphicsQuality) {
    const potato = isPotatoQuality(q);
    const trailStep = q === "eco" ? 0.05 : 0.022;
    const fxReduced = reducedMotion || potato;

    cheerEnergy = Math.max(0, cheerEnergy - dt * 0.45);
    crowd.update(nowSec, cheerEnergy, q, reducedMotion);

    [northFlexT, northNetT] = stepRimAndNet(northHoop.rimPivot, northHoop.net, northFlexT, northFlexPow, northNetT, dt);
    [southFlexT, southNetT] = stepRimAndNet(southHoop.rimPivot, southHoop.net, southFlexT, southFlexPow, southNetT, dt);

    if (activeFullCourt?.active) {
      const b = activeFullCourt.ball;
      const bx = b.x;
      const by = Math.max(0.16, b.y);
      const bz = b.z;
      ballMat.opacity = 1;
      basketball.position.set(bx, by, bz);
      const bounceSq = !reducedMotion && by < 0.24 && (b.kind === "held" || b.kind === "loose") ? (0.24 - by) / 0.08 : 0;
      basketball.scale.set(1 + bounceSq * 0.16, 1 - bounceSq * 0.22, 1 + bounceSq * 0.16);
      if (b.kind === "shot") {
        const hi = b.shotPerfect || b.shotKind === "dunk" || b.shotKind === "three" || b.shotKind === "fadeaway";
        const hex = b.shotKind === "dunk" ? "#FACC15" : b.shotPerfect ? "#38BDF8" : "#F59E0B";
        ballMat.emissive.set(hex);
        ballMat.emissiveIntensity = potato ? 0 : hi ? 0.38 : 0.08;
        basketball.rotation.x -= dt * 16;
        if (!fxReduced && hi) {
          trailAcc += dt;
          if (trailAcc >= trailStep) {
            trailAcc = 0;
            fx.pushTrailPoint(bx, by, bz, hex, b.shotKind === "dunk");
          }
        }
      } else if (b.kind === "pass") {
        ballMat.emissive.set("#38BDF8");
        ballMat.emissiveIntensity = potato ? 0 : 0.24;
        basketball.rotation.x -= dt * 19;
        if (!fxReduced) {
          trailAcc += dt;
          if (trailAcc >= trailStep) {
            trailAcc = 0;
            fx.pushTrailPoint(bx, by, bz, "#38BDF8", false);
          }
        }
      } else if (b.kind === "loose") {
        ballMat.emissive.set("#FACC15");
        ballMat.emissiveIntensity = potato ? 0 : 0.16;
        basketball.rotation.x += dt * 11;
      } else {
        ballMat.emissiveIntensity = potato ? 0 : 0.04;
        basketball.rotation.x += dt * 8;
      }
      teamPool.update(activeFullCourt, 0, 0, nowSec, dt, fxReduced);
      fx.updateFx(nowSec, dt, fxReduced, null, 0, 0);
      return;
    }

    if (activePose?.active) {
      teamPool.updateKurokoPair(activePose, 0, 0, nowSec, dt, fxReduced);
    } else {
      teamPool.update(null, 0, 0, nowSec, dt, reducedMotion);
    }

    if (shotActive) {
      shotAge += dt;
      const flightDur = shotBlocked ? 0.22 : shotKind === "high-arc" ? 1.15 : shotKind === "meteor-jam" ? 0.64 : shotKind === "emperor" ? 0.64 : 0.76;
      const dropDur = shotMade ? (shotKind === "meteor-jam" ? 0.34 : 0.4) : 0.01;
      if (shotAge <= flightDur) {
        const t = shotAge / flightDur;
        let bx = shotStartX + ((shotBlocked ? shotReboundX : rimWorldX) - shotStartX) * t;
        let bz = shotStartZ + ((shotBlocked ? shotReboundZ : rimWorldZ) - shotStartZ) * t;
        let by: number;
        if (shotBlocked) by = 1.9 + Math.sin(t * Math.PI) * 0.75;
        else if (shotKind === "high-arc") by = 1.4 + (rimWorldY - 1.4) * t + Math.sin(t * Math.PI) * 5.6;
        else if (shotKind === "meteor-jam") {
          by = 1.3 + Math.pow(Math.sin(t * Math.PI * 0.85), 0.72) * 2.55 + (rimWorldY - 1.3) * t * 0.44;
          if (t > 0.82) by = rimWorldY + (1 - (t - 0.82) / 0.18) * 0.72;
        } else if (shotKind === "formless") {
          bx += Math.sin(t * Math.PI) * 0.95 * (shotStartX >= rimWorldX ? 1 : -1);
          by = 1.35 + (rimWorldY - 1.35) * t + Math.sin(t * Math.PI) * 2.45;
        } else {
          by = 1.35 + (rimWorldY - 1.35) * t + Math.sin(t * Math.PI) * (shotKind === "emperor" ? 1.75 : 2.18);
        }
        if (shotBankShot && !shotBlocked && t > 0.65 && t < 0.94) {
          const bt = Math.sin(((t - 0.65) / 0.29) * Math.PI);
          bz -= 0.34 * bt; by += 0.32 * bt;
        } else if (shotRimRattle && !shotBlocked && t > 0.84) {
          const rt = (t - 0.84) / 0.16;
          by += Math.abs(Math.sin(rt * Math.PI * 2)) * 0.28; bx += Math.sin(rt * Math.PI * 2) * 0.14;
        }
        ballMat.opacity = shotKind === "phantom" && !shotBlocked ? 1 - Math.sin(t * Math.PI) * 0.86 : 1;
        basketball.scale.set(1, 1, 1);
        basketball.position.set(bx, by, bz);
        basketball.rotation.x -= dt * (shotKind === "formless" ? 20 : 14);
        basketball.rotation.z += dt * (shotKind === "formless" ? 12 : 0);
        if (!fxReduced && (shotInZone || shotPerfect || shotKind !== "standard")) {
          trailAcc += dt;
          if (trailAcc >= trailStep) {
            trailAcc = 0;
            fx.pushTrailPoint(bx, by, bz, shotTrailHex, shotInZone);
          }
        }
      } else if (shotMade && shotAge <= flightDur + dropDur) {
        const td = (shotAge - flightDur) / dropDur;
        if (shotAge - dt <= flightDur) {
          ballMat.opacity = 1;
          northNetT = 0.52;
          northFlexT = shotKind === "meteor-jam" ? 0.55 : 0.28;
          northFlexPow = shotKind === "meteor-jam" ? 1 : 0.32;
        }
        basketball.position.set(rimWorldX, Math.max(0.16, rimWorldY - td * td * (rimWorldY - 0.16)), rimWorldZ + 0.12 * td);
      } else {
        if (!shotMade && !shotBlocked) {
          northFlexT = 0.35;
          northFlexPow = 0.58;
        }
        shotActive = false;
        ballMat.opacity = 1;
        ballMat.emissiveIntensity = activePose?.inZone ? 0.42 : 0;
      }
    } else if (activePose?.active) {
      if (activePose.looseBallActive) {
        ballMat.opacity = 1;
        ballMat.emissive.set("#FACC15");
        ballMat.emissiveIntensity = 0.22;
        basketball.position.set(activePose.looseBallDx, activePose.looseBallY, activePose.looseBallDz);
        basketball.rotation.x += dt * 11;
      } else {
        const botOwns = activePose.possession === "bot" || activePose.possession === "check-bot";
        const ownerX = botOwns ? activePose.botDx : activePose.playerDx;
        const ownerZ = botOwns ? activePose.botDz : activePose.playerDz;
        const yaw = botOwns ? activePose.botYaw : activePose.facingYaw;
        const hand = botOwns ? activePose.botDribbleHand : activePose.dribbleHand;
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);
        ballMat.opacity = !botOwns && activePose.isVanishing ? 0.2 : 1;
        ballMat.emissive.set(botOwns ? "#EF4444" : activePose.accentHex);
        ballMat.emissiveIntensity = (botOwns ? activePose.botInZone : activePose.inZone) ? 0.52 : 0.08;
        const isCharging = botOwns ? activePose.botPhase === "charge" : activePose.phase === "charge" || activePose.phase === "pump-fake";
        const isCrossing = botOwns ? activePose.botPhase === "crossover" : activePose.phase === "crossover";
        if (isCharging) {
          const lift = botOwns
            ? 0.96 + activePose.botActionProgress * 0.62
            : activePose.phase === "pump-fake"
              ? 0.96 + Math.sin(activePose.actionProgress * Math.PI) * 0.52
              : 0.96 + activePose.chargeRatio * 0.68;
          basketball.position.set(ownerX + fwdX * 0.26, lift, ownerZ + fwdZ * 0.26);
        } else if (isCrossing) {
          const p = botOwns ? activePose.botActionProgress : activePose.crossoverProgress;
          const side = (1 - p * 2) * 0.44 * -(botOwns ? activePose.botDribbleHand : activePose.crossoverDir);
          basketball.position.set(ownerX + rightX * side + fwdX * 0.34, 0.18 + Math.abs(Math.sin(p * Math.PI)) * 0.38, ownerZ + rightZ * side + fwdZ * 0.34);
          basketball.rotation.x += dt * 15;
        } else {
          const sp = botOwns ? Math.min(1.2, Math.hypot(activePose.botVx, activePose.botVz) / 3.8) : activePose.speedRatio;
          const bounce = reducedMotion ? 0.45 : Math.abs(Math.sin(nowSec * (((botOwns ? activePose.botInZone : activePose.inZone) ? 11.8 : 8.2) + sp * 5)));
          const lead = 0.22 + sp * 0.16;
          const byDrib = 0.16 + bounce * 0.66;
          const sq = !reducedMotion && bounce < 0.14 ? (0.14 - bounce) / 0.14 : 0;
          basketball.scale.set(1 + sq * 0.16, 1 - sq * 0.22, 1 + sq * 0.16);
          basketball.position.set(ownerX + rightX * (0.34 * hand) + fwdX * lead, byDrib, ownerZ + rightZ * (0.34 * hand) + fwdZ * lead);
          basketball.rotation.x += dt * (4 + sp * 9);
        }
      }
    }
    fx.updateFx(nowSec, dt, fxReduced, activePose, 0, 0, true);
  }

  function setQuality(q: WorldGraphicsQuality) {
    floorMat.roughness = q === "high" ? 0.34 : 0.55;
    crowd.setQuality(q);
  }

  function applySky(_sky: ReturnType<typeof getSkyPalette>) {
    // Indoor arena keeps crisp controlled championship lighting regardless of outdoor weather
  }

  function dispose() {
    teamPool.dispose();
    disposeObject3DTree(three, root);
    courtTex.dispose();
    shotClockTex.dispose();
    ballTex.dispose();
  }

  return {
    root,
    syncBasketballMode,
    syncFullCourtFrame,
    launchKurokoShot,
    animate,
    setQuality,
    applySky,
    dispose,
  };
}
