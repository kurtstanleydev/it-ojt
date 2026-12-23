import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import { enableInstancedFrustumCulling } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface ProArenaHoopRig {
  group: THREE.Group;
  rimPivot: THREE.Group;
  net: THREE.Mesh;
}

export interface ArenaCrowdHandles {
  update: (nowSec: number, cheerEnergy: number, quality: WorldGraphicsQuality, reducedMotion: boolean) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
}

function createLedRibbonTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 1024, 96, (ctx) => {
    ctx.fillStyle = "#090E1A";
    ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = "#1D4ED8";
    ctx.fillRect(0, 0, 1024, 10);
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(0, 86, 1024, 10);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "900 34px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OJT CHAMPS ARENA   ·   PRO COURT LIVE   ·   GAME NIGHT", 512, 49, 980);
  }, { anisotropy });
}

function createJumbotronTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 512, 256, (ctx) => {
    ctx.fillStyle = "#070B14";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = "#1E3A8A";
    ctx.fillRect(16, 16, 480, 56);
    ctx.fillStyle = "#FACC15";
    ctx.font = "900 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OJT CHAMPS ARENA", 256, 44, 460);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "900 44px 'JetBrains Mono', monospace";
    ctx.fillText("BLUE", 128, 138);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "900 34px 'JetBrains Mono', monospace";
    ctx.fillText("VS", 256, 138);
    ctx.fillStyle = "#F87171";
    ctx.font = "900 44px 'JetBrains Mono', monospace";
    ctx.fillText("RED", 384, 138);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 22px 'JetBrains Mono', monospace";
    ctx.fillText("PRO FULL-COURT · LIVE", 256, 208);
  }, { anisotropy });
}

export function createArenaShotClockTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 80, (ctx) => {
    ctx.fillStyle = "#090D16";
    ctx.fillRect(0, 0, 128, 80);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 122, 74);
    ctx.fillStyle = "#EF4444";
    ctx.font = "900 48px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("24", 64, 44);
  }, { anisotropy });
}

/**
 * Full-scale regulation hydraulic hoop (3.05m rim height).
 * Placed at z = ±10.85 so rim center aligns cleanly at z = ±9.85 (1.0m boom overhang).
 */
export function buildProArenaHoop(
  three: typeof THREE,
  padColor: string,
  boardMat: THREE.Material,
  rimMat: THREE.Material,
  netMat: THREE.Material,
  shotClockMat: THREE.Material,
): ProArenaHoopRig {
  const group = new three.Group();
  const darkIron = new three.MeshLambertMaterial({ color: "#1E293B" });
  const padMat = new three.MeshLambertMaterial({ color: padColor });
  const whiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const ledEdgeMat = new three.MeshBasicMaterial({ color: "#EF4444" });

  // Heavy hydraulic base & angled stanchion arm
  const basePlinth = new three.Mesh(softBox(three, 1.02, 0.72, 1.48, 0.06), padMat);
  basePlinth.position.set(0, 0.36, -0.42);
  basePlinth.castShadow = true;

  const mast = new three.Mesh(softBox(three, 0.28, 3.15, 0.3, 0.03), darkIron);
  mast.position.set(0, 1.88, -0.2);
  mast.castShadow = true;

  const mastPad = new three.Mesh(softBox(three, 0.44, 1.65, 0.42, 0.06), padMat);
  mastPad.position.set(0, 1.05, -0.04);

  const boom = new three.Mesh(softBox(three, 0.22, 0.22, 1.12, 0.025), darkIron);
  boom.position.set(0, 3.34, 0.26);
  boom.rotation.x = 0.12;

  const brace = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 1.24, 8), darkIron);
  brace.position.set(0, 2.76, 0.22);
  brace.rotation.x = -0.64;

  // Regulation 1.82m × 1.08m Tempered Glass Backboard + LED border + Shooter's Square
  const bz = 0.72;
  const by = 3.44;
  const backboard = new three.Mesh(new three.BoxGeometry(1.82, 1.08, 0.05), boardMat);
  backboard.position.set(0, by, bz);

  const fTop = new three.Mesh(new three.BoxGeometry(1.88, 0.06, 0.08), whiteMat);
  fTop.position.set(0, by + 0.54, bz);
  const fBot = new three.Mesh(new three.BoxGeometry(1.88, 0.08, 0.09), padMat);
  fBot.position.set(0, by - 0.54, bz);
  const fSideGeo = new three.BoxGeometry(0.06, 1.08, 0.08);
  const fL = new three.Mesh(fSideGeo, whiteMat); fL.position.set(-0.91, by, bz);
  const fR = new three.Mesh(fSideGeo, whiteMat); fR.position.set(0.91, by, bz);

  const ledTop = new three.Mesh(new three.BoxGeometry(1.76, 0.022, 0.02), ledEdgeMat);
  ledTop.position.set(0, by + 0.5, bz + 0.032);

  // Shooter's box behind rim
  const sqTop = new three.Mesh(new three.BoxGeometry(0.58, 0.038, 0.015), whiteMat);
  sqTop.position.set(0, 3.44, bz + 0.03);
  const sqBot = new three.Mesh(new three.BoxGeometry(0.58, 0.038, 0.015), whiteMat);
  sqBot.position.set(0, 3.01, bz + 0.03);
  const sqSideGeo = new three.BoxGeometry(0.038, 0.44, 0.015);
  const sqL = new three.Mesh(sqSideGeo, whiteMat); sqL.position.set(-0.27, 3.225, bz + 0.03);
  const sqR = new three.Mesh(sqSideGeo, whiteMat); sqR.position.set(0.27, 3.225, bz + 0.03);

  // Overhead 24-second Shot Clock Housing
  const clockPost = new three.Mesh(new three.BoxGeometry(0.1, 0.26, 0.1), darkIron);
  clockPost.position.set(0, by + 0.68, bz - 0.04);
  const clockBox = new three.Mesh(softBox(three, 0.64, 0.4, 0.22, 0.03), darkIron);
  clockBox.position.set(0, by + 0.96, bz - 0.04);
  const clockFace = new three.Mesh(new three.PlaneGeometry(0.54, 0.32), shotClockMat);
  clockFace.position.set(0, by + 0.96, bz + 0.075);

  group.add(
    basePlinth, mast, mastPad, boom, brace, backboard,
    fTop, fBot, fL, fR, ledTop, sqTop, sqBot, sqL, sqR,
    clockPost, clockBox, clockFace,
  );

  // Breakaway Rim + Net (rim center at local y = 3.05, z = 1.0)
  const rimPivot = new three.Group();
  rimPivot.position.set(0, 3.05, bz + 0.04);
  const flange = new three.Mesh(new three.BoxGeometry(0.16, 0.12, 0.07), rimMat);
  flange.position.set(0, -0.02, 0.01);
  const rim = new three.Mesh(new three.TorusGeometry(0.24, 0.025, 10, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0, 0.24);
  const net = new three.Mesh(new three.CylinderGeometry(0.23, 0.135, 0.46, 14, 4, true), netMat);
  net.position.set(0, -0.23, 0.24);
  rimPivot.add(flange, rim, net);
  group.add(rimPivot);

  optimizeStaticSubtree(three, group, {
    liveRoots: new Set<THREE.Object3D>([rimPivot]),
    disposeReplaced: false,
  });

  return { group, rimPivot, net };
}

/**
 * Builds the full indoor/open-bowl Pro Championship Arena surrounding the hardwood:
 * - Arena concrete concourse
 * - Glowing courtside LED sponsor ribbons
 * - 4-sided tiered spectator stands (merged via optimizeStaticSubtree)
 * - Sideline team benches + scorer's table
 * - Overhead steel trusses + 4-sided center-hung Jumbotron + stadium lights
 * - InstancedMesh animated crowd (tier-scaled: 0 on potato/eco, 64 balanced, 120 high)
 */
export function buildArenaStadiumBowl(
  three: typeof THREE,
  root: THREE.Group,
  quality: WorldGraphicsQuality,
  anisotropy: number,
): ArenaCrowdHandles {
  const staticBowl = new three.Group();
  const concourseMat = new three.MeshLambertMaterial({ color: "#151923" });
  const riserMat = new three.MeshLambertMaterial({ color: "#1E2534" });
  const seatRowMat = new three.MeshLambertMaterial({ color: "#1D4ED8" });
  const seatAltMat = new three.MeshLambertMaterial({ color: "#991B1B" });
  const steelMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const railMat = new three.MeshLambertMaterial({ color: "#475569" });
  const benchMat = new three.MeshLambertMaterial({ color: "#334155" });
  const lampGlowMat = new three.MeshBasicMaterial({ color: "#FFFDF5" });

  // Concourse floor surround
  const concourse = new three.Mesh(new three.PlaneGeometry(66, 76), concourseMat);
  concourse.rotation.x = -Math.PI / 2;
  concourse.position.y = -0.02;
  concourse.receiveShadow = true;
  staticBowl.add(concourse);

  // Courtside LED Sponsor Ribbons (East, West, North, South)
  const ribbonTex = createLedRibbonTexture(three, anisotropy);
  const ribbonMat = new three.MeshBasicMaterial({ map: ribbonTex });
  const sideRibbonGeo = new three.BoxGeometry(0.18, 0.88, 25.6);
  const westRibbon = new three.Mesh(sideRibbonGeo, ribbonMat);
  westRibbon.position.set(-10.1, 0.44, 0);
  const eastRibbon = new three.Mesh(sideRibbonGeo, ribbonMat);
  eastRibbon.position.set(10.1, 0.44, 0);
  const endRibbonGeo = new three.BoxGeometry(19.2, 0.88, 0.18);
  const northRibbon = new three.Mesh(endRibbonGeo, ribbonMat);
  northRibbon.position.set(0, 0.44, -14.5);
  const southRibbon = new three.Mesh(endRibbonGeo, ribbonMat);
  southRibbon.position.set(0, 0.44, 14.5);
  staticBowl.add(westRibbon, eastRibbon, northRibbon, southRibbon);

  // Midcourt Scorer's Table & Team Benches (West Sideline, x = -9.2)
  const scorerTable = new three.Mesh(softBox(three, 0.9, 0.84, 5.2, 0.04), steelMat);
  scorerTable.position.set(-9.1, 0.42, 0);
  staticBowl.add(scorerTable);
  for (const bz of [-6.4, 6.4]) {
    const bench = new three.Mesh(softBox(three, 0.72, 0.46, 5.8, 0.03), benchMat);
    bench.position.set(-9.25, 0.23, bz);
    const back = new three.Mesh(softBox(three, 0.12, 0.48, 5.8, 0.02), bz < 0 ? seatRowMat : seatAltMat);
    back.position.set(-9.55, 0.62, bz);
    staticBowl.add(bench, back);
  }

  // 4-Sided Tiered Stadium Seating Risers (5 tiers on East/West, 4 tiers on North/South)
  const crowdSlots: Array<{ x: number; y: number; z: number; color: string; phase: number }> = [];
  const crowdPalette = ["#38BDF8", "#F87171", "#FACC15", "#F8FAFC", "#A78BFA", "#34D399"];

  for (const side of [-1, 1] as const) {
    for (let tier = 0; tier < 5; tier += 1) {
      const dist = 11.4 + tier * 1.45;
      const h = 0.72 + tier * 0.68;
      const step = new three.Mesh(new three.BoxGeometry(1.4, h, 31.6), riserMat);
      step.position.set(side * dist, h * 0.5, 0);
      const seats = new three.Mesh(new three.BoxGeometry(0.68, 0.24, 30.8), tier % 2 === 0 ? seatRowMat : seatAltMat);
      seats.position.set(side * (dist - 0.18), h + 0.12, 0);
      staticBowl.add(step, seats);

      for (let z = -12.6; z <= 12.6; z += 2.8) {
        crowdSlots.push({
          x: side * (dist - 0.18),
          y: h + 0.52,
          z: z + ((tier * 7) % 3) * 0.3,
          color: crowdPalette[(crowdSlots.length + tier) % crowdPalette.length]!,
          phase: crowdSlots.length * 0.73,
        });
      }
    }
    // Outer Arena Wall
    const wall = new three.Mesh(new three.BoxGeometry(0.6, 11.5, 44), steelMat);
    wall.position.set(side * 19.6, 5.75, 0);
    staticBowl.add(wall);
  }

  for (const end of [-1, 1] as const) {
    for (let tier = 0; tier < 4; tier += 1) {
      const dist = 15.6 + tier * 1.45;
      const h = 0.72 + tier * 0.68;
      const step = new three.Mesh(new three.BoxGeometry(22.4, h, 1.4), riserMat);
      step.position.set(0, h * 0.5, end * dist);
      const seats = new three.Mesh(new three.BoxGeometry(21.6, 0.24, 0.68), end < 0 ? seatRowMat : seatAltMat);
      seats.position.set(0, h + 0.12, end * (dist - 0.18));
      staticBowl.add(step, seats);

      for (let x = -8.4; x <= 8.4; x += 3.36) {
        crowdSlots.push({
          x,
          y: h + 0.52,
          z: end * (dist - 0.18),
          color: crowdPalette[(crowdSlots.length + tier) % crowdPalette.length]!,
          phase: crowdSlots.length * 0.61,
        });
      }
    }
    const wall = new three.Mesh(new three.BoxGeometry(40, 11.5, 0.6), steelMat);
    wall.position.set(0, 5.75, end * 22.4);
    staticBowl.add(wall);
  }

  // Overhead Roof Trusses + Stadium Spotlight Pods
  for (const tz of [-11.5, 0, 11.5]) {
    const truss = new three.Mesh(new three.BoxGeometry(38.5, 0.42, 0.42), railMat);
    truss.position.set(0, 11.4, tz);
    staticBowl.add(truss);
    for (const lx of [-8.5, 0, 8.5]) {
      const pod = new three.Mesh(new three.BoxGeometry(1.5, 0.16, 0.65), lampGlowMat);
      pod.position.set(lx, 11.12, tz);
      staticBowl.add(pod);
    }
  }

  // Hanging 4-Sided Center-Hung Jumbotron (y = 9.4m — well above high-arc shots!)
  const jumboTex = createJumbotronTexture(three, anisotropy);
  const jumboScreenMat = new three.MeshBasicMaterial({ map: jumboTex });
  const jumboCore = new three.Mesh(softBox(three, 4.6, 2.3, 4.6, 0.12), steelMat);
  jumboCore.position.set(0, 9.4, 0);
  staticBowl.add(jumboCore);
  for (let side = 0; side < 4; side += 1) {
    const a = (side * Math.PI) / 2;
    const screen = new three.Mesh(new three.PlaneGeometry(4.1, 1.95), jumboScreenMat);
    screen.position.set(Math.sin(a) * 2.32, 9.4, Math.cos(a) * 2.32);
    screen.rotation.y = a;
    staticBowl.add(screen);
  }

  root.add(staticBowl);
  optimizeStaticSubtree(three, staticBowl, { disposeReplaced: false });

  // InstancedMesh Cheering Crowd (1 draw call, zero-GC wave animation!)
  const maxCrowd = Math.min(120, crowdSlots.length);
  const crowdGeo = new three.CapsuleGeometry(0.18, 0.36, 4, 6);
  const crowdMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const crowdInst = new three.InstancedMesh(crowdGeo, crowdMat, maxCrowd);
  const dummy = new three.Object3D();
  const cColor = new three.Color();
  for (let i = 0; i < maxCrowd; i += 1) {
    const sl = crowdSlots[i]!;
    dummy.position.set(sl.x, sl.y, sl.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    crowdInst.setMatrixAt(i, dummy.matrix);
    cColor.set(sl.color);
    crowdInst.setColorAt(i, cColor);
  }
  crowdInst.instanceMatrix.needsUpdate = true;
  if (crowdInst.instanceColor) crowdInst.instanceColor.needsUpdate = true;
  enableInstancedFrustumCulling(crowdInst);
  root.add(crowdInst);

  const resolveCrowdCount = (q: WorldGraphicsQuality) =>
    q === "high" ? maxCrowd : q === "balanced" ? Math.min(64, maxCrowd) : 0;

  let activeCount = resolveCrowdCount(quality);
  crowdInst.count = activeCount;
  crowdInst.visible = activeCount > 0;

  function setQuality(q: WorldGraphicsQuality) {
    activeCount = resolveCrowdCount(q);
    crowdInst.count = activeCount;
    crowdInst.visible = activeCount > 0;
  }

  function update(nowSec: number, cheerEnergy: number, q: WorldGraphicsQuality, reducedMotion: boolean) {
    const targetCount = resolveCrowdCount(q);
    if (targetCount !== activeCount) setQuality(q);
    if (activeCount <= 0 || reducedMotion) return;
    const amp = 0.04 + cheerEnergy * 0.24;
    const freq = 2.6 + cheerEnergy * 7.5;
    for (let i = 0; i < activeCount; i += 1) {
      const sl = crowdSlots[i]!;
      const hop = Math.abs(Math.sin(nowSec * freq + sl.phase)) * amp;
      dummy.position.set(sl.x, sl.y + hop, sl.z);
      dummy.scale.set(1, 1 + cheerEnergy * 0.08, 1);
      dummy.updateMatrix();
      crowdInst.setMatrixAt(i, dummy.matrix);
    }
    crowdInst.instanceMatrix.needsUpdate = true;
  }

  return { update, setQuality };
}
