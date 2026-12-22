/**
 * Playable Karting GP Chassis Roster (6 distinct classes matching the 6-kart grid,
 * each with unique 3D body kit, physics stats, and rechargeable Beach Buggy-style Signature Ability).
 * Pure data — zero Three.js imports.
 */

export type KartChassisId =
  | "apex-f1"
  | "drift-gt"
  | "jeepney-turbo"
  | "cyber-blade"
  | "baja-buggy"
  | "neon-hypercar";

export interface KartChassisSpec {
  readonly id: KartChassisId;
  readonly name: string;
  readonly shortName: string;
  readonly roleTag: string;
  readonly tagline: string;
  readonly abilityName: string;
  readonly abilityDesc: string;
  readonly bodyHex: string;
  readonly accentHex: string;
  readonly numberText: string;
  /** Top speed offset in kph relative to BASE_MAX_KPH (98). */
  readonly topSpeedDeltaKph: number;
  /** Acceleration multiplier (0.85..1.20). */
  readonly accelMult: number;
  /** Drift charge speed & cornering bite multiplier. */
  readonly driftMult: number;
  /** Off-road & gravel speed retention multiplier. */
  readonly offroadMult: number;
  /** Boost duration & trick burst multiplier. */
  readonly boostMult: number;
  /** Steering agility & turn-in bite multiplier (0.88..1.18). */
  readonly steerMult: number;
  /** Drift visual slip & wide-arc cornering factor (0.86..1.24). */
  readonly driftSlipMult: number;
  /** Ramp & Mega Cannon jump height multiplier (0.94..1.26). */
  readonly jumpMult: number;
  /** Heavy chassis flag: wins neutral bumps & resists cone pushback. */
  readonly heavyBumper: boolean;
  /** UI stat bars (1..100). */
  readonly stats: {
    readonly speed: number;
    readonly accel: number;
    readonly drift: number;
    readonly offroad: number;
  };
}

export const KART_CHASSIS_IDS: readonly KartChassisId[] = [
  "apex-f1",
  "drift-gt",
  "jeepney-turbo",
  "cyber-blade",
  "baja-buggy",
  "neon-hypercar",
] as const;

export const KART_CHASSIS_CATALOG: Readonly<Record<KartChassisId, KartChassisSpec>> = {
  "apex-f1": {
    id: "apex-f1",
    name: "Apex F1-01",
    shortName: "Apex F1",
    roleTag: "BALANCED",
    tagline: "Open-wheel GP racer with razor-sharp balance across every circuit.",
    abilityName: "DRS Overboost",
    abilityDesc: "2.6s 136 kph aero surge with tightened cornering grip.",
    bodyHex: "#EF4444",
    accentHex: "#F8FAFC",
    numberText: "01",
    topSpeedDeltaKph: 0,
    accelMult: 1.0,
    driftMult: 1.0,
    offroadMult: 1.0,
    boostMult: 1.0,
    steerMult: 1.0,
    driftSlipMult: 1.0,
    jumpMult: 1.0,
    heavyBumper: false,
    stats: { speed: 78, accel: 76, drift: 78, offroad: 68 },
  },
  "drift-gt": {
    id: "drift-gt",
    name: "Touge Drift GT",
    shortName: "Drift GT",
    roleTag: "CORNERING",
    tagline: "Widebody touge machine with rapid Ultra-Turbo drift charge and agile bite.",
    abilityName: "Instant Ultra-Drift",
    abilityDesc: "Fills drift gauge to Stage 3 Ultra-Turbo & fires a 134 kph snap boost.",
    bodyHex: "#10B981",
    accentHex: "#FACC15",
    numberText: "86",
    topSpeedDeltaKph: -3,
    accelMult: 1.14,
    driftMult: 1.25,
    offroadMult: 1.06,
    boostMult: 1.05,
    steerMult: 1.18,
    driftSlipMult: 1.24,
    jumpMult: 1.02,
    heavyBumper: false,
    stats: { speed: 72, accel: 92, drift: 98, offroad: 74 },
  },
  "jeepney-turbo": {
    id: "jeepney-turbo",
    name: "Jeepney Turbo",
    shortName: "Jeepney",
    roleTag: "HEAVY TANK",
    tagline: "Chromed Pinoy muscle kart: highest top speed, off-road grip & bash bumper.",
    abilityName: "Chrome Ram Wave",
    abilityDesc: "Radial shockwave knocks nearby rivals aside + 3.2s shield armor.",
    bodyHex: "#F59E0B",
    accentHex: "#DC2626",
    numberText: "69",
    topSpeedDeltaKph: 7,
    accelMult: 0.91,
    driftMult: 0.9,
    offroadMult: 1.38,
    boostMult: 0.96,
    steerMult: 0.88,
    driftSlipMult: 0.86,
    jumpMult: 0.94,
    heavyBumper: true,
    stats: { speed: 96, accel: 66, drift: 64, offroad: 98 },
  },
  "cyber-blade": {
    id: "cyber-blade",
    name: "BGC Cyber Blade",
    shortName: "Cyber Blade",
    roleTag: "AERO BOOST",
    tagline: "Futuristic twin-fang prototype with extended nitro & aerial trick boosts.",
    abilityName: "Phase Blink",
    abilityDesc: "Instant 24m forward warp dash phasing cleanly past obstacles.",
    bodyHex: "#0EA5E9",
    accentHex: "#F472B6",
    numberText: "99",
    topSpeedDeltaKph: 4,
    accelMult: 1.07,
    driftMult: 1.08,
    offroadMult: 0.94,
    boostMult: 1.22,
    steerMult: 1.1,
    driftSlipMult: 1.08,
    jumpMult: 1.12,
    heavyBumper: false,
    stats: { speed: 90, accel: 84, drift: 86, offroad: 62 },
  },
  "baja-buggy": {
    id: "baja-buggy",
    name: "Baja Dune Buggy",
    shortName: "Baja Buggy",
    roleTag: "OFF-ROAD",
    tagline: "Beach Buggy roll-cage jumper built to dominate shortcuts, gravel & big air.",
    abilityName: "Dune Hopper",
    abilityDesc: "High-arc jump launch + 4.0s 100% off-road & shortcut speed immunity.",
    bodyHex: "#F97316",
    accentHex: "#38BDF8",
    numberText: "44",
    topSpeedDeltaKph: -1,
    accelMult: 1.12,
    driftMult: 1.04,
    offroadMult: 1.48,
    boostMult: 1.12,
    steerMult: 1.08,
    driftSlipMult: 1.1,
    jumpMult: 1.26,
    heavyBumper: false,
    stats: { speed: 76, accel: 88, drift: 82, offroad: 100 },
  },
  "neon-hypercar": {
    id: "neon-hypercar",
    name: "Neon Hypercar",
    shortName: "Hypercar",
    roleTag: "TOP SPEED",
    tagline: "Low-slung Le Mans plasma coupe with blinding straight-line pace.",
    abilityName: "Overclock Surge",
    abilityDesc: "3.2s 140 kph plasma burst + instant +3 Golden Coins.",
    bodyHex: "#8B5CF6",
    accentHex: "#22D3EE",
    numberText: "07",
    topSpeedDeltaKph: 8,
    accelMult: 1.02,
    driftMult: 0.96,
    offroadMult: 0.88,
    boostMult: 1.18,
    steerMult: 0.96,
    driftSlipMult: 0.92,
    jumpMult: 1.0,
    heavyBumper: false,
    stats: { speed: 100, accel: 82, drift: 74, offroad: 56 },
  },
};

export function getKartChassisSpec(id?: KartChassisId): KartChassisSpec {
  return KART_CHASSIS_CATALOG[id ?? "apex-f1"] ?? KART_CHASSIS_CATALOG["apex-f1"];
}
