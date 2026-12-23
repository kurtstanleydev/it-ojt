import type { FullCourtPosition } from "@/lib/world/basketball/fullcourt-types";

export interface RoleArchetypeSpec {
  readonly pos: FullCourtPosition;
  readonly title: string;
  readonly shortDesc: string;
  readonly heightScale: number;
  readonly shoulderScale: number;
  readonly speedMult: number;
  readonly accelMult: number;
  readonly threeBoost: number;
  readonly paintBoost: number;
  readonly blockReach: number;
  readonly reboundReach: number;
  readonly screenPower: number;
  readonly isRimProtector: boolean;
  readonly isPerimeterShooter: boolean;
}

export const ROLE_ORDER: readonly FullCourtPosition[] = ["PG", "SG", "SF", "PF", "C"];

export const ROLE_SPECS: Readonly<Record<FullCourtPosition, RoleArchetypeSpec>> = {
  PG: {
    pos: "PG",
    title: "Playmaker",
    shortDesc: "Fastest handles, elite passing & Pick & Roll",
    heightScale: 0.96,
    shoulderScale: 0.96,
    speedMult: 1.09,
    accelMult: 1.18,
    threeBoost: 0.04,
    paintBoost: -0.02,
    blockReach: 0.88,
    reboundReach: 0.95,
    screenPower: 0.72,
    isRimProtector: false,
    isPerimeterShooter: true,
  },
  SG: {
    pos: "SG",
    title: "Sharpshooter",
    shortDesc: "Deadly 3PT spacing & off-ball catch-and-shoot",
    heightScale: 1.0,
    shoulderScale: 0.99,
    speedMult: 1.04,
    accelMult: 1.1,
    threeBoost: 0.1,
    paintBoost: 0,
    blockReach: 0.94,
    reboundReach: 0.98,
    screenPower: 0.8,
    isRimProtector: false,
    isPerimeterShooter: true,
  },
  SF: {
    pos: "SF",
    title: "Two-Way Wing",
    shortDesc: "Explosive slasher, backdoor cuts & wing defense",
    heightScale: 1.05,
    shoulderScale: 1.03,
    speedMult: 1.02,
    accelMult: 1.04,
    threeBoost: 0.03,
    paintBoost: 0.06,
    blockReach: 1.05,
    reboundReach: 1.06,
    screenPower: 0.94,
    isRimProtector: false,
    isPerimeterShooter: false,
  },
  PF: {
    pos: "PF",
    title: "Stretch Four",
    shortDesc: "Hard screens, corner 3s & strong rebounding",
    heightScale: 1.09,
    shoulderScale: 1.08,
    speedMult: 0.96,
    accelMult: 0.95,
    threeBoost: 0.05,
    paintBoost: 0.07,
    blockReach: 1.14,
    reboundReach: 1.16,
    screenPower: 1.15,
    isRimProtector: true,
    isPerimeterShooter: true,
  },
  C: {
    pos: "C",
    title: "Rim Protector",
    shortDesc: "Dominant paint anchor, blocks & power dunks",
    heightScale: 1.15,
    shoulderScale: 1.14,
    speedMult: 0.91,
    accelMult: 0.88,
    threeBoost: -0.09,
    paintBoost: 0.12,
    blockReach: 1.26,
    reboundReach: 1.28,
    screenPower: 1.32,
    isRimProtector: true,
    isPerimeterShooter: false,
  },
};

export function getRoleSpec(pos?: FullCourtPosition): RoleArchetypeSpec {
  return ROLE_SPECS[pos ?? "PG"];
}
