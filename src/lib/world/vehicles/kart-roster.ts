/**
 * Playable Karting GP Chassis Roster (10 distinct balanced vehicles,
 * each with unique 3D body kit, physics-derived UI stats, and Signature Ability).
 * Pure data — zero Three.js imports.
 */

export type KartChassisId =
  | "apex-f1"
  | "drift-gt"
  | "jeepney-turbo"
  | "cyber-blade"
  | "baja-buggy"
  | "neon-hypercar"
  | "rally-evo"
  | "toda-trike"
  | "muscle-v8"
  | "hover-glider"
  | "formula-e"
  | "monster-rig"
  | "samurai-bike"
  | "sari-cart";

export type KartChassisCategory = "speed" | "drift" | "offroad" | "heavy";

export interface KartChassisPhysicsStats {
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
}

export interface KartChassisSpec extends KartChassisPhysicsStats {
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
  /** UI stat bars (1..100) derived 1:1 from the true physics multipliers above. */
  readonly stats: {
    readonly speed: number;
    readonly accel: number;
    readonly drift: number;
    readonly offroad: number;
  };
}

function clampStat(v: number, min = 50, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/** Computes truthful 0..100 UI stat bars directly from actual physics multipliers. */
export function deriveTrueChassisStats(p: KartChassisPhysicsStats): KartChassisSpec["stats"] {
  return {
    speed: clampStat(78 + p.topSpeedDeltaKph * 2.75, 55, 100),
    accel: clampStat(78 + (p.accelMult - 1.0) * 140, 55, 100),
    drift: clampStat(78 + (p.driftMult - 1.0) * 85 + (p.steerMult - 1.0) * 85, 55, 100),
    offroad: clampStat(72 + (p.offroadMult - 1.0) * 65 + (p.jumpMult - 1.0) * 45, 50, 100),
  };
}

function defineChassis(
  raw: Omit<KartChassisSpec, "stats">,
): KartChassisSpec {
  return { ...raw, stats: deriveTrueChassisStats(raw) };
}

export const KART_CHASSIS_IDS: readonly KartChassisId[] = [
  "apex-f1",
  "drift-gt",
  "jeepney-turbo",
  "cyber-blade",
  "baja-buggy",
  "neon-hypercar",
  "rally-evo",
  "toda-trike",
  "muscle-v8",
  "hover-glider",
  "formula-e",
  "monster-rig",
  "samurai-bike",
  "sari-cart",
] as const;

export const KART_CHASSIS_CATALOG: Readonly<Record<KartChassisId, KartChassisSpec>> = {
  "apex-f1": defineChassis({
    id: "apex-f1",
    name: "Apex F1-01",
    shortName: "Apex F1",
    roleTag: "BALANCED",
    tagline: "Open-wheel GP racer with razor-sharp balance across every circuit.",
    abilityName: "DRS Wing & Shell",
    abilityDesc: "Fires a homing shell ahead and locks razor high-speed corner grip for 3.2s.",
    bodyHex: "#EF4444",
    accentHex: "#F8FAFC",
    numberText: "01",
    topSpeedDeltaKph: 0,
    accelMult: 1.0,
    driftMult: 1.0,
    offroadMult: 1.06,
    boostMult: 1.04,
    steerMult: 1.0,
    driftSlipMult: 1.0,
    jumpMult: 1.02,
    heavyBumper: false,
  }),
  "drift-gt": defineChassis({
    id: "drift-gt",
    name: "Touge Drift GT",
    shortName: "Drift GT",
    roleTag: "CORNERING",
    tagline: "Widebody touge machine with rapid Ultra-Turbo drift charge and agile bite.",
    abilityName: "Touge Oil & Drift",
    abilityDesc: "Drops an oil slick behind you, fills Ultra-Drift, and doubles drift charge for 3.2s.",
    bodyHex: "#10B981",
    accentHex: "#FACC15",
    numberText: "86",
    topSpeedDeltaKph: -4,
    accelMult: 1.06,
    driftMult: 1.15,
    offroadMult: 0.82,
    boostMult: 1.08,
    steerMult: 1.11,
    driftSlipMult: 1.22,
    jumpMult: 0.98,
    heavyBumper: false,
  }),
  "jeepney-turbo": defineChassis({
    id: "jeepney-turbo",
    name: "Jeepney Turbo",
    shortName: "Jeepney",
    roleTag: "HEAVY TANK",
    tagline: "Chromed Pinoy muscle kart with blistering top speed, off-road grip & bash bumper.",
    abilityName: "Patok Juggernaut",
    abilityDesc: "Grows giant for 3.6s with a shield and blasts a 14m shockwave that clears enemy rockets.",
    bodyHex: "#F59E0B",
    accentHex: "#DC2626",
    numberText: "69",
    topSpeedDeltaKph: 6,
    accelMult: 0.88,
    driftMult: 0.91,
    offroadMult: 1.36,
    boostMult: 0.98,
    steerMult: 0.9,
    driftSlipMult: 0.88,
    jumpMult: 0.96,
    heavyBumper: true,
  }),
  "cyber-blade": defineChassis({
    id: "cyber-blade",
    name: "BGC Cyber Blade",
    shortName: "Cyber Blade",
    roleTag: "AERO BOOST",
    tagline: "Futuristic twin-fang prototype with extended nitro & aerial trick boosts.",
    abilityName: "Phase Blink & Decoy",
    abilityDesc: "Leaves a fake item box behind, teleports 26m ahead, and turns phantom-cloaked for 2.4s.",
    bodyHex: "#0EA5E9",
    accentHex: "#F472B6",
    numberText: "99",
    topSpeedDeltaKph: 4,
    accelMult: 1.03,
    driftMult: 1.05,
    offroadMult: 0.72,
    boostMult: 1.18,
    steerMult: 1.04,
    driftSlipMult: 1.06,
    jumpMult: 1.04,
    heavyBumper: false,
  }),
  "baja-buggy": defineChassis({
    id: "baja-buggy",
    name: "Baja Dune Buggy",
    shortName: "Baja Buggy",
    roleTag: "OFF-ROAD",
    tagline: "Roll-cage jumper built to dominate shortcuts, gravel traps & big air ramps.",
    abilityName: "Dune Hop & Springs",
    abilityDesc: "Launches skyward with 4.2s off-road immunity and drops twin spring traps behind you.",
    bodyHex: "#F97316",
    accentHex: "#38BDF8",
    numberText: "44",
    topSpeedDeltaKph: -4,
    accelMult: 1.02,
    driftMult: 0.94,
    offroadMult: 1.32,
    boostMult: 1.08,
    steerMult: 0.92,
    driftSlipMult: 1.08,
    jumpMult: 1.16,
    heavyBumper: false,
  }),
  "neon-hypercar": defineChassis({
    id: "neon-hypercar",
    name: "Neon Hypercar",
    shortName: "Hypercar",
    roleTag: "TOP SPEED",
    tagline: "Low-slung Le Mans plasma coupe with maximum straight-line pace.",
    abilityName: "Plasma Hyper-Jet",
    abilityDesc: "Engages 2.2s 160 km/h centerline jet autopilot and collects +3 Gold Coins.",
    bodyHex: "#8B5CF6",
    accentHex: "#22D3EE",
    numberText: "07",
    topSpeedDeltaKph: 8,
    accelMult: 1.01,
    driftMult: 0.98,
    offroadMult: 0.78,
    boostMult: 1.14,
    steerMult: 0.98,
    driftSlipMult: 0.94,
    jumpMult: 1.0,
    heavyBumper: false,
  }),
  "rally-evo": defineChassis({
    id: "rally-evo",
    name: "WRC Rally Evo",
    shortName: "Rally Evo",
    roleTag: "AWD LAUNCH",
    tagline: "All-wheel-drive rally rocket with explosive corner exits & gravel traction.",
    abilityName: "Anti-Lag Gravel Fan",
    abilityDesc: "Sprays 3 bananas behind you with 3.6s all-terrain immunity and +40% corner-exit accel.",
    bodyHex: "#2563EB",
    accentHex: "#FACC15",
    numberText: "22",
    topSpeedDeltaKph: -3,
    accelMult: 1.09,
    driftMult: 0.94,
    offroadMult: 1.16,
    boostMult: 1.06,
    steerMult: 0.95,
    driftSlipMult: 1.12,
    jumpMult: 1.0,
    heavyBumper: false,
  }),
  "toda-trike": defineChassis({
    id: "toda-trike",
    name: "TODA Turbo Sidecar",
    shortName: "TODA Trike",
    roleTag: "STREET KING",
    tagline: "Iconic Pinoy stainless sidecar racer with heavy ramming mass & snappy launch.",
    abilityName: "Pasada Coin Siphon",
    abilityDesc: "6s coin magnet that steals +2 Coins & slows nearby rivals, plus drops a sidecar banana.",
    bodyHex: "#16A34A",
    accentHex: "#F8FAFC",
    numberText: "88",
    topSpeedDeltaKph: -1,
    accelMult: 1.05,
    driftMult: 0.93,
    offroadMult: 1.2,
    boostMult: 1.04,
    steerMult: 0.94,
    driftSlipMult: 0.92,
    jumpMult: 1.0,
    heavyBumper: true,
  }),
  "muscle-v8": defineChassis({
    id: "muscle-v8",
    name: "Retro V8 Muscle",
    shortName: "Muscle V8",
    roleTag: "DRAG MUSCLE",
    tagline: "Supercharged blower-hood coupe with brutal straight-line torque & heavy bumper.",
    abilityName: "V8 Sonic Boomerang",
    abilityDesc: "Unleashes a 32m forward sonic sweep spinning rivals ahead plus a 142 km/h drag blast.",
    bodyHex: "#B91C1C",
    accentHex: "#F59E0B",
    numberText: "70",
    topSpeedDeltaKph: 7,
    accelMult: 1.06,
    driftMult: 0.89,
    offroadMult: 0.98,
    boostMult: 1.06,
    steerMult: 0.89,
    driftSlipMult: 1.14,
    jumpMult: 0.98,
    heavyBumper: true,
  }),
  "hover-glider": defineChassis({
    id: "hover-glider",
    name: "Aero Hover-Glider",
    shortName: "Hover-Glider",
    roleTag: "AIR GLIDER",
    tagline: "Twin-pod wing racer built for sweeping drifts, aerial boost rings & long jumps.",
    abilityName: "Aero Thermal Glide",
    abilityDesc: "High launch with 3.0s low-gravity wing glide to soar cleanly over traps and chicanes.",
    bodyHex: "#06B6D4",
    accentHex: "#E879F9",
    numberText: "11",
    topSpeedDeltaKph: 2,
    accelMult: 0.93,
    driftMult: 1.08,
    offroadMult: 0.8,
    boostMult: 1.16,
    steerMult: 1.07,
    driftSlipMult: 1.15,
    jumpMult: 1.24,
    heavyBumper: false,
  }),
  "formula-e": defineChassis({
    id: "formula-e",
    name: "Formula-E Volt",
    shortName: "Formula-E",
    roleTag: "ELECTRIC",
    tagline: "Gen3 enclosed-wheel electric open-wheeler with instant torque & razor steering.",
    abilityName: "EMP Volt Freeze",
    abilityDesc: "24m electric cryo-pulse freezes nearby rivals, strips shields, and grants a 3s shield.",
    bodyHex: "#0284C7",
    accentHex: "#34D399",
    numberText: "02",
    topSpeedDeltaKph: 1,
    accelMult: 1.1,
    driftMult: 1.07,
    offroadMult: 0.7,
    boostMult: 1.12,
    steerMult: 1.06,
    driftSlipMult: 1.04,
    jumpMult: 0.98,
    heavyBumper: false,
  }),
  "monster-rig": defineChassis({
    id: "monster-rig",
    name: "Pinoy Monster Rig",
    shortName: "Monster Rig",
    roleTag: "CRUSHER",
    tagline: "Lifted giant-tire juggernaut that flattens gravel, ramps & rival bumpers.",
    abilityName: "Earthquake Crush",
    abilityDesc: "Grows giant for 3.4s and stomps the track, launching rivals within 18m sky-high.",
    bodyHex: "#DC2626",
    accentHex: "#FACC15",
    numberText: "55",
    topSpeedDeltaKph: 1,
    accelMult: 0.91,
    driftMult: 0.92,
    offroadMult: 1.38,
    boostMult: 1.02,
    steerMult: 0.93,
    driftSlipMult: 0.9,
    jumpMult: 1.12,
    heavyBumper: true,
  }),
  "samurai-bike": defineChassis({
    id: "samurai-bike",
    name: "Akira Cyber-Trike",
    shortName: "Cyber-Trike",
    roleTag: "INTERCEPTOR",
    tagline: "Low-slung futuristic interceptor built for blistering straight-line overtakes.",
    abilityName: "Katana Shadow Cut",
    abilityDesc: "Turns phantom-cloaked for 2.8s, fires a homing shell ahead, and surges at 144 km/h.",
    bodyHex: "#E11D48",
    accentHex: "#38BDF8",
    numberText: "77",
    topSpeedDeltaKph: 6,
    accelMult: 1.06,
    driftMult: 1.01,
    offroadMult: 0.68,
    boostMult: 1.15,
    steerMult: 1.02,
    driftSlipMult: 1.08,
    jumpMult: 0.98,
    heavyBumper: false,
  }),
  "sari-cart": defineChassis({
    id: "sari-cart",
    name: "Kalesa Turbo GT",
    shortName: "Kalesa GT",
    roleTag: "FIESTA",
    tagline: "Royal Pinoy golden fiesta carriage tuned for agile handling & firework chaos.",
    abilityName: "Fiesta Chaos Barrage",
    abilityDesc: "Fires twin rockets ahead, drops a fake box behind, and ink-splats rival racers.",
    bodyHex: "#D97706",
    accentHex: "#FEF08A",
    numberText: "24",
    topSpeedDeltaKph: -2,
    accelMult: 1.05,
    driftMult: 1.01,
    offroadMult: 1.03,
    boostMult: 1.1,
    steerMult: 1.01,
    driftSlipMult: 1.06,
    jumpMult: 1.0,
    heavyBumper: false,
  }),
};

export function getKartChassisCategory(spec: KartChassisSpec): KartChassisCategory {
  if (spec.heavyBumper) return "heavy";
  if (spec.stats.offroad >= 82) return "offroad";
  if (spec.stats.drift >= 86) return "drift";
  return "speed";
}

export function getKartChassisSpec(id?: KartChassisId): KartChassisSpec {
  return KART_CHASSIS_CATALOG[id ?? "apex-f1"] ?? KART_CHASSIS_CATALOG["apex-f1"];
}
