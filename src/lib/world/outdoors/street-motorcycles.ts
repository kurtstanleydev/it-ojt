import type * as THREE from "three";
import { buildModelSculptedBody } from "@/lib/world/outdoors/motorcycle-profiles";
import {
  createBikeBadgeTexture,
  createKamoteMotorcycleSpec,
  createPhPlateTexture,
  createRiderVestTexture,
  createShowcaseMotorcycleSpec,
  generateRandomMotorcycleFleet,
  MOTORCYCLE_MODEL_SPECS,
  type MotorcycleModelId,
  type MotorcycleRiderBrand,
  type MotorcycleSpawnSpec,
} from "@/lib/world/outdoors/motorcycle-specs";

export {
  createKamoteMotorcycleSpec,
  createShowcaseMotorcycleSpec,
  generateRandomMotorcycleFleet,
  MOTORCYCLE_MODEL_SPECS,
  type MotorcycleModelId,
  type MotorcycleRiderBrand,
  type MotorcycleSpawnSpec,
};

export interface BuiltMotorcycle {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly frontWheel: THREE.Group;
  readonly rearWheel: THREE.Group;
  readonly headlightMat: THREE.MeshStandardMaterial;
  readonly taillightMat: THREE.MeshStandardMaterial;
  readonly spec: MotorcycleSpawnSpec;
}

/**
 * Builds an unmistakable, sculpted 3D Philippine motorcycle (+ optional seated TNVS/civilian rider).
 * Oriented with forward along `+Z` so `group.rotation.y = Math.atan2(dx, dz)` steers cleanly.
 */
export function buildMotorcycleMesh(
  three: typeof THREE,
  spec: MotorcycleSpawnSpec,
  includeRider: boolean,
  anisotropy: number,
): BuiltMotorcycle {
  const info = MOTORCYCLE_MODEL_SPECS[spec.model];
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  const bodyMat = new three.MeshStandardMaterial({
    color: spec.bodyColor,
    roughness: 0.24,
    metalness: 0.38,
  });
  const accentMat = new three.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.28,
    metalness: 0.52,
  });
  const rimMat = new three.MeshStandardMaterial({
    color: spec.rimColor,
    roughness: 0.25,
    metalness: 0.72,
  });
  const darkMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const tireMat = new three.MeshLambertMaterial({ color: "#111318" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    roughness: 0.18,
    metalness: 0.85,
  });
  const goldForkMat = new three.MeshStandardMaterial({
    color: "#EAB308",
    roughness: 0.24,
    metalness: 0.8,
  });
  const caliperMat = new three.MeshStandardMaterial({
    color: "#DC2626",
    roughness: 0.32,
    metalness: 0.45,
  });
  const glassMat = new three.MeshStandardMaterial({
    color: "#0F172A",
    roughness: 0.1,
    metalness: 0.4,
    transparent: true,
    opacity: 0.68,
  });
  const headlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FEF08A",
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });
  const taillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });

  const isSport = spec.model === "sportsbike";
  const wheelR = info.wheelRadius;
  const tireTube = info.tireTube;
  const wb = info.wheelbaseHalf;

  const makeWheel = (zPos: number, isFront: boolean): THREE.Group => {
    const pivot = new three.Group();
    pivot.position.set(0, wheelR, zPos);

    const tire = new three.Mesh(
      new three.TorusGeometry(wheelR - tireTube * 0.5, tireTube, 10, 20),
      tireMat,
    );
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    pivot.add(tire);

    const rimRing = new three.Mesh(
      new three.TorusGeometry(wheelR - tireTube * 1.15, 0.022, 6, 16),
      rimMat,
    );
    rimRing.rotation.y = Math.PI / 2;
    pivot.add(rimRing);

    const hub = new three.Mesh(
      new three.CylinderGeometry(0.055, 0.055, tireTube * 1.65, 8),
      darkMat,
    );
    hub.rotation.z = Math.PI / 2;
    pivot.add(hub);

    const spokeGeo = new three.BoxGeometry(0.026, (wheelR - tireTube) * 1.85, 0.032);
    for (let s = 0; s < 3; s += 1) {
      const sp = new three.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (Math.PI * s) / 3;
      pivot.add(sp);
    }

    const discR = isFront ? wheelR * 0.58 : wheelR * 0.44;
    const discOffsets = isFront && isSport ? [-0.072, 0.072] : [0.068];
    for (const dx of discOffsets) {
      const disc = new three.Mesh(
        new three.CylinderGeometry(discR, discR, 0.012, 12),
        chromeMat,
      );
      disc.rotation.z = Math.PI / 2;
      disc.position.x = dx;
      pivot.add(disc);
    }
    group.add(pivot);
    return pivot;
  };
  const frontWheel = makeWheel(wb, true);
  const rearWheel = makeWheel(-wb, false);

  // Angled Twin Telescopic / USD Front Forks, Brake Caliper & Mudguard
  const forkMat = isSport || spec.model === "aerox" ? goldForkMat : chromeMat;
  for (const fx of [-0.105, 0.105]) {
    const fork = new three.Mesh(new three.CylinderGeometry(0.024, 0.022, 0.68, 8), forkMat);
    fork.position.set(fx, 0.58, wb - 0.11);
    fork.rotation.x = -0.34;
    bodyPivot.add(fork);
  }
  const caliper = new three.Mesh(new three.BoxGeometry(0.045, 0.09, 0.07), caliperMat);
  caliper.position.set(0.085, wheelR + 0.08, wb - 0.08);
  bodyPivot.add(caliper);

  const frontFender = new three.Mesh(
    new three.CylinderGeometry(wheelR + 0.04, wheelR + 0.04, 0.15, 10, 1, true, -0.5, 1.4),
    bodyMat,
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, wheelR, wb);
  bodyPivot.add(frontFender);

  // Sculpted Model-Specific Extruded Bodywork + Side Model Emblems
  bodyPivot.add(
    buildModelSculptedBody(
      three,
      spec.model,
      bodyMat,
      accentMat,
      darkMat,
      seatMat,
      glassMat,
      chromeMat,
      headlightMat,
    ),
  );

  const badgeTex = createBikeBadgeTexture(three, spec.model, spec.accentColor, anisotropy);
  const badgeMat = new three.MeshBasicMaterial({ map: badgeTex });
  const badgeGeo = new three.PlaneGeometry(0.42, 0.12);
  const badgeOffsetX = info.bodyWidth * 0.5 + 0.012;
  const badgeZ = isSport ? 0.24 : -0.34;
  for (const dir of [-1, 1]) {
    const badge = new three.Mesh(badgeGeo, badgeMat);
    badge.position.set(dir * badgeOffsetX, 0.62, badgeZ);
    badge.rotation.y = dir * (Math.PI / 2);
    bodyPivot.add(badge);
  }

  // Rear Swingarm, Exhaust Muffler, Taillight & PH LTO License Plate
  const swingarm = new three.Mesh(new three.BoxGeometry(0.24, 0.1, 0.56), darkMat);
  swingarm.position.set(0, wheelR + 0.05, -wb * 0.52);
  bodyPivot.add(swingarm);

  const muffler = new three.Mesh(new three.CylinderGeometry(0.056, 0.068, 0.58, 8), darkMat);
  muffler.rotation.x = Math.PI / 2 - (isSport ? 0.34 : 0.18);
  muffler.position.set(0.22, wheelR + 0.14, -0.42);
  bodyPivot.add(muffler);
  const mufflerTip = new three.Mesh(new three.CylinderGeometry(0.048, 0.056, 0.09, 8), chromeMat);
  mufflerTip.rotation.x = muffler.rotation.x;
  mufflerTip.position.set(0.22, wheelR + (isSport ? 0.24 : 0.19), -0.71);
  bodyPivot.add(mufflerTip);

  const taillight = new three.Mesh(new three.BoxGeometry(0.26, 0.09, 0.06), taillightMat);
  taillight.position.set(0, isSport ? 0.88 : 0.72, -wb - 0.16);
  bodyPivot.add(taillight);

  const plateHolder = new three.Mesh(new three.BoxGeometry(0.06, 0.28, 0.04), darkMat);
  plateHolder.position.set(0, isSport ? 0.72 : 0.54, -wb - 0.18);
  plateHolder.rotation.x = 0.38;
  bodyPivot.add(plateHolder);
  const plateMesh = new three.Mesh(
    new three.PlaneGeometry(0.22, 0.13),
    new three.MeshBasicMaterial({ map: createPhPlateTexture(three, spec.plateCode, anisotropy) }),
  );
  plateMesh.position.set(0, isSport ? 0.66 : 0.5, -wb - 0.24);
  plateMesh.rotation.y = Math.PI;
  plateMesh.rotation.x = -0.34;
  bodyPivot.add(plateMesh);

  // Handlebars, Grips, Digital Dash & Side Mirrors
  const barW = isSport ? 0.56 : 0.66;
  const bar = new three.Mesh(
    new three.CylinderGeometry(0.02, 0.02, barW, 7),
    isSport ? darkMat : chromeMat,
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, info.barY, info.barZ);
  bodyPivot.add(bar);
  for (const dir of [-1, 1]) {
    const grip = new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.14, 7), darkMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(dir * (barW * 0.44), info.barY, info.barZ);
    bodyPivot.add(grip);
    const stalk = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.18, 6), darkMat);
    stalk.position.set(dir * 0.24, info.barY + 0.09, info.barZ + 0.04);
    stalk.rotation.z = -dir * 0.35;
    bodyPivot.add(stalk);
    const mirror = new three.Mesh(new three.BoxGeometry(0.11, 0.065, 0.03), darkMat);
    mirror.position.set(dir * 0.29, info.barY + 0.18, info.barZ + 0.04);
    bodyPivot.add(mirror);
  }
  const dash = new three.Mesh(
    new three.BoxGeometry(0.16, 0.08, 0.04),
    new three.MeshBasicMaterial({ color: "#38BDF8" }),
  );
  dash.position.set(0, info.barY + 0.04, info.barZ + 0.09);
  dash.rotation.x = -0.5;
  bodyPivot.add(dash);

  if (spec.hasTopBox) {
    const boxColor =
      spec.rider === "joyride"
        ? "#1D4ED8"
        : spec.rider === "move-it"
          ? "#DC2626"
          : spec.rider === "angkas"
            ? "#00A8E8"
            : "#27272A";
    const box = new three.Mesh(
      new three.BoxGeometry(0.42, 0.36, 0.4),
      new three.MeshLambertMaterial({ color: boxColor }),
    );
    box.position.set(0, 1.0, -wb - 0.12);
    box.castShadow = true;
    bodyPivot.add(box);
  }

  if (includeRider) {
    const riderGroup = new three.Group();
    const isKamote = spec.rider === "kamote";
    const vestColor =
      spec.rider === "move-it"
        ? "#DC2626"
        : spec.rider === "joyride"
          ? "#1D4ED8"
          : spec.rider === "angkas"
            ? "#00A8E8"
            : isKamote
              ? "#F59E0B"
              : "#334155";
    const helmetColor =
      spec.rider === "move-it"
        ? "#DC2626"
        : spec.rider === "joyride"
          ? "#FACC15"
          : spec.rider === "angkas"
            ? "#00A8E8"
            : isKamote
              ? "#E6B89C"
              : "#1E293B";

    const vestMat = new three.MeshLambertMaterial({ color: vestColor });
    const jeansMat = new three.MeshLambertMaterial({ color: isKamote ? "#475569" : "#1E293B" });
    const helmetMat = new three.MeshStandardMaterial({
      color: helmetColor,
      roughness: isKamote ? 0.72 : 0.22,
      metalness: isKamote ? 0.05 : 0.25,
    });

    for (const lx of [-0.19, 0.19]) {
      const leg = new three.Mesh(new three.CapsuleGeometry(0.068, 0.34, 4, 7), jeansMat);
      leg.position.set(lx, info.seatY - 0.16, info.seatZ + (isSport ? 0.08 : 0.26));
      leg.rotation.x = isSport ? -0.58 : 0.35;
      riderGroup.add(leg);
    }

    const torsoMats: THREE.Material | THREE.Material[] =
      spec.rider === "civilian"
        ? vestMat
        : [
            vestMat,
            vestMat,
            vestMat,
            vestMat,
            vestMat,
            new three.MeshLambertMaterial({
              map: createRiderVestTexture(three, spec.rider, anisotropy),
            }),
          ];
    const torso = new three.Mesh(new three.BoxGeometry(0.38, 0.48, 0.24), torsoMats);
    torso.position.set(0, info.seatY + 0.3, info.seatZ + (isSport ? 0.08 : 0));
    torso.rotation.x = isSport ? 0.56 : isKamote ? 0.34 : 0.16;
    torso.castShadow = true;
    riderGroup.add(torso);

    for (const ax of [-0.24, 0.24]) {
      const arm = new three.Mesh(new three.CapsuleGeometry(0.052, 0.42, 4, 7), vestMat);
      arm.position.set(ax, info.seatY + 0.3, info.barZ - 0.24);
      arm.rotation.x = Math.PI * 0.5 + (isSport ? 0.24 : 0.12);
      riderGroup.add(arm);
    }

    const headY = info.seatY + (isSport ? 0.62 : 0.72);
    const headZ = info.seatZ + (isSport ? 0.24 : 0.06);
    const helmet = new three.Mesh(new three.SphereGeometry(isKamote ? 0.16 : 0.18, 12, 10), helmetMat);
    helmet.position.set(0, headY, headZ);
    helmet.castShadow = true;
    riderGroup.add(helmet);

    if (isKamote) {
      // Iconic no-helmet Kamote backwards red cap!
      const capCrown = new three.Mesh(
        new three.SphereGeometry(0.168, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new three.MeshLambertMaterial({ color: "#DC2626" }),
      );
      capCrown.position.set(0, headY + 0.02, headZ);
      riderGroup.add(capCrown);
      const capBrim = new three.Mesh(
        new three.BoxGeometry(0.18, 0.03, 0.14),
        new three.MeshLambertMaterial({ color: "#DC2626" }),
      );
      capBrim.position.set(0, headY + 0.04, headZ - 0.16);
      riderGroup.add(capBrim);
    } else {
      const visor = new three.Mesh(new three.BoxGeometry(0.26, 0.095, 0.12), darkMat);
      visor.position.set(0, headY, headZ + 0.12);
      riderGroup.add(visor);
    }

    bodyPivot.add(riderGroup);
  }

  return {
    group,
    bodyPivot,
    frontWheel,
    rearWheel,
    headlightMat,
    taillightMat,
    spec,
  };
}
