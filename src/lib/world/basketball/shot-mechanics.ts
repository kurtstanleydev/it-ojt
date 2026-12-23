export type ShotQualityLabel =
  | "WIDE OPEN"
  | "OPEN"
  | "LIGHT CONTEST"
  | "HEAVY CONTEST"
  | "SMOTHERED";

export type ShotReleaseGrade = "GREEN" | "GOOD" | "EARLY" | "LATE";

export type DunkPackage = "tomahawk" | "two-hand" | "windmill";

export type ShotCategory = "dunk" | "layup" | "jumper" | "fadeaway" | "three";

export interface ShotWindowSpec {
  readonly greenCenter: number;
  readonly greenMin: number;
  readonly greenMax: number;
  readonly goodMin: number;
  readonly goodMax: number;
}

export interface ShotRollParams {
  readonly rng: () => number;
  readonly category: ShotCategory;
  readonly contest: number;
  readonly stamina: number;
  readonly isFatigued?: boolean;
  readonly isHotOrZone?: boolean;
  readonly styleWindowBonus?: number;
  readonly meterOff?: boolean;
  readonly practiceMode?: boolean;
}

export interface ShotEvalParams extends ShotRollParams {
  readonly meterVal: number;
  readonly window: ShotWindowSpec;
  readonly fromDx: number;
  readonly distToRim: number;
}

export interface ShotEvaluation {
  readonly grade: ShotReleaseGrade;
  readonly qualityLabel: ShotQualityLabel;
  readonly makeChance: number;
  readonly made: boolean;
  readonly perfect: boolean;
  readonly bankShot: boolean;
  readonly rimRattle: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Classifies defender contest (0..1) into clear broadcast shot-quality labels. */
export function classifyShotQuality(contest: number): ShotQualityLabel {
  if (contest < 0.14) return "WIDE OPEN";
  if (contest < 0.34) return "OPEN";
  if (contest < 0.56) return "LIGHT CONTEST";
  if (contest < 0.78) return "HEAVY CONTEST";
  return "SMOTHERED";
}

/**
 * Generates a randomized, harder Green sweet-spot per shot attempt (`0.58..0.88`),
 * paired with a realistic broader "Good" release arc so shooting is NOT reliant on green.
 */
export function rollDynamicShotWindow(params: ShotRollParams): ShotWindowSpec {
  const {
    rng,
    category,
    contest,
    stamina,
    isFatigued = false,
    isHotOrZone = false,
    styleWindowBonus = 0,
    practiceMode = false,
  } = params;

  // Randomized green center per shot (never static!)
  const greenCenter = 0.58 + rng() * 0.30;

  // Tight Green half-width: harder than before, narrows sharply under contest/fatigue/deep 3PT
  const baseGreenHalf =
    category === "dunk" || category === "layup"
      ? 0.044
      : category === "three"
        ? 0.024
        : category === "fadeaway"
          ? 0.026
          : 0.030;
  const fatigueShrink = isFatigued || stamina < 25 ? 0.006 : 0;
  const contestShrink = clamp(contest, 0, 1) * 0.013;
  const bonus = (isHotOrZone ? 0.008 : 0) + styleWindowBonus * 0.25 + (practiceMode ? 0.01 : 0);
  const greenHalf = clamp(baseGreenHalf + bonus - contestShrink - fatigueShrink, 0.013, 0.048);

  // Broader realistic "Good" window around greenCenter so open non-green shots feel natural
  const baseGoodHalf =
    category === "dunk" || category === "layup"
      ? 0.16
      : category === "three"
        ? 0.115
        : 0.135;
  const goodHalf = clamp(
    baseGoodHalf + (isHotOrZone ? 0.025 : 0) + styleWindowBonus * 0.45 - clamp(contest, 0, 1) * 0.035 - fatigueShrink,
    0.075,
    0.19,
  );

  return {
    greenCenter,
    greenMin: clamp(greenCenter - greenHalf, 0.46, 0.92),
    greenMax: clamp(greenCenter + greenHalf, 0.50, 0.96),
    goodMin: clamp(greenCenter - goodHalf, 0.34, 0.88),
    goodMax: clamp(greenCenter + goodHalf, 0.56, 0.985),
  };
}

/**
 * Evaluates a shot using realistic NBA Shot Quality + optional Meter-Off bonus.
 * Open, balanced "Good" releases go in reliably without needing Green; hitting the
 * randomized tight Green guarantees a swish even under pressure.
 */
export function evaluateRealisticShot(params: ShotEvalParams): ShotEvaluation {
  const {
    rng,
    category,
    contest,
    stamina,
    isFatigued = false,
    isHotOrZone = false,
    meterOff = false,
    practiceMode = false,
    meterVal,
    window: win,
    fromDx,
    distToRim,
  } = params;

  const qualityLabel = classifyShotQuality(contest);
  const c = clamp(contest, 0, 1);
  const fatiguePen = isFatigued ? 0.09 : stamina < 25 ? 0.04 : 0;
  const hotBoost = isHotOrZone ? 0.08 : 0;
  const noMeterBonus = meterOff ? 0.05 : 0;
  const practiceBoost = practiceMode ? 0.15 : 0;

  const inGreen = meterVal >= win.greenMin && meterVal <= win.greenMax;
  const inGood = meterVal >= win.goodMin && meterVal <= win.goodMax;

  let grade: ShotReleaseGrade;
  let makeChance: number;
  let perfect = false;

  if (category === "dunk") {
    grade = inGreen || c < 0.35 ? "GREEN" : "GOOD";
    perfect = grade === "GREEN";
    makeChance = clamp(0.95 - c * 0.16 - fatiguePen + hotBoost + practiceBoost, 0.62, 0.99);
  } else if (inGreen) {
    grade = "GREEN";
    perfect = true;
    // Hitting the hard, randomized Green guarantees a clean swish
    makeChance = 0.99;
  } else if (inGood) {
    grade = "GOOD";
    const goodHalf = Math.max(0.05, (win.goodMax - win.goodMin) * 0.5);
    const closeness = 1 - Math.min(1, Math.abs(meterVal - win.greenCenter) / goodHalf);
    const baseOpen =
      category === "layup"
        ? 0.85
        : category === "jumper"
          ? 0.76
          : category === "fadeaway"
            ? 0.68
            : 0.64; // three
    makeChance = clamp(
      baseOpen + closeness * 0.09 - c * 0.46 - fatiguePen + hotBoost + noMeterBonus + practiceBoost,
      0.14,
      0.93,
    );
  } else {
    grade = meterVal < win.goodMin ? "EARLY" : "LATE";
    const missDist = Math.min(Math.abs(meterVal - win.goodMin), Math.abs(meterVal - win.goodMax));
    const baseOpen =
      category === "layup"
        ? 0.64
        : category === "jumper"
          ? 0.46
          : category === "fadeaway"
            ? 0.38
            : 0.34;
    makeChance = clamp(
      baseOpen - missDist * 0.95 - c * 0.38 - fatiguePen + hotBoost + noMeterBonus + practiceBoost,
      0.04,
      0.78,
    );
  }

  const roll = rng();
  const made = perfect ? true : roll < makeChance;

  // Realistic wing bank-shot detection (45° bank angle from mid-range or layup)
  const wingAngle = Math.abs(fromDx) >= 1.55 && Math.abs(fromDx) <= 5.4 && distToRim <= 6.2;
  const bankShot =
    category !== "dunk" &&
    wingAngle &&
    (category === "layup" ? rng() < 0.52 : rng() < 0.28);

  // Borderline makes/misses rattle on the rim before dropping or bouncing out!
  const margin = Math.abs(roll - makeChance);
  const rimRattle = !perfect && category !== "dunk" && margin < 0.13;

  return {
    grade,
    qualityLabel,
    makeChance,
    made,
    perfect,
    bankShot,
    rimRattle,
  };
}

/** Selects realistic dunk style based on lane openness, speed, and hot-hand/zone state. */
export function selectDunkPackage(
  isHotOrZone: boolean,
  contest: number,
  speedRatio: number,
  rng: () => number,
): DunkPackage {
  if (isHotOrZone && contest < 0.38 && rng() < 0.65) return "windmill";
  if (contest >= 0.34) return "two-hand";
  return speedRatio > 0.78 && rng() < 0.58 ? "tomahawk" : "two-hand";
}
