import type * as THREE from "three";
import type { BasketballLivePose } from "@/lib/world/basketball/kuroko-types";
import { buildBasketballBotRig } from "@/lib/world/outdoors/district-basketball-bot";
import { makeCanvasTexture } from "@/lib/world/three-textures";

const MAX_BALL_TRAIL = 14;

/** Procedural Full-Court 2-Hoop NBA Streetball acrylic deck texture (North & South keys + 3PT arcs). */
export function createCourtTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    768,
    (ctx) => {
      ctx.fillStyle = "#18212F";
      ctx.fillRect(0, 0, 512, 768);
      ctx.fillStyle = "#1F6878";
      ctx.fillRect(24, 22, 464, 724);
      ctx.fillStyle = "rgba(255,255,255,0.036)";
      for (let x = 24; x < 488; x += 29) ctx.fillRect(x, 22, 14, 724);

      // North & South Painted Keys
      ctx.fillStyle = "#D45735";
      ctx.fillRect(172, 22, 168, 178);
      ctx.fillRect(172, 568, 168, 178);

      // Center Court Circle
      ctx.fillStyle = "rgba(15,23,42,0.28)";
      ctx.beginPath();
      ctx.arc(256, 384, 68, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 22, 464, 724);
      // Half-court dividing line & jump circle
      ctx.beginPath();
      ctx.moveTo(24, 384);
      ctx.lineTo(488, 384);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(256, 384, 68, 0, Math.PI * 2);
      ctx.stroke();

      // North Key, FT Circle & 3PT Arc
      ctx.strokeRect(172, 22, 168, 178);
      ctx.beginPath();
      ctx.arc(256, 200, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(58, 22);
      ctx.lineTo(58, 134);
      ctx.arc(256, 134, 198, Math.PI, 0, true);
      ctx.lineTo(454, 22);
      ctx.stroke();

      // South Key, FT Circle & 3PT Arc
      ctx.strokeRect(172, 568, 168, 178);
      ctx.beginPath();
      ctx.arc(256, 568, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(58, 746);
      ctx.lineTo(58, 634);
      ctx.arc(256, 634, 198, Math.PI, 0, false);
      ctx.lineTo(454, 746);
      ctx.stroke();
    },
    { anisotropy },
  );
}

/** Procedural pebbled NBA leather basketball texture with crisp black seams. */
export function createBasketballTexture(three: typeof THREE): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 128, (ctx) => {
    ctx.fillStyle = "#EA580C";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "rgba(124,45,18,0.22)";
    for (let y = 4; y < 128; y += 8) {
      for (let x = 4; x < 256; x += 8) ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(256, 64);
    ctx.moveTo(64, 0);
    ctx.lineTo(64, 128);
    ctx.moveTo(192, 0);
    ctx.lineTo(192, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 64, 46, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 64, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 64, 46, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
  });
}

interface TrailSample {
  x: number;
  y: number;
  z: number;
  age: number;
  active: boolean;
}

export interface BasketballCourtFxHandles {
  pushTrailPoint: (x: number, y: number, z: number, colorHex: string, strong: boolean) => void;
  clearTrail: () => void;
  updateFx: (
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    pose: BasketballLivePose | null,
    courtX: number,
    courtZ: number,
  ) => void;
}

/**
 * Zero-allocation 3D NBA × Kuroko Court FX:
 * - 1-draw-call InstancedMesh glowing ball afterimage trail
 * - NBA 2K Player Floor Ring (style tint + facing chevron + Green Release flash)
 * - Rival #7 Floor Ring (contest pressure on defense / crimson possession ring on offense)
 * - Pulsing Gold Rebound Target Ring on loose balls
 * - Illuminated 3PT Clear-Arc Floor Guide when Clear-the-Arc rule is active
 */
export function buildBasketballCourtFx(
  three: typeof THREE,
  parent: THREE.Object3D,
  courtX: number,
  courtZ: number,
): BasketballCourtFxHandles {
  const dummy = new three.Object3D();
  const colorScratch = new three.Color("#38BDF8");

  // 1. Glowing Instanced Ball Afterimage Trail (14 spheres, 1 draw call)
  const trailGeo = new three.SphereGeometry(0.135, 10, 8);
  const trailMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });
  const trailInst = new three.InstancedMesh(trailGeo, trailMat, MAX_BALL_TRAIL);
  trailInst.frustumCulled = false;
  trailInst.count = 0;
  parent.add(trailInst);

  const trailSlots: TrailSample[] = Array.from({ length: MAX_BALL_TRAIL }, () => ({
    x: 0,
    y: 0,
    z: 0,
    age: 1,
    active: false,
  }));
  let trailCursor = 0;
  let trailMaxAge = 0.28;

  // 2. NBA 2K Player Floor Ring + Directional Facing Pointer
  const playerRingGroup = new three.Group();
  playerRingGroup.position.set(courtX, 0.042, courtZ);
  playerRingGroup.visible = false;

  const spotRingMat = new three.MeshBasicMaterial({
    color: "#38BDF8",
    transparent: true,
    opacity: 0.78,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const spotRing = new three.Mesh(new three.RingGeometry(0.38, 0.48, 32), spotRingMat);
  spotRing.rotation.x = -Math.PI / 2;
  playerRingGroup.add(spotRing);

  const pointerMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.9,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const facingPointer = new three.Mesh(new three.CircleGeometry(0.12, 3), pointerMat);
  facingPointer.rotation.x = -Math.PI / 2;
  facingPointer.rotation.z = -Math.PI / 2;
  facingPointer.position.set(0, 0.002, 0.56);
  playerRingGroup.add(facingPointer);
  parent.add(playerRingGroup);

  // 3. Rival #7 Floor Ring
  const defRingMat = new three.MeshBasicMaterial({
    color: "#94A3B8",
    transparent: true,
    opacity: 0.45,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const defRing = new three.Mesh(new three.RingGeometry(0.36, 0.45, 28), defRingMat);
  defRing.rotation.x = -Math.PI / 2;
  defRing.position.set(courtX, 0.041, courtZ);
  defRing.visible = false;
  parent.add(defRing);

  // 4. Pulsing Gold Rebound Target Ring (visible only on loose balls!)
  const reboundRingMat = new three.MeshBasicMaterial({
    color: "#FACC15",
    transparent: true,
    opacity: 0.85,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const reboundRing = new three.Mesh(new three.RingGeometry(0.28, 0.44, 24), reboundRingMat);
  reboundRing.rotation.x = -Math.PI / 2;
  reboundRing.position.set(courtX, 0.044, courtZ);
  reboundRing.visible = false;
  parent.add(reboundRing);

  // 5. 3PT Clear-Arc Floor Highlight (pulses amber when player must clear the 3PT line!)
  const clearArcMat = new three.MeshBasicMaterial({
    color: "#FACC15",
    transparent: true,
    opacity: 0.55,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const clearArcRing = new three.Mesh(
    new three.RingGeometry(2.58, 2.72, 48, 1, 0, Math.PI),
    clearArcMat,
  );
  clearArcRing.rotation.x = -Math.PI / 2;
  clearArcRing.rotation.z = Math.PI;
  clearArcRing.position.set(courtX, 0.043, courtZ - 1.72);
  clearArcRing.visible = false;
  parent.add(clearArcRing);

  // 6. Articulated Rival #7 3D Opponent
  const botRig = buildBasketballBotRig(three, parent);

  function pushTrailPoint(
    x: number,
    y: number,
    z: number,
    colorHex: string,
    strong: boolean,
  ) {
    colorScratch.set(colorHex);
    trailMaxAge = strong ? 0.38 : 0.24;
    const slot = trailSlots[trailCursor]!;
    trailCursor = (trailCursor + 1) % MAX_BALL_TRAIL;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.age = 0;
    slot.active = true;
  }

  function clearTrail() {
    for (let i = 0; i < MAX_BALL_TRAIL; i += 1) {
      trailSlots[i]!.active = false;
    }
    trailInst.count = 0;
  }

  function updateFx(
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    pose: BasketballLivePose | null,
    cx: number,
    cz: number,
  ) {
    // 1. Update ball afterimage trail
    let visibleCount = 0;
    for (let i = 0; i < MAX_BALL_TRAIL; i += 1) {
      const s = trailSlots[i]!;
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= trailMaxAge) {
        s.active = false;
        continue;
      }
      const life = 1 - s.age / trailMaxAge;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(Math.max(0.08, life * 0.92));
      dummy.updateMatrix();
      trailInst.setMatrixAt(visibleCount, dummy.matrix);
      trailInst.setColorAt(visibleCount, colorScratch);
      visibleCount += 1;
    }
    trailInst.count = reducedMotion ? 0 : visibleCount;
    if (trailInst.count > 0) {
      trailInst.instanceMatrix.needsUpdate = true;
      if (trailInst.instanceColor) trailInst.instanceColor.needsUpdate = true;
    }

    botRig.update(nowSec, dt, reducedMotion, pose, cx, cz);

    if (!pose || !pose.active) {
      playerRingGroup.visible = false;
      defRing.visible = false;
      reboundRing.visible = false;
      clearArcRing.visible = false;
      return;
    }

    // 2. Player 2K Floor Ring
    const isGreenFlash = pose.greenFlashSec > 0;
    playerRingGroup.visible = true;
    playerRingGroup.position.set(cx + pose.playerDx, 0.042, cz + pose.playerDz);
    playerRingGroup.rotation.y = pose.facingYaw;
    const ringHex = isGreenFlash
      ? "#22C55E"
      : pose.isClamping
        ? "#38BDF8"
        : pose.accentHex;
    spotRingMat.color.set(ringHex);
    pointerMat.color.set(isGreenFlash ? "#86EFAC" : "#FFFFFF");
    const ringPulse = reducedMotion
      ? 1
      : isGreenFlash
        ? 1.2 + Math.sin(nowSec * 24) * 0.08
        : 1 + Math.sin(nowSec * (pose.inZone ? 11 : 4.5)) * (pose.inZone ? 0.12 : 0.04);
    playerRingGroup.scale.setScalar(ringPulse);
    spotRingMat.opacity = isGreenFlash ? 0.96 : pose.inZone ? 0.9 : 0.7;

    // 3. Rival #7 Floor Ring
    defRing.visible = !pose.botStunned;
    defRing.position.set(cx + pose.botDx, 0.041, cz + pose.botDz);
    if (pose.possession === "bot") {
      defRingMat.color.set(pose.botInZone ? "#F97316" : "#EF4444");
      defRingMat.opacity = pose.botInZone ? 0.9 : 0.72;
    } else if (pose.contestLevel > 0.55) {
      defRingMat.color.set("#EF4444");
      defRingMat.opacity = 0.78;
    } else if (pose.contestLevel > 0.25) {
      defRingMat.color.set("#F59E0B");
      defRingMat.opacity = 0.62;
    } else {
      defRingMat.color.set("#94A3B8");
      defRingMat.opacity = 0.34;
    }

    // 4. Loose-ball Rebound Target Ring
    reboundRing.visible = pose.looseBallActive;
    if (pose.looseBallActive) {
      reboundRing.position.set(cx + pose.looseBallDx, 0.044, cz + pose.looseBallDz);
      const rPulse = reducedMotion ? 1 : 0.9 + Math.sin(nowSec * 14) * 0.22;
      reboundRing.scale.setScalar(rPulse);
    }

    // 5. 3PT Clear-Arc Floor Highlight
    const showClear = pose.possession === "player" && pose.mustClearArc;
    clearArcRing.visible = showClear;
    if (showClear) {
      clearArcMat.opacity = reducedMotion ? 0.55 : 0.35 + Math.abs(Math.sin(nowSec * 6.5)) * 0.45;
    }
  }

  return { pushTrailPoint, clearTrail, updateFx };
}
