import type * as THREE from "three";
import type { BasketballLivePose } from "@/lib/world/basketball/kuroko-types";
import { buildBasketballBotRig } from "@/lib/world/outdoors/district-basketball-bot";
import { makeCanvasTexture } from "@/lib/world/three-textures";

const MAX_BALL_TRAIL = 14;

/** Procedural Pro Hardwood NBA Arena court texture inspired by NBA Live Mobile (golden maple planks, gold keys, royal blue trim & OJT ARENA logo). */
export function createCourtTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    768,
    (ctx) => {
      ctx.scale(0.5, 0.5);
      // Championship Gold baseline & sideline apron
      ctx.fillStyle = "#EAB32E";
      ctx.fillRect(0, 0, 1024, 1536);

      // Deep Royal Blue outer arena perimeter stripe
      ctx.strokeStyle = "#1E3A8A";
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 1004, 1516);

      // Playable hardwood maple floor
      const px = 54;
      const py = 54;
      const pw = 916;
      const ph = 1428;
      ctx.fillStyle = "#DFA663";
      ctx.fillRect(px, py, pw, ph);

      // Staggered varnished maple hardwood planks
      const plankW = 24;
      const tones = ["#E5B272", "#DAA05C", "#E2AC6B", "#D59853", "#E9B97D"];
      let col = 0;
      for (let x = px; x < px + pw; x += plankW) {
        const w = Math.min(plankW, px + pw - x);
        let y = py + ((col * 47) % 110) - 110;
        let seg = col;
        while (y < py + ph) {
          const segH = 120 + ((seg * 37) % 90);
          const y0 = Math.max(py, y);
          const y1 = Math.min(py + ph, y + segH);
          if (y1 > y0) {
            ctx.fillStyle = tones[(col + seg) % tones.length]!;
            ctx.fillRect(x, y0, w, y1 - y0);
            ctx.fillStyle = "rgba(120, 68, 22, 0.14)";
            ctx.fillRect(x, y0, w, 1.5);
          }
          y += segH;
          seg += 1;
        }
        ctx.fillStyle = "rgba(120, 68, 22, 0.12)";
        ctx.fillRect(x, py, 1.5, ph);
        col += 1;
      }

      // Subtle glossy arena overhead light sheen
      const sheen = ctx.createRadialGradient(512, 768, 80, 512, 768, 740);
      sheen.addColorStop(0, "rgba(255, 248, 220, 0.14)");
      sheen.addColorStop(1, "rgba(120, 60, 10, 0.08)");
      ctx.fillStyle = sheen;
      ctx.fillRect(px, py, pw, ph);

      // North & South Painted Keys (NBA Gold with Royal Blue framing)
      const keyX = 344;
      const keyW = 336;
      const keyH = 356;
      ctx.fillStyle = "#F5BA2E";
      ctx.fillRect(keyX, py, keyW, keyH);
      ctx.fillRect(keyX, py + ph - keyH, keyW, keyH);

      // Center Court Medallion ("OJT ARENA")
      ctx.fillStyle = "#1D4ED8";
      ctx.beginPath();
      ctx.arc(512, 768, 134, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F5BA2E";
      ctx.beginPath();
      ctx.arc(512, 768, 114, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1E3A8A";
      ctx.beginPath();
      ctx.arc(512, 768, 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "900 44px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("OJT", 512, 748);
      ctx.fillStyle = "#FACC15";
      ctx.font = "800 26px 'JetBrains Mono', monospace";
      ctx.fillText("ARENA", 512, 792);

      // Crisp Royal Blue Court Lines
      ctx.strokeStyle = "#1D4ED8";
      ctx.lineWidth = 10;
      ctx.strokeRect(px, py, pw, ph);

      // Half-court line & jump circle ring
      ctx.beginPath();
      ctx.moveTo(px, 768);
      ctx.lineTo(px + pw, 768);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(512, 768, 134, 0, Math.PI * 2);
      ctx.stroke();

      // North Key, FT Circle, Restricted Arc, Hash Marks & 3PT Arc
      ctx.strokeRect(keyX, py, keyW, keyH);
      ctx.beginPath();
      ctx.arc(512, py + keyH, 116, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(512, 268, 72, 0, Math.PI, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(118, py);
      ctx.lineTo(118, 270);
      ctx.arc(512, 270, 394, Math.PI, 0, true);
      ctx.lineTo(906, py);
      ctx.stroke();

      // South Key, FT Circle, Restricted Arc, Hash Marks & 3PT Arc
      ctx.strokeRect(keyX, py + ph - keyH, keyW, keyH);
      ctx.beginPath();
      ctx.arc(512, py + ph - keyH, 116, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(512, 1268, 72, Math.PI, 0, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(118, py + ph);
      ctx.lineTo(118, 1266);
      ctx.arc(512, 1266, 394, Math.PI, 0, false);
      ctx.lineTo(906, py + ph);
      ctx.stroke();

      // Paint Lane Rebound Hash Ticks
      ctx.lineWidth = 7;
      for (const offset of [135, 195, 255, 310]) {
        for (const side of [keyX - 18, keyX + keyW]) {
          ctx.beginPath();
          ctx.moveTo(side, py + offset);
          ctx.lineTo(side + 18, py + offset);
          ctx.moveTo(side, py + ph - offset);
          ctx.lineTo(side + 18, py + ph - offset);
          ctx.stroke();
        }
      }

      // Bold Baseline Apron Branding (like NBA Live Mobile Golden State baseline!)
      ctx.fillStyle = "#1E3A8A";
      ctx.font = "900 32px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("OJT  CHAMPS  ARENA", 512, 30);
      ctx.save();
      ctx.translate(512, 1506);
      ctx.rotate(Math.PI);
      ctx.fillText("OJT  CHAMPS  ARENA", 0, 0);
      ctx.restore();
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
    suppressLegacyBot?: boolean,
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
  arcCenterDz = -1.72,
  arcRadius = 2.65,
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
    new three.RingGeometry(arcRadius - 0.08, arcRadius + 0.08, 56, 1, 0, Math.PI),
    clearArcMat,
  );
  clearArcRing.rotation.x = -Math.PI / 2;
  clearArcRing.rotation.z = Math.PI;
  clearArcRing.position.set(courtX, 0.043, courtZ + arcCenterDz);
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
    suppressLegacyBot = false,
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

    botRig.update(nowSec, dt, reducedMotion, suppressLegacyBot ? null : pose, cx, cz);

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
