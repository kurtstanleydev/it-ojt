import type { FpsPrimaryWeaponId, FpsWeaponId, FpsWeaponSlot } from "@/lib/world/fps/fps-types";

export interface FpsWeaponSpec {
  readonly id: FpsWeaponId;
  readonly name: string;
  readonly shortName: string;
  readonly slot: FpsWeaponSlot;
  readonly automatic: boolean;
  readonly isMelee: boolean;
  readonly hasScope: boolean;
  readonly scopeFov: number;
  readonly damage: number;
  readonly headshotMult: number;
  readonly armorPenetration: number;
  readonly fireIntervalSec: number;
  readonly magSize: number;
  readonly reserveAmmo: number;
  readonly reloadSec: number;
  readonly pellets: number;
  readonly rangeM: number;
  readonly baseSpreadRad: number;
  readonly moveSpreadRad: number;
  readonly recoilPitchRad: number;
  readonly recoilYawRad: number;
  readonly moveSpeedMult: number;
  readonly colorHex: string;
}

export const FPS_WEAPONS: Readonly<Record<FpsWeaponId, FpsWeaponSpec>> = {
  knife: {
    id: "knife",
    name: "Tactical Knife",
    shortName: "KNIFE",
    slot: 3,
    automatic: false,
    isMelee: true,
    hasScope: false,
    scopeFov: 74,
    damage: 55,
    headshotMult: 1.85,
    armorPenetration: 0.85,
    fireIntervalSec: 0.44,
    magSize: 0,
    reserveAmmo: 0,
    reloadSec: 0,
    pellets: 1,
    rangeM: 2.7,
    baseSpreadRad: 0,
    moveSpreadRad: 0,
    recoilPitchRad: 0.015,
    recoilYawRad: 0.01,
    moveSpeedMult: 1.12,
    colorHex: "#94A3B8",
  },
  deagle: {
    id: "deagle",
    name: "Desert Eagle",
    shortName: "DEAGLE",
    slot: 2,
    automatic: false,
    isMelee: false,
    hasScope: false,
    scopeFov: 68,
    damage: 46,
    headshotMult: 2.3,
    armorPenetration: 0.88,
    fireIntervalSec: 0.27,
    magSize: 7,
    reserveAmmo: 35,
    reloadSec: 1.75,
    pellets: 1,
    rangeM: 95,
    baseSpreadRad: 0.008,
    moveSpreadRad: 0.022,
    recoilPitchRad: 0.055,
    recoilYawRad: 0.016,
    moveSpeedMult: 1.0,
    colorHex: "#CBD5E1",
  },
  ak47: {
    id: "ak47",
    name: "AK-47",
    shortName: "AK-47",
    slot: 1,
    automatic: true,
    isMelee: false,
    hasScope: false,
    scopeFov: 62,
    damage: 34,
    headshotMult: 2.8,
    armorPenetration: 0.78,
    fireIntervalSec: 0.105,
    magSize: 30,
    reserveAmmo: 90,
    reloadSec: 2.15,
    pellets: 1,
    rangeM: 110,
    baseSpreadRad: 0.009,
    moveSpreadRad: 0.032,
    recoilPitchRad: 0.031,
    recoilYawRad: 0.015,
    moveSpeedMult: 0.92,
    colorHex: "#D97706",
  },
  m4a1: {
    id: "m4a1",
    name: "M4A1 Tactical",
    shortName: "M4A1",
    slot: 1,
    automatic: true,
    isMelee: false,
    hasScope: false,
    scopeFov: 60,
    damage: 29,
    headshotMult: 2.5,
    armorPenetration: 0.74,
    fireIntervalSec: 0.092,
    magSize: 30,
    reserveAmmo: 90,
    reloadSec: 2.0,
    pellets: 1,
    rangeM: 110,
    baseSpreadRad: 0.006,
    moveSpreadRad: 0.024,
    recoilPitchRad: 0.023,
    recoilYawRad: 0.011,
    moveSpeedMult: 0.95,
    colorHex: "#38BDF8",
  },
  mp5: {
    id: "mp5",
    name: "MP5-Navy",
    shortName: "MP5",
    slot: 1,
    automatic: true,
    isMelee: false,
    hasScope: false,
    scopeFov: 64,
    damage: 22,
    headshotMult: 2.1,
    armorPenetration: 0.6,
    fireIntervalSec: 0.075,
    magSize: 30,
    reserveAmmo: 120,
    reloadSec: 1.75,
    pellets: 1,
    rangeM: 75,
    baseSpreadRad: 0.011,
    moveSpreadRad: 0.014,
    recoilPitchRad: 0.016,
    recoilYawRad: 0.012,
    moveSpeedMult: 1.02,
    colorHex: "#22C55E",
  },
  shotgun: {
    id: "shotgun",
    name: "M3 Pump",
    shortName: "SHOTGUN",
    slot: 1,
    automatic: false,
    isMelee: false,
    hasScope: false,
    scopeFov: 68,
    damage: 19,
    headshotMult: 1.65,
    armorPenetration: 0.55,
    fireIntervalSec: 0.78,
    magSize: 8,
    reserveAmmo: 32,
    reloadSec: 2.25,
    pellets: 7,
    rangeM: 32,
    baseSpreadRad: 0.056,
    moveSpreadRad: 0.018,
    recoilPitchRad: 0.072,
    recoilYawRad: 0.02,
    moveSpeedMult: 0.94,
    colorHex: "#F97316",
  },
  awp: {
    id: "awp",
    name: "AWP Magnum",
    shortName: "AWP",
    slot: 1,
    automatic: false,
    isMelee: false,
    hasScope: true,
    scopeFov: 26,
    damage: 108,
    headshotMult: 2.5,
    armorPenetration: 0.96,
    fireIntervalSec: 1.32,
    magSize: 5,
    reserveAmmo: 20,
    reloadSec: 2.65,
    pellets: 1,
    rangeM: 145,
    baseSpreadRad: 0.001,
    moveSpreadRad: 0.068,
    recoilPitchRad: 0.095,
    recoilYawRad: 0.014,
    moveSpeedMult: 0.84,
    colorHex: "#10B981",
  },
};

export const FPS_PRIMARY_WEAPON_IDS: readonly FpsPrimaryWeaponId[] = [
  "ak47",
  "m4a1",
  "mp5",
  "shotgun",
  "awp",
];

export function getFpsWeaponSpec(id: FpsWeaponId): FpsWeaponSpec {
  return FPS_WEAPONS[id];
}
