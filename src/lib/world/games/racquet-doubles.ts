import {
  clampVal,
  RACQUET_NET_MIN_Z,
  type BadmintonDoublesRole,
  type RacquetMatchState,
  type RacquetShotKind,
  type SportSpec,
} from "@/lib/world/games/racquet-types";

export interface DoublesPartnerRuntime {
  x: number;
  z: number;
  vx: number;
  vz: number;
  swing: number;
  swingKind: RacquetShotKind;
  jumpY: number;
  jumpT: number;
  sideHand: -1 | 1;
  strikeCd: number;
}

export function createDoublesPartner(x: number, z: number): DoublesPartnerRuntime {
  return {
    x,
    z,
    vx: 0,
    vz: 0,
    swing: 0,
    swingKind: "drive",
    jumpY: 0,
    jumpT: 0,
    sideHand: 1,
    strikeCd: 0,
  };
}

/**
 * Computes realistic BWF hit quality from player footwork reach & dive state:
 * - PERFECT: well-centered footwork & clean contact
 * - GOOD: normal athletic reach
 * - STRETCHED: late lunge/dive forcing a higher defensive lift
 */
export function evaluateBwfHitQuality(
  distToShuttle: number,
  strikeR: number,
  isDive: boolean,
  isJump: boolean,
): "PERFECT" | "GOOD" | "STRETCHED" {
  if (isDive || distToShuttle > strikeR * 0.94) return "STRETCHED";
  if (distToShuttle <= strikeR * 0.56 || (isJump && distToShuttle <= strikeR * 0.78)) return "PERFECT";
  return "GOOD";
}

/**
 * Evaluates realistic net-cord clip & tumble when crossing z = 0 near the white top tape.
 * Returns "tumble" (clips tape & trickles over), "fault" (hits net), or "clear".
 */
export function evaluateNetTapeContact(
  ballY: number,
  netH: number,
  rngVal: number,
): "clear" | "tumble" | "fault" {
  if (ballY >= netH + 0.06) return "clear";
  if (ballY >= netH - 0.13) {
    return rngVal < 0.62 ? "tumble" : "fault";
  }
  return "fault";
}

/**
 * Authentic BWF 2v2 Doubles Rotation AI:
 * - Defense (after lifting/clearing or when opponents attack): splits Side-by-Side (left/right court)
 * - Attack (after dropping/smashing): shifts Front-and-Back (one player hunts net kills, other covers rear)
 * - Zero clumping: enforces minimum lateral/depth separation from partner!
 */
export function stepDoublesPartnerAI(
  p: DoublesPartnerRuntime,
  isSouthTeam: boolean,
  teammateX: number,
  teammateZ: number,
  s: RacquetMatchState,
  spec: SportSpec,
  dt: number,
  rolePref: BadmintonDoublesRole,
  onStrike: (shot: RacquetShotKind, aimBias: number) => void,
  nextRand: () => number,
): void {
  p.swing = Math.max(0, p.swing - dt * 2.65);
  p.strikeCd = Math.max(0, p.strikeCd - dt);
  p.jumpT = Math.max(0, p.jumpT - dt * 2.35);
  p.jumpY = p.jumpT > 0 ? Math.sin(p.jumpT * Math.PI) * 0.88 : 0;

  const sideSign = isSouthTeam ? 1 : -1;
  const isPro = s.difficulty === "pro";
  const moveSpeed = isSouthTeam ? 7.6 : isPro ? 7.4 : 5.4;

  const incoming =
    s.phase === "rally" &&
    (isSouthTeam ? s.lastHitter === "opponent" : s.lastHitter === "player");
  const myHalfTarget = isSouthTeam ? s.targetZ > 0 : s.targetZ < 0;

  // Determine whether partner should chase the shuttle or hold rotation spot
  const distMe = Math.hypot(s.targetX - p.x, s.targetZ - p.z);
  const distMate = Math.hypot(s.targetX - teammateX, s.targetZ - teammateZ);
  // South partner defers slightly to the human player unless shuttle is clearly closer to partner!
  const shouldChase = incoming && myHalfTarget && distMe + (isSouthTeam ? 0.55 : 0.1) < distMate;

  let tx: number;
  let tz: number;

  if (shouldChase) {
    tx = clampVal(s.targetX, -spec.halfW + 0.3, spec.halfW - 0.3);
    tz = isSouthTeam
      ? clampVal(s.targetZ, RACQUET_NET_MIN_Z, spec.halfL - 0.25)
      : clampVal(s.targetZ, -spec.halfL + 0.25, -RACQUET_NET_MIN_Z);
  } else {
    // True BWF Attacking (Front/Back) vs Defensive (Side-by-Side) formation
    const teamAttacking = isSouthTeam ? s.lastHitter === "player" : s.lastHitter === "opponent";
    const wantsFront =
      rolePref === "back"
        ? true
        : rolePref === "front"
          ? false
          : teamAttacking && Math.abs(teammateZ) > 3.9;
    const wantsBack =
      rolePref === "front"
        ? true
        : rolePref === "back"
          ? false
          : teamAttacking && Math.abs(teammateZ) <= 3.9;

    if (wantsFront) {
      // Attacking Front Net Hunter
      tx = clampVal(-teammateX * 0.35, -1.8, 1.8);
      tz = sideSign * 2.15;
    } else if (wantsBack) {
      // Attacking Rear Baseline Smasher
      tx = clampVal(-teammateX * 0.45, -2.2, 2.2);
      tz = sideSign * 6.05;
    } else {
      // Defensive Side-by-Side Split!
      const myLaneX = teammateX >= 0 ? -2.25 : 2.25;
      tx = myLaneX;
      tz = sideSign * 4.35;
    }

    // Anti-clumping spacing guard from teammate
    const mdx = tx - teammateX;
    const mdz = tz - teammateZ;
    const md = Math.hypot(mdx, mdz);
    if (md < 2.2 && md > 0.01) {
      tx = clampVal(tx + (mdx / md) * (2.2 - md), -spec.halfW + 0.4, spec.halfW - 0.4);
      tz = isSouthTeam
        ? clampVal(tz + (mdz / md) * (2.2 - md), RACQUET_NET_MIN_Z, spec.halfL - 0.3)
        : clampVal(tz + (mdz / md) * (2.2 - md), -spec.halfL + 0.3, -RACQUET_NET_MIN_Z);
    }
  }

  const prevX = p.x;
  const prevZ = p.z;
  const dx = tx - p.x;
  const dz = tz - p.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.08) {
    const step = Math.min(d, moveSpeed * dt);
    p.x += (dx / d) * step;
    p.z += (dz / d) * step;
  }
  const vb = 1 - Math.exp(-14 * dt);
  p.vx += ((p.x - prevX) / dt - p.vx) * vb;
  p.vz += ((p.z - prevZ) / dt - p.vz) * vb;

  // Strike if shuttle is in reach on partner's half and partner is closer than teammate
  if (incoming && p.strikeCd <= 0 && (isSouthTeam ? s.ballZ > 0.25 : s.ballZ < -0.25)) {
    const bdx = s.ballX - p.x;
    const bdz = s.ballZ - p.z;
    const bDist = Math.hypot(bdx, bdz);
    const mateDist = Math.hypot(s.ballX - teammateX, s.ballZ - teammateZ);
    if (bDist <= spec.strikeR * 0.95 && s.ballY <= 2.45 && bDist + (isSouthTeam ? 0.35 : 0.05) < mateDist) {
      p.swing = 1;
      p.strikeCd = 0.52;
      p.sideHand = s.ballX >= p.x ? 1 : -1;
      const atNet = Math.abs(p.z) < 3.2;
      let shot: RacquetShotKind = "drive";
      if (s.ballY > 1.6 && !atNet) {
        shot = nextRand() < 0.62 ? "smash" : "drop";
        if (shot === "smash") { p.jumpT = 0.88; p.jumpY = 0.14; }
      } else if (atNet) {
        shot = nextRand() < 0.58 ? "drop" : "drive";
      } else {
        shot = nextRand() < 0.4 ? "lob" : "drive";
      }
      p.swingKind = shot;
      const aimBias = (nextRand() - 0.5) * 1.45;
      onStrike(shot, aimBias);
    }
  }
}
