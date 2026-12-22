/**
 * Cartoon Collision Dizzy/Confused Head FX (orbiting 3D golden stars + spinning dizzy spiral
 * vortex + glowing `?` confusion emblems + comic crash impact sparks) — zero-GC per frame.
 */
import type * as THREE from "three";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import type { KartPoseFrame, KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

const IMPACT_SPARK_COUNT = 24;
const IMPACT_SPARK_LIFE_SEC = 0.44;
const DIZZY_KART_SLOTS = 6;
const STARS_PER_KART = 3;
const QMARKS_PER_KART = 2;

/** Crisp 3D extruded 5-point cartoon star for overhead dizzy collision halos. */
export function createFivePointStarGeometry(three: typeof THREE): THREE.BufferGeometry {
  const shape = new three.Shape();
  const outerR = 0.195;
  const innerR = 0.084;
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new three.ExtrudeGeometry(shape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, -0.024);
  geo.computeVertexNormals();
  return geo;
}

/** 2.5-turn 3D conical cartoon dizzy vortex spiral readable even from shallow chase camera angles. */
export function createDizzySpiralGeometry(three: typeof THREE): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const samples = 30;
  const turns = 2.5;
  for (let i = 0; i <= samples; i += 1) {
    const u = i / samples;
    const ang = u * Math.PI * 2 * turns;
    const rad = 0.05 + u * 0.3;
    const y = (1 - u) * 0.22;
    pts.push(new three.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
  }
  const curve = new three.CatmullRomCurve3(pts);
  return new three.TubeGeometry(curve, 38, 0.032, 6, false);
}

export interface GpDizzyHeadFxHandles {
  readonly sync: (frame: KartRaceLiveFrame, tSec: number, dt: number) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
}

/** Overhead cartoon dizzy stars + tilted 3D dizzy vortex spiral + viewer-facing `?` confusion marks + crash sparks. */
export function createGpDizzyHeadFx(
  three: typeof THREE,
  root: THREE.Group,
  initialQuality: WorldGraphicsQuality,
  sharedQuestionGeo: THREE.BufferGeometry,
): GpDizzyHeadFxHandles {
  const dummy = new three.Object3D();
  let quality = initialQuality;

  // 1. Orbiting 3D Golden Cartoon Stars (saturated under AgX tone mapping — 3 per dizzy kart)
  const starGeo = createFivePointStarGeometry(three);
  const starMat = new three.MeshStandardMaterial({
    color: "#F59E0B",
    emissive: "#FACC15",
    emissiveIntensity: 0.78,
    roughness: 0.24,
    metalness: 0.18,
  });
  const starInst = new three.InstancedMesh(starGeo, starMat, DIZZY_KART_SLOTS * STARS_PER_KART);
  starInst.frustumCulled = false;
  starInst.visible = false;

  // 2. Spinning 3D Cartoon Dizzy Vortex Spiral hovering over helmet crown (1 per dizzy kart)
  const spiralGeo = createDizzySpiralGeometry(three);
  const spiralMat = new three.MeshStandardMaterial({
    color: "#06B6D4",
    emissive: "#22D3EE",
    emissiveIntensity: 0.62,
    roughness: 0.22,
    metalness: 0.14,
  });
  const spiralInst = new three.InstancedMesh(spiralGeo, spiralMat, DIZZY_KART_SLOTS);
  spiralInst.frustumCulled = false;
  spiralInst.visible = false;

  // 3. Orbiting Hot-Pink Confused `?` Emblems (viewer-facing so they NEVER turn into thin edge-on sticks!)
  const qConfMat = new three.MeshStandardMaterial({
    color: "#EC4899",
    emissive: "#F472B6",
    emissiveIntensity: 0.64,
    roughness: 0.22,
    metalness: 0.1,
  });
  const qConfInst = new three.InstancedMesh(sharedQuestionGeo, qConfMat, DIZZY_KART_SLOTS * QMARKS_PER_KART);
  qConfInst.frustumCulled = false;
  qConfInst.visible = false;

  // 4. Subtle glowing cartoon orbit halo ring tying the stars & `?` marks together (hidden on Potato)
  const haloRingMat = new three.MeshBasicMaterial({
    color: "#FDE047",
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: three.AdditiveBlending,
  });
  const haloRingInst = new three.InstancedMesh(
    new three.TorusGeometry(0.47, 0.018, 6, 24),
    haloRingMat,
    DIZZY_KART_SLOTS,
  );
  haloRingInst.frustumCulled = false;
  haloRingInst.visible = false;

  // 5. Comic Wall / Kart Bump Impact Burst Sparks
  const impactMat = new three.MeshBasicMaterial({ color: "#FEF08A", transparent: true, opacity: 0.94 });
  const impactInst = new three.InstancedMesh(new three.OctahedronGeometry(0.11, 0), impactMat, IMPACT_SPARK_COUNT);
  impactInst.frustumCulled = false;
  impactInst.visible = false;

  root.add(starInst, spiralInst, qConfInst, haloRingInst, impactInst);

  let lastCollisionSeq = -1;
  let impactAge = -1;
  let impactX = 0;
  let impactY = 0.6;
  let impactZ = 0;
  const poseScratch: Array<KartPoseFrame | null> = [null, null, null, null, null, null];

  return {
    setQuality(nextQuality) {
      quality = nextQuality;
      if (isPotatoQuality(quality)) {
        impactInst.visible = false;
        qConfInst.visible = false;
        haloRingInst.visible = false;
      }
    },
    sync(frame, tSec, dt) {
      poseScratch[0] = frame.player;
      poseScratch[1] = frame.rivals[0] ?? null;
      poseScratch[2] = frame.rivals[1] ?? null;
      poseScratch[3] = frame.rivals[2] ?? null;
      poseScratch[4] = frame.rivals[3] ?? null;
      poseScratch[5] = frame.rivals[4] ?? null;

      let anyDizzy = false;
      const showDetail = !isPotatoQuality(quality);
      // Approximate chase camera position (5.7m behind player yaw) so `?` marks & stars face the viewer crisply!
      const camX = frame.player.x - Math.sin(frame.player.yaw) * 5.7;
      const camZ = frame.player.z - Math.cos(frame.player.yaw) * 5.7;

      for (let k = 0; k < DIZZY_KART_SLOTS; k += 1) {
        const pose = poseScratch[k];
        const dizzy = pose ? pose.dizzyIntensity : 0;
        const starBase = k * STARS_PER_KART;
        const qBase = k * QMARKS_PER_KART;

        if (pose && dizzy > 0.01) {
          anyDizzy = true;
          const sinY = Math.sin(pose.visualYaw);
          const cosY = Math.cos(pose.visualYaw);
          // Driver helmet top sits at y ~ 1.05m above road elevation, centered at local (0, 0.81, -0.15)
          const hx = pose.x - sinY * 0.15;
          const hz = pose.z - cosY * 0.15;
          const hy = pose.elevationY + 1.28 + pose.hopY;
          const faceCamYaw = Math.atan2(camX - hx, camZ - hz);
          const haloTilt = 0.24 * Math.sin(tSec * 4.5 + k * 1.4);

          // Tilted 3D conical cartoon dizzy vortex right over the helmet crown (tilted toward chase camera!)
          dummy.rotation.order = "YXZ";
          dummy.position.set(hx, hy + 0.14 + Math.sin(tSec * 7.5 + k) * 0.035, hz);
          dummy.rotation.set(0.54 + haloTilt * 0.45, faceCamYaw, 0);
          dummy.rotateY(-tSec * 9.2 + k);
          dummy.scale.setScalar(dizzy * (0.94 + Math.sin(tSec * 9 + k) * 0.08));
          dummy.updateMatrix();
          spiralInst.setMatrixAt(k, dummy.matrix);

          // Glowing cartoon orbit halo ring framing the orbiting stars & `?`
          if (showDetail) {
            dummy.rotation.order = "YXZ";
            dummy.position.set(hx, hy + 0.04, hz);
            dummy.rotation.set(Math.PI / 2 + haloTilt, faceCamYaw, Math.cos(tSec * 4.8 + k) * 0.16);
            dummy.scale.setScalar(dizzy);
            dummy.updateMatrix();
            haloRingInst.setMatrixAt(k, dummy.matrix);
          }

          // 3 Golden 5-point stars orbiting in a tilted cartoon halo, camera-facing with playful spin wobble
          for (let s = 0; s < STARS_PER_KART; s += 1) {
            const ang = tSec * 5.8 + (s / STARS_PER_KART) * Math.PI * 2 + k * 1.1;
            const r = 0.54 * (0.85 + 0.15 * dizzy);
            const ox = Math.cos(ang) * r;
            const oz = Math.sin(ang) * r;
            const oy = Math.sin(ang * 2 + tSec * 3) * 0.06 + oz * Math.sin(haloTilt);
            dummy.rotation.order = "YXZ";
            dummy.position.set(hx + ox, hy + oy, hz + oz);
            dummy.rotation.set(0, faceCamYaw + Math.sin(tSec * 5.5 + s * 2) * 0.35, tSec * 4.8 + s * 2.1);
            dummy.scale.setScalar(dizzy * (0.96 + Math.sin(tSec * 10 + s * 2) * 0.12));
            dummy.updateMatrix();
            starInst.setMatrixAt(starBase + s, dummy.matrix);
          }

          // 2 Bold Hot-Pink `?` confusion marks orbiting opposite stars — ALWAYS facing viewer cleanly!
          if (showDetail) {
            for (let q = 0; q < QMARKS_PER_KART; q += 1) {
              const ang = -tSec * 4.4 + q * Math.PI + 0.55 + k * 0.9;
              const r = 0.54 * dizzy;
              dummy.rotation.order = "YXZ";
              dummy.position.set(
                hx + Math.cos(ang) * r,
                hy + 0.15 + Math.cos(tSec * 6.5 + q * 3) * 0.06,
                hz + Math.sin(ang) * r,
              );
              dummy.rotation.set(0, faceCamYaw + Math.sin(tSec * 4.2 + q) * 0.25, Math.sin(tSec * 7.5 + q * 2) * 0.28);
              dummy.scale.setScalar(dizzy * 0.44);
              dummy.updateMatrix();
              qConfInst.setMatrixAt(qBase + q, dummy.matrix);
            }
          }
        } else {
          dummy.rotation.order = "XYZ";
          dummy.position.set(0, -10, 0);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          spiralInst.setMatrixAt(k, dummy.matrix);
          if (showDetail) haloRingInst.setMatrixAt(k, dummy.matrix);
          for (let s = 0; s < STARS_PER_KART; s += 1) starInst.setMatrixAt(starBase + s, dummy.matrix);
          if (showDetail) {
            for (let q = 0; q < QMARKS_PER_KART; q += 1) qConfInst.setMatrixAt(qBase + q, dummy.matrix);
          }
        }
      }

      starInst.visible = anyDizzy;
      spiralInst.visible = anyDizzy;
      qConfInst.visible = anyDizzy && showDetail;
      haloRingInst.visible = anyDizzy && showDetail;
      if (anyDizzy) {
        starInst.instanceMatrix.needsUpdate = true;
        spiralInst.instanceMatrix.needsUpdate = true;
        if (showDetail) {
          qConfInst.instanceMatrix.needsUpdate = true;
          haloRingInst.instanceMatrix.needsUpdate = true;
        }
      }

      // Comic crash sparks when collisionSeq advances (safely handles Race Again reset to 0!)
      if (frame.status === "countdown") {
        lastCollisionSeq = frame.items.collisionSeq;
        impactAge = -1;
      } else if (lastCollisionSeq === -1) {
        lastCollisionSeq = frame.items.collisionSeq;
      } else if (frame.items.collisionSeq > lastCollisionSeq) {
        lastCollisionSeq = frame.items.collisionSeq;
        if (!isPotatoQuality(quality)) {
          impactAge = 0.001;
          impactX = frame.player.x;
          impactY = frame.player.elevationY + 0.62 + frame.player.hopY;
          impactZ = frame.player.z;
          impactMat.color.setHex(frame.items.lastCollisionKind === "wall" ? 0xfb923c : 0xfef08a);
        }
      } else if (frame.items.collisionSeq < lastCollisionSeq) {
        lastCollisionSeq = frame.items.collisionSeq;
        impactAge = -1;
      }

      if (!isPotatoQuality(quality) && impactAge > 0 && impactAge < IMPACT_SPARK_LIFE_SEC) {
        const u = impactAge / IMPACT_SPARK_LIFE_SEC;
        impactAge = impactAge + dt < IMPACT_SPARK_LIFE_SEC ? impactAge + dt : -1;
        const count = isLowQuality(quality) ? 12 : IMPACT_SPARK_COUNT;
        for (let i = 0; i < IMPACT_SPARK_COUNT; i += 1) {
          if (i >= count) {
            dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001);
          } else {
            const az = (i / count) * Math.PI * 2 + 0.3;
            const spd = 3.8 + (i % 4) * 1.45;
            const age = u * IMPACT_SPARK_LIFE_SEC;
            dummy.position.set(
              impactX + Math.cos(az) * spd * age,
              Math.max(impactY - 0.52, impactY + (2.4 + (i % 3) * 0.9) * age - 5.2 * age * age),
              impactZ + Math.sin(az) * spd * age,
            );
            dummy.rotation.set(age * 9, az, age * 7);
            dummy.scale.setScalar(Math.max(0.02, (1 - u) * 1.15));
          }
          dummy.updateMatrix();
          impactInst.setMatrixAt(i, dummy.matrix);
        }
        impactInst.visible = true;
        impactInst.instanceMatrix.needsUpdate = true;
      } else {
        impactInst.visible = false;
      }
    },
  };
}
