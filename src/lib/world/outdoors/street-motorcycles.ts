import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export type MotorcycleModelId =
  | "pcx"
  | "aerox"
  | "click160"
  | "nmax"
  | "sportsbike";

export type MotorcycleRiderBrand =
  | "move-it"
  | "joyride"
  | "angkas"
  | "civilian";

export interface MotorcycleSpawnSpec {
  readonly model: MotorcycleModelId;
  readonly rider: MotorcycleRiderBrand;
  readonly bodyColor: string;
  readonly accentColor: string;
  readonly hasTopBox: boolean;
}

export interface BuiltMotorcycle {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly frontWheel: THREE.Group;
  readonly rearWheel: THREE.Group;
  readonly headlightMat: THREE.MeshStandardMaterial;
  readonly taillightMat: THREE.MeshStandardMaterial;
  readonly spec: MotorcycleSpawnSpec;
}

const MODEL_PALETTES: Record<
  MotorcycleModelId,
  ReadonlyArray<{ body: string; accent: string }>
> = {
  pcx: [
    { body: "#F8FAFC", accent: "#CBD5E1" }, // Pearl Jasmine White
    { body: "#1E293B", accent: "#94A3B8" }, // Matte Galaxy Black
    { body: "#881337", accent: "#E2E8F0" }, // Matte Burgundy Red
  ],
  aerox: [
    { body: "#1D4ED8", accent: "#FACC15" }, // Racing Blue / Neon Yellow
    { body: "#18181B", accent: "#22D3EE" }, // Matte Black / Cyan
    { body: "#DC2626", accent: "#F8FAFC" }, // Sport Red / White
  ],
  click160: [
    { body: "#B91C1C", accent: "#1F2937" }, // Matte Passion Red
    { body: "#475569", accent: "#F97316" }, // Matte Gunmetal
    { body: "#111827", accent: "#E2E8F0" }, // Matte Stealth Black
  ],
  nmax: [
    { body: "#1E3A8A", accent: "#CBD5E1" }, // Matte Dark Blue + Silver Boomerang
    { body: "#334155", accent: "#E2E8F0" }, // Matte Dark Gray
    { body: "#065F46", accent: "#D1D5DB" }, // Matte Emerald
  ],
  sportsbike: [
    { body: "#16A34A", accent: "#111827" }, // Ninja Lime Green
    { body: "#DC2626", accent: "#F8FAFC" }, // CBR Crimson
    { body: "#2563EB", accent: "#F8FAFC" }, // R15 Racing Blue
  ],
};

const ALL_MODELS: readonly MotorcycleModelId[] = [
  "pcx",
  "aerox",
  "click160",
  "nmax",
  "sportsbike",
];

const RIDER_POOL: readonly MotorcycleRiderBrand[] = [
  "move-it",
  "joyride",
  "angkas",
  "move-it",
  "joyride",
  "angkas",
  "civilian",
  "civilian",
];

/**
 * Generates a randomized Philippine motorcycle fleet mixing Honda PCX, Yamaha Aerox,
 * Honda Click 160, Yamaha NMAX, and Sportsbikes, with Move It, JoyRide, Angkas,
 * and civilian riders. Accepts an optional RNG for deterministic tests.
 */
export function generateRandomMotorcycleFleet(
  count: number,
  rng: () => number = Math.random,
): MotorcycleSpawnSpec[] {
  // Shuffle all 5 iconic models first so every model is guaranteed representation when count >= 5
  const shuffledModels = [...ALL_MODELS];
  for (let i = shuffledModels.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffledModels[i]!;
    shuffledModels[i] = shuffledModels[j]!;
    shuffledModels[j] = tmp;
  }

  // Guarantee at least one Move It, JoyRide, and Angkas rider in roaming fleets
  const guaranteedRiders: MotorcycleRiderBrand[] = [
    "move-it",
    "joyride",
    "angkas",
  ];
  const fleet: MotorcycleSpawnSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const model =
      i < shuffledModels.length
        ? shuffledModels[i]!
        : ALL_MODELS[Math.floor(rng() * ALL_MODELS.length)]!;
    const palettes = MODEL_PALETTES[model];
    const pal = palettes[Math.floor(rng() * palettes.length)]!;
    const rider: MotorcycleRiderBrand =
      model === "sportsbike"
        ? rng() < 0.35
          ? "move-it"
          : "civilian"
        : i < guaranteedRiders.length
          ? guaranteedRiders[i]!
          : RIDER_POOL[Math.floor(rng() * RIDER_POOL.length)]!;
    const hasTopBox =
      model !== "sportsbike" &&
      (rider === "joyride" || (rider !== "civilian" && rng() < 0.45));
    fleet.push({
      model,
      rider,
      bodyColor: pal.body,
      accentColor: pal.accent,
      hasTopBox,
    });
  }
  return fleet;
}

function createRiderVestTexture(
  three: typeof THREE,
  brand: Exclude<MotorcycleRiderBrand, "civilian">,
  anisotropy: number,
): THREE.CanvasTexture {
  const palette =
    brand === "move-it"
      ? { bg: "#DC2626", stripe: "#111827", text: "#FFFFFF", label: "MOVE IT" }
      : brand === "joyride"
        ? { bg: "#1D4ED8", stripe: "#FACC15", text: "#FACC15", label: "JOYRIDE" }
        : { bg: "#00A8E8", stripe: "#FACC15", text: "#FFFFFF", label: "ANGKAS" };

  return makeCanvasTexture(
    three,
    128,
    96,
    (ctx) => {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, 128, 96);
      ctx.fillStyle = palette.stripe;
      ctx.fillRect(0, 10, 128, 12);
      ctx.fillRect(0, 74, 128, 12);
      ctx.fillStyle = palette.text;
      ctx.font = "900 22px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(palette.label, 64, 48);
    },
    { anisotropy },
  );
}

/**
 * Builds an articulated 3D Philippine motorcycle (+ optional seated TNVS/civilian rider).
 * Oriented with forward along `+Z` so `group.rotation.y = Math.atan2(dx, dz)` steers cleanly.
 */
export function buildMotorcycleMesh(
  three: typeof THREE,
  spec: MotorcycleSpawnSpec,
  includeRider: boolean,
  anisotropy: number,
): BuiltMotorcycle {
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  const bodyMat = new three.MeshStandardMaterial({
    color: spec.bodyColor,
    roughness: 0.3,
    metalness: 0.35,
  });
  const accentMat = new three.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.35,
    metalness: 0.45,
  });
  const darkMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    roughness: 0.2,
    metalness: 0.8,
  });
  const glassMat = new three.MeshStandardMaterial({
    color: "#0F172A",
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });
  const headlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FEF08A",
    emissiveIntensity: 0.4,
    roughness: 0.18,
  });
  const taillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.45,
    roughness: 0.22,
  });

  const isSport = spec.model === "sportsbike";
  const isMaxi = spec.model === "pcx" || spec.model === "nmax";
  const wheelR = isSport ? 0.25 : 0.21;
  const wheelW = isSport ? 0.13 : 0.11;
  const wheelBaseHalf = isMaxi ? 0.56 : isSport ? 0.58 : 0.5;

  // Spinning wheel pivots (forward +Z -> spin around local X)
  const makeWheel = (zPos: number): THREE.Group => {
    const pivot = new three.Group();
    pivot.position.set(0, wheelR, zPos);
    const tire = new three.Mesh(
      new three.CylinderGeometry(wheelR, wheelR, wheelW, 12),
      darkMat,
    );
    tire.rotation.z = Math.PI / 2;
    pivot.add(tire);
    const rim = new three.Mesh(
      new three.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, wheelW + 0.015, 8),
      spec.model === "aerox" ? accentMat : chromeMat,
    );
    rim.rotation.z = Math.PI / 2;
    pivot.add(rim);
    group.add(pivot);
    return pivot;
  };
  const frontWheel = makeWheel(wheelBaseHalf);
  const rearWheel = makeWheel(-wheelBaseHalf);

  // Lower chassis / underbelly + exhaust muffler
  const chassis = new three.Mesh(
    new three.BoxGeometry(0.28, 0.2, wheelBaseHalf * 1.65),
    darkMat,
  );
  chassis.position.set(0, wheelR + 0.06, 0);
  bodyPivot.add(chassis);

  const exhaust = new three.Mesh(
    new three.CylinderGeometry(0.045, 0.055, 0.48, 7),
    chromeMat,
  );
  exhaust.rotation.x = Math.PI / 2 - (isSport ? 0.28 : 0.14);
  exhaust.position.set(0.2, wheelR + 0.12, -0.34);
  bodyPivot.add(exhaust);

  if (isSport) {
    // Supersport full aerodynamic fairing, sculpted fuel tank, upswept tail & bubble screen
    const fairing = new three.Mesh(new three.BoxGeometry(0.38, 0.44, 0.72), bodyMat);
    fairing.position.set(0, 0.54, 0.26);
    fairing.castShadow = true;
    bodyPivot.add(fairing);
    const tank = new three.Mesh(new three.BoxGeometry(0.34, 0.26, 0.46), bodyMat);
    tank.position.set(0, 0.76, 0.12);
    bodyPivot.add(tank);
    const tail = new three.Mesh(new three.BoxGeometry(0.28, 0.2, 0.54), accentMat);
    tail.position.set(0, 0.74, -0.42);
    tail.rotation.x = -0.22;
    bodyPivot.add(tail);
    const bubble = new three.Mesh(new three.BoxGeometry(0.3, 0.26, 0.22), glassMat);
    bubble.position.set(0, 0.88, 0.52);
    bubble.rotation.x = 0.62;
    bodyPivot.add(bubble);
    const seat = new three.Mesh(new three.BoxGeometry(0.26, 0.09, 0.46), seatMat);
    seat.position.set(0, 0.68, -0.22);
    bodyPivot.add(seat);
  } else {
    // Scooter silhouette tailored per model (PCX / Aerox / Click 160 / NMAX)
    const frontShieldH = isMaxi ? 0.58 : 0.52;
    const frontShield = new three.Mesh(
      new three.BoxGeometry(isMaxi ? 0.4 : 0.35, frontShieldH, 0.34),
      bodyMat,
    );
    frontShield.position.set(0, 0.54, wheelBaseHalf - 0.1);
    frontShield.rotation.x = -0.24;
    frontShield.castShadow = true;
    bodyPivot.add(frontShield);

    // Rear sculpted body cowl + seat
    const rearBody = new three.Mesh(
      new three.BoxGeometry(isMaxi ? 0.38 : 0.33, 0.34, 0.76),
      bodyMat,
    );
    rearBody.position.set(0, 0.5, -0.22);
    rearBody.castShadow = true;
    bodyPivot.add(rearBody);

    const seat = new three.Mesh(
      new three.BoxGeometry(isMaxi ? 0.32 : 0.28, 0.12, 0.68),
      seatMat,
    );
    seat.position.set(0, 0.69, -0.2);
    bodyPivot.add(seat);

    // Model-distinctive signature parts
    if (isMaxi) {
      // Tall smoked touring windscreen (PCX & NMAX hallmark)
      const screen = new three.Mesh(
        new three.BoxGeometry(0.34, 0.32, 0.05),
        glassMat,
      );
      screen.position.set(0, 0.96, wheelBaseHalf - 0.14);
      screen.rotation.x = -0.45;
      bodyPivot.add(screen);
    }
    if (spec.model === "nmax") {
      // NMAX signature metallic silver side boomerang trim
      for (const sx of [-0.2, 0.2]) {
        const boom = new three.Mesh(new three.BoxGeometry(0.04, 0.14, 0.58), accentMat);
        boom.position.set(sx, 0.52, -0.05);
        boom.rotation.x = 0.22;
        bodyPivot.add(boom);
      }
    } else if (spec.model === "aerox") {
      // Aerox twin gold rear shock reservoirs + sharp angular nose stripe
      const goldMat = new three.MeshStandardMaterial({
        color: "#FACC15",
        roughness: 0.25,
        metalness: 0.75,
      });
      for (const sx of [-0.15, 0.15]) {
        const shock = new three.Mesh(new three.CylinderGeometry(0.028, 0.028, 0.3, 6), goldMat);
        shock.position.set(sx, 0.38, -0.44);
        shock.rotation.x = 0.32;
        bodyPivot.add(shock);
      }
      const noseAccent = new three.Mesh(new three.BoxGeometry(0.36, 0.14, 0.22), accentMat);
      noseAccent.position.set(0, 0.64, wheelBaseHalf - 0.02);
      bodyPivot.add(noseAccent);
    } else if (spec.model === "click160") {
      // Honda Click 160 flat commuter step-through footboard + rear grab rail
      const footboard = new three.Mesh(new three.BoxGeometry(0.34, 0.06, 0.42), darkMat);
      footboard.position.set(0, 0.31, 0.14);
      bodyPivot.add(footboard);
      const grab = new three.Mesh(new three.BoxGeometry(0.3, 0.04, 0.18), accentMat);
      grab.position.set(0, 0.72, -0.58);
      bodyPivot.add(grab);
    }
  }

  // Handlebars, headlight & taillight
  const bars = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.58, 6), chromeMat);
  bars.rotation.z = Math.PI / 2;
  bars.position.set(0, isSport ? 0.82 : 0.88, wheelBaseHalf - 0.22);
  bodyPivot.add(bars);

  const headlight = new three.Mesh(new three.BoxGeometry(0.24, 0.11, 0.06), headlightMat);
  headlight.position.set(0, 0.64, wheelBaseHalf + 0.06);
  bodyPivot.add(headlight);

  const taillight = new three.Mesh(new three.BoxGeometry(0.22, 0.08, 0.05), taillightMat);
  taillight.position.set(0, 0.62, -wheelBaseHalf - 0.04);
  bodyPivot.add(taillight);

  // Optional TNVS rear top box (JoyRide blue/yellow or Move It red or black commuter box)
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
      new three.BoxGeometry(0.36, 0.32, 0.36),
      new three.MeshLambertMaterial({ color: boxColor }),
    );
    box.position.set(0, 0.9, -wheelBaseHalf - 0.06);
    box.castShadow = true;
    bodyPivot.add(box);
  }

  // Optional Seated Rider (Move It / JoyRide / Angkas / Civilian)
  if (includeRider) {
    const riderGroup = new three.Group();
    const vestColor =
      spec.rider === "move-it"
        ? "#DC2626"
        : spec.rider === "joyride"
          ? "#1D4ED8"
          : spec.rider === "angkas"
            ? "#00A8E8"
            : "#334155";
    const helmetColor =
      spec.rider === "move-it"
        ? "#B91C1C"
        : spec.rider === "joyride"
          ? "#FACC15"
          : spec.rider === "angkas"
            ? "#00A8E8"
            : "#1E293B";

    const vestMat = new three.MeshLambertMaterial({ color: vestColor });
    const jeansMat = new three.MeshLambertMaterial({ color: "#1E293B" });
    const helmetMat = new three.MeshStandardMaterial({
      color: helmetColor,
      roughness: 0.25,
      metalness: 0.2,
    });

    // Legs & boots seated astride the bike
    for (const lx of [-0.14, 0.14]) {
      const leg = new three.Mesh(new three.BoxGeometry(0.11, 0.38, 0.18), jeansMat);
      leg.position.set(lx, 0.56, 0.04);
      leg.rotation.x = isSport ? -0.45 : 0.25;
      riderGroup.add(leg);
    }

    // Torso (with branded TNVS back jacket graphic for Move It / JoyRide / Angkas!)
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
    const torso = new three.Mesh(new three.BoxGeometry(0.34, 0.44, 0.22), torsoMats);
    torso.position.set(0, isSport ? 0.94 : 0.98, -0.14);
    torso.rotation.x = isSport ? 0.46 : 0.14;
    torso.castShadow = true;
    riderGroup.add(torso);

    // Arms reaching forward to grips
    for (const ax of [-0.21, 0.21]) {
      const arm = new three.Mesh(new three.BoxGeometry(0.09, 0.09, 0.44), vestMat);
      arm.position.set(ax, isSport ? 0.9 : 0.96, 0.1);
      arm.rotation.x = 0.24;
      riderGroup.add(arm);
    }

    // Helmet + dark visor
    const helmet = new three.Mesh(new three.SphereGeometry(0.165, 10, 8), helmetMat);
    helmet.position.set(0, isSport ? 1.24 : 1.32, isSport ? -0.01 : -0.1);
    helmet.castShadow = true;
    riderGroup.add(helmet);

    const visor = new three.Mesh(new three.BoxGeometry(0.24, 0.085, 0.1), darkMat);
    visor.position.set(0, isSport ? 1.24 : 1.32, isSport ? 0.11 : 0.02);
    riderGroup.add(visor);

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
