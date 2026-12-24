import type * as THREE from "three";
import type { VehicleSharedTextureCache } from "@/lib/world/outdoors/jeepney-textures";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export type MotorcycleModelId =
  | "pcx"
  | "aerox"
  | "click160"
  | "nmax"
  | "sportsbike"
  | "tricycle";

export type MotorcycleRiderBrand =
  | "move-it"
  | "joyride"
  | "angkas"
  | "civilian"
  | "kamote";

export interface MotorcycleModelSpec {
  readonly id: MotorcycleModelId;
  readonly displayName: string;
  readonly badgeText: string;
  readonly category: "Maxi-Scooter" | "Sport Scooter" | "Commuter" | "Supersport" | "TODA Tricycle";
  readonly stance: "scooter" | "sport";
  readonly topSpeed: number;
  readonly accel: number;
  readonly wheelbaseHalf: number;
  readonly wheelRadius: number;
  readonly tireTube: number;
  readonly seatY: number;
  readonly seatZ: number;
  readonly barY: number;
  readonly barZ: number;
  readonly bodyWidth: number;
  readonly palettes: ReadonlyArray<{ body: string; accent: string; rim: string }>;
}

export interface MotorcycleSpawnSpec {
  readonly model: MotorcycleModelId;
  readonly rider: MotorcycleRiderBrand;
  readonly bodyColor: string;
  readonly accentColor: string;
  readonly rimColor: string;
  readonly hasTopBox: boolean;
  readonly plateCode: string;
}

export const MOTORCYCLE_MODEL_SPECS: Record<MotorcycleModelId, MotorcycleModelSpec> = {
  pcx: {
    id: "pcx",
    displayName: "Honda PCX 160",
    badgeText: "PCX 160",
    category: "Maxi-Scooter",
    stance: "scooter",
    topSpeed: 590,
    accel: 680,
    wheelbaseHalf: 0.68,
    wheelRadius: 0.25,
    tireTube: 0.072,
    seatY: 0.72,
    seatZ: -0.18,
    barY: 0.99,
    barZ: 0.44,
    bodyWidth: 0.44,
    palettes: [
      { body: "#F8FAFC", accent: "#94A3B8", rim: "#CBD5E1" },
      { body: "#1E293B", accent: "#D4AF37", rim: "#D4AF37" },
      { body: "#881337", accent: "#E2E8F0", rim: "#CBD5E1" },
    ],
  },
  aerox: {
    id: "aerox",
    displayName: "Yamaha Aerox 155",
    badgeText: "AEROX 155",
    category: "Sport Scooter",
    stance: "scooter",
    topSpeed: 640,
    accel: 780,
    wheelbaseHalf: 0.67,
    wheelRadius: 0.265,
    tireTube: 0.088,
    seatY: 0.77,
    seatZ: -0.2,
    barY: 0.99,
    barZ: 0.45,
    bodyWidth: 0.43,
    palettes: [
      { body: "#1D4ED8", accent: "#FACC15", rim: "#FACC15" },
      { body: "#18181B", accent: "#06B6D4", rim: "#06B6D4" },
      { body: "#DC2626", accent: "#F8FAFC", rim: "#FACC15" },
    ],
  },
  click160: {
    id: "click160",
    displayName: "Honda Click 160",
    badgeText: "CLICK 160",
    category: "Commuter",
    stance: "scooter",
    topSpeed: 575,
    accel: 720,
    wheelbaseHalf: 0.63,
    wheelRadius: 0.24,
    tireTube: 0.074,
    seatY: 0.74,
    seatZ: -0.22,
    barY: 0.97,
    barZ: 0.42,
    bodyWidth: 0.38,
    palettes: [
      { body: "#B91C1C", accent: "#1F2937", rim: "#94A3B8" },
      { body: "#475569", accent: "#F97316", rim: "#CBD5E1" },
      { body: "#111827", accent: "#EAB308", rim: "#EAB308" },
    ],
  },
  nmax: {
    id: "nmax",
    displayName: "Yamaha NMAX 155",
    badgeText: "NMAX 155",
    category: "Maxi-Scooter",
    stance: "scooter",
    topSpeed: 610,
    accel: 710,
    wheelbaseHalf: 0.69,
    wheelRadius: 0.25,
    tireTube: 0.078,
    seatY: 0.74,
    seatZ: -0.18,
    barY: 1.0,
    barZ: 0.45,
    bodyWidth: 0.46,
    palettes: [
      { body: "#1E3A8A", accent: "#E2E8F0", rim: "#D4AF37" },
      { body: "#334155", accent: "#F1F5F9", rim: "#CBD5E1" },
      { body: "#065F46", accent: "#E2E8F0", rim: "#D4AF37" },
    ],
  },
  sportsbike: {
    id: "sportsbike",
    displayName: "Supersport R15 / Ninja",
    badgeText: "R15 · NINJA",
    category: "Supersport",
    stance: "sport",
    topSpeed: 720,
    accel: 900,
    wheelbaseHalf: 0.73,
    wheelRadius: 0.295,
    tireTube: 0.092,
    seatY: 0.81,
    seatZ: -0.23,
    barY: 0.88,
    barZ: 0.4,
    bodyWidth: 0.44,
    palettes: [
      { body: "#16A34A", accent: "#111827", rim: "#22C55E" },
      { body: "#2563EB", accent: "#F8FAFC", rim: "#2563EB" },
      { body: "#DC2626", accent: "#F8FAFC", rim: "#18181B" },
    ],
  },
  tricycle: {
    id: "tricycle",
    displayName: "OJT-TODA Tricycle 125",
    badgeText: "OJT-TODA",
    category: "TODA Tricycle",
    stance: "scooter",
    topSpeed: 520,
    accel: 610,
    wheelbaseHalf: 0.62,
    wheelRadius: 0.24,
    tireTube: 0.068,
    seatY: 0.76,
    seatZ: -0.26,
    barY: 0.98,
    barZ: 0.52,
    bodyWidth: 1.24,
    palettes: [
      { body: "#DC2626", accent: "#FACC15", rim: "#E2E8F0" },
      { body: "#1D4ED8", accent: "#FACC15", rim: "#E2E8F0" },
      { body: "#15803D", accent: "#F8FAFC", rim: "#E2E8F0" },
    ],
  },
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

export function createShowcaseMotorcycleSpec(
  model: MotorcycleModelId,
  paletteIdx = 0,
): MotorcycleSpawnSpec {
  const info = MOTORCYCLE_MODEL_SPECS[model];
  const pal = info.palettes[paletteIdx % info.palettes.length]!;
  const plateMap: Record<MotorcycleModelId, string> = {
    pcx: "PCX 160",
    aerox: "ARX 155",
    click160: "CLK 160",
    nmax: "NMX 155",
    sportsbike: "R15 486",
    tricycle: "TODA 07",
  };
  return {
    model,
    rider: "civilian",
    bodyColor: pal.body,
    accentColor: pal.accent,
    rimColor: pal.rim,
    hasTopBox: false,
    plateCode: plateMap[model],
  };
}

export function generateRandomMotorcycleFleet(
  count: number,
  rng: () => number = Math.random,
): MotorcycleSpawnSpec[] {
  const shuffledModels = [...ALL_MODELS];
  for (let i = shuffledModels.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffledModels[i]!;
    shuffledModels[i] = shuffledModels[j]!;
    shuffledModels[j] = tmp;
  }

  const guaranteedRiders: MotorcycleRiderBrand[] = [
    "move-it",
    "joyride",
    "angkas",
  ];
  let guaranteedIdx = 0;
  const fleet: MotorcycleSpawnSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const model =
      i < shuffledModels.length
        ? shuffledModels[i]!
        : ALL_MODELS[Math.floor(rng() * ALL_MODELS.length)]!;
    const palettes = MOTORCYCLE_MODEL_SPECS[model].palettes;
    const pal = palettes[Math.floor(rng() * palettes.length)]!;
    const rider: MotorcycleRiderBrand =
      model === "sportsbike"
        ? rng() < 0.3
          ? "move-it"
          : "civilian"
        : guaranteedIdx < guaranteedRiders.length
          ? guaranteedRiders[guaranteedIdx++]!
          : RIDER_POOL[Math.floor(rng() * RIDER_POOL.length)]!;
    const hasTopBox =
      model !== "sportsbike" &&
      (rider === "joyride" || (rider !== "civilian" && rng() < 0.45));
    const plateNum = 100 + Math.floor(rng() * 899);
    fleet.push({
      model,
      rider,
      bodyColor: pal.body,
      accentColor: pal.accent,
      rimColor: pal.rim,
      hasTopBox,
      plateCode: `NCR ${plateNum}`,
    });
  }
  return fleet;
}

export function createBikeBadgeTexture(
  three: typeof THREE,
  model: MotorcycleModelId,
  accentColor: string,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): THREE.CanvasTexture {
  const key = `${model}:${accentColor}`;
  const cached = texCache?.bikeBadgeByKey.get(key);
  if (cached) return cached;
  const info = MOTORCYCLE_MODEL_SPECS[model];
  const tex = makeCanvasTexture(
    three,
    128,
    40,
    (ctx) => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.fillRect(0, 0, 128, 40);
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, 0, 9, 40);
      ctx.fillRect(0, 34, 128, 6);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 18px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(info.badgeText, 68, 19, 110);
    },
    { anisotropy },
  );
  texCache?.bikeBadgeByKey.set(key, tex);
  return tex;
}

export function createPhPlateTexture(
  three: typeof THREE,
  plateText: string,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): THREE.CanvasTexture {
  const cached = texCache?.plateByCode.get(plateText);
  if (cached) return cached;
  const tex = makeCanvasTexture(
    three,
    96,
    48,
    (ctx) => {
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(0, 0, 96, 48);
      ctx.fillStyle = "#1D4ED8";
      ctx.fillRect(0, 0, 96, 10);
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, 93, 45);
      ctx.fillStyle = "#0F172A";
      ctx.font = "900 18px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(plateText, 48, 30, 86);
    },
    { anisotropy },
  );
  texCache?.plateByCode.set(plateText, tex);
  return tex;
}

export function createKamoteMotorcycleSpec(idx: number): MotorcycleSpawnSpec {
  const isAerox = idx % 2 === 0;
  return {
    model: isAerox ? "aerox" : "click160",
    rider: "kamote",
    bodyColor: isAerox ? "#F97316" : "#84CC16",
    accentColor: "#FACC15",
    rimColor: "#EC4899",
    hasTopBox: false,
    plateCode: isAerox ? "BENG 99" : "KMT 404",
  };
}

export function createRiderVestTexture(
  three: typeof THREE,
  brand: Exclude<MotorcycleRiderBrand, "civilian">,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): THREE.CanvasTexture {
  const cached = texCache?.riderVestByBrand.get(brand);
  if (cached) return cached;
  const palette =
    brand === "move-it"
      ? { bg: "#DC2626", stripe: "#111827", text: "#FFFFFF", label: "MOVE IT" }
      : brand === "joyride"
        ? { bg: "#1D4ED8", stripe: "#FACC15", text: "#FACC15", label: "JOYRIDE" }
        : brand === "kamote"
          ? { bg: "#F59E0B", stripe: "#DC2626", text: "#111827", label: "KAMOTE" }
          : { bg: "#00A8E8", stripe: "#FACC15", text: "#FFFFFF", label: "ANGKAS" };

  const tex = makeCanvasTexture(
    three,
    96,
    64,
    (ctx) => {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, 96, 64);
      ctx.fillStyle = palette.stripe;
      ctx.fillRect(0, 7, 96, 8);
      ctx.fillRect(0, 49, 96, 8);
      ctx.fillStyle = palette.text;
      ctx.font = "900 16px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(palette.label, 48, 32, 86);
    },
    { anisotropy },
  );
  texCache?.riderVestByBrand.set(brand, tex);
  return tex;
}
