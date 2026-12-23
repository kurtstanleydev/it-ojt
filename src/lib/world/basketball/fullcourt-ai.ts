import { getRoleSpec } from "@/lib/world/basketball/fullcourt-roles";
import {
  FC_CENTER_DZ, FC_CORNER_THREE_DX, FC_FAKE_CD, FC_MAX_DX, FC_MAX_DZ, FC_MIN_DX, FC_MIN_DZ,
  FC_NORTH_RIM, FC_PAINT_DIST, FC_SKILL_CD, FC_SOUTH_RIM, FC_THREE_RADIUS,
  type FullCourtBallState, type FullCourtCallout, type FullCourtHoopId, type FullCourtInput,
  type FullCourtPlayerAction, type FullCourtPlayerState, type FullCourtPosition, type FullCourtTeam,
} from "@/lib/world/basketball/fullcourt-types";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

export interface FcAiPlayerView extends FullCourtPlayerState {
  actionTimer: number;
  actionDur: number;
  stealCd: number;
  blockCd: number;
  crossCd: number;
  fakeCd: number;
  fakeBiteTimer: number;
  aiThinkTimer: number;
  aiCutSide: -1 | 1;
  prevDrive: boolean;
  charging: boolean;
  meter: number;
  greenCenter: number;
  greenMin: number;
  greenMax: number;
  goodMin: number;
  goodMax: number;
  burstVx: number;
  burstVz: number;
}

export interface FcAiStateView {
  format?: "1v1" | "2v2" | "3v3" | "5v5";
  practiceMode?: boolean;
  localTeam: FullCourtTeam;
  possessionTeam: FullCourtTeam | null;
  shotClockSec: number;
  screenTimer?: number;
  screenerId?: string | null;
  seq: number;
  players: readonly FcAiPlayerView[];
  ball: FullCourtBallState;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export const getAttackHoop = (team: FullCourtTeam): FullCourtHoopId => (team === "blue" ? "north" : "south");
export const getRimPos = (hoop: FullCourtHoopId) => (hoop === "north" ? FC_NORTH_RIM : FC_SOUTH_RIM);

export function projectFcMove(moveX: number, moveZ: number, camView: "broadcast" | "2k"): { cx: number; cz: number } {
  let cx = camView === "2k" ? moveX : moveZ;
  let cz = camView === "2k" ? moveZ : -moveX;
  const mag = Math.hypot(cx, cz);
  if (mag > 1) { cx /= mag; cz /= mag; }
  return { cx, cz };
}

export function findFcPassTarget<T extends FcAiPlayerView>(players: readonly T[], passer: T, cx: number, cz: number): T | null {
  const allies = players.filter((p) => p.team === passer.team && p.id !== passer.id);
  if (allies.length === 0) return null;
  const hasAim = Math.hypot(cx, cz) > 0.22;
  const dirLen = Math.hypot(cx, cz) || 1;
  const rim = getRimPos(getAttackHoop(passer.team));
  let best = allies[0]!; let bestScore = -999;
  for (const ally of allies) {
    const vx = ally.dx - passer.dx; const vz = ally.dz - passer.dz; const dist = Math.hypot(vx, vz) || 1;
    let score = -Math.hypot(ally.dx - rim.dx, ally.dz - rim.dz) * 0.25 + (hasAim ? ((vx * cx + vz * cz) / (dist * dirLen)) * 5.0 : 0);
    let minDef = 9;
    for (const opp of players) if (opp.team !== ally.team) minDef = Math.min(minDef, Math.hypot(opp.dx - ally.dx, opp.dz - ally.dz));
    score += Math.min(2.8, minDef * 0.72);
    if (score > bestScore) { bestScore = score; best = ally; }
  }
  return best;
}

export function classifyFullCourtShot(dx: number, dz: number, team: FullCourtTeam) {
  const rim = getRimPos(getAttackHoop(team));
  const distToRim = Math.hypot(dx - rim.dx, dz - rim.dz);
  const arcZ = rim.dz;
  const isThree =
    Math.abs(dx) >= FC_CORNER_THREE_DX ||
    ((team === "blue" ? dz > arcZ - 0.35 : dz < arcZ + 0.35) && Math.hypot(dx, dz - arcZ) >= FC_THREE_RADIUS);
  return { distToRim, inPaint: distToRim <= FC_PAINT_DIST, isThree, points: (isThree ? 3 : 2) as 2 | 3 };
}

/** Measures defender contest (0..1) on a player, accounting for clamps, blocks & distance. */
export function computeFullCourtContest(
  players: readonly FcAiPlayerView[],
  shooter: FcAiPlayerView,
  practiceMode?: boolean,
  localTeam?: FullCourtTeam,
): number {
  if (practiceMode && shooter.team === localTeam) return 0;
  let contest = 0;
  for (const opp of players) {
    if (opp.team === shooter.team || opp.action === "stunned" || opp.fakeBiteTimer > 0) continue;
    const d = Math.hypot(opp.dx - shooter.dx, opp.dz - shooter.dz);
    if (d < 2.65) {
      const prox = clamp((2.65 - d) / 2.65, 0, 1);
      const stance = opp.action === "block" ? 0.38 : opp.action === "defend" ? 0.18 : 0.08;
      contest = Math.max(contest, clamp(prox * 0.56 + stance, 0, 1));
    }
  }
  return contest;
}

function getRoleSpacingSlot(team: FullCourtTeam, pos: FullCourtPosition | undefined, slotIdx: number, isFiveOnFive: boolean, holderDx: number) {
  const dir = team === "blue" ? -1 : 1;
  const rimDz = team === "blue" ? FC_NORTH_RIM.dz : FC_SOUTH_RIM.dz;
  const flip = holderDx > 1.2 ? -1 : 1; // Dynamically balance weak-side spacing opposite ball-handler!
  if (!isFiveOnFive) {
    const slots3 = [
      [0, rimDz - dir * 6.5],
      [-5.65 * flip, rimDz - dir * 3.8],
      [5.65 * flip, rimDz - dir * 3.4],
    ] as const;
    const sp = slots3[slotIdx % 3]!;
    return { dx: sp[0], dz: clamp(sp[1], FC_MIN_DZ + 0.65, FC_MAX_DZ - 0.65) };
  }
  const byPos: Record<FullCourtPosition, readonly [number, number]> = {
    PG: [0, rimDz - dir * 6.85],                 // Top of key floor general
    SG: [-5.85 * flip, rimDz - dir * 4.55],      // Weak-side wing 3PT specialist
    SF: [5.85 * flip, rimDz - dir * 4.15],       // Strong-side wing slasher
    PF: [-6.25 * flip, rimDz - dir * 1.15],      // Deep opposite corner 3
    C: [2.85 * flip, rimDz - dir * 1.55],        // Opposite dunker spot (keeps paint lane open!)
  };
  const sp = byPos[pos ?? "PG"];
  return { dx: sp[0], dz: clamp(sp[1], FC_MIN_DZ + 0.65, FC_MAX_DZ - 0.65) };
}

/**
 * Smarter Full-Court Basketball AI:
 * - Offense: 3-out motion spacing, open-teammate kickouts, fast-break drives, skill moves (crossover/eurostep/stepback), shot-clock urgency
 * - Defense: Man-to-man shading, paint help-side rotation when beat, disciplined contest/block timing, rebound pursuit
 */
export function computeFullCourtBotInput(
  s: FcAiStateView,
  p: FcAiPlayerView,
  slotIdx: number,
  nextRng: () => number,
): FullCourtInput {
  const b = s.ball;
  const hasBall = b.kind === "held" && b.holderId === p.id;
  const teamBall = s.possessionTeam === p.team && b.kind !== "loose";
  const rim = getRimPos(getAttackHoop(p.team));
  const atkDir = p.team === "blue" ? -1 : 1;

  let tx = p.dx;
  let tz = p.dz;
  let drive = false;
  let shootHeld = false;
  let passPressed = false;
  let stealPressed = false;
  let blockPressed = false;
  let skillPressed = false;
  let pumpFakePressed = false;

  const role = getRoleSpec(p.pos);
  const isPracticeOpp = Boolean(s.practiceMode && p.team !== s.localTeam);
  if (isPracticeOpp) {
    const ownRim = getRimPos(p.team === "blue" ? "south" : "north");
    tx = slotIdx === 0 ? 0 : slotIdx % 2 === 1 ? -4.2 : 4.2;
    tz = ownRim.dz + (p.team === "blue" ? -2.8 : 2.8);
  } else if (b.kind === "loose") {
    // Only Bigs (C/PF) + closest teammate crash the glass; guards leak out for fast breaks!
    const myDist = Math.hypot(p.dx - b.x, p.dz - b.z);
    let closerAllies = 0;
    for (const a of s.players) if (a.team === p.team && a.id !== p.id && Math.hypot(a.dx - b.x, a.dz - b.z) < myDist) closerAllies += 1;
    if (role.isRimProtector || closerAllies === 0) {
      tx = b.x; tz = b.z; drive = true;
    } else {
      const leakSlot = getRoleSpacingSlot(p.team, p.pos, slotIdx, s.format === "5v5", b.x);
      tx = leakSlot.dx; tz = FC_CENTER_DZ + atkDir * 2.2; drive = myDist > 4.5;
    }
  } else if (hasBall) {
    const zone = classifyFullCourtShot(p.dx, p.dz, p.team);
    const contest = computeFullCourtContest(s.players, p, s.practiceMode, s.localTeam);
    const allies = s.players.filter((a) => a.team === p.team && a.id !== p.id);

    // Find closest defender
    let nearestDefDist = 99;
    let nearestDef: FcAiPlayerView | null = null;
    for (const opp of s.players) {
      if (opp.team === p.team || opp.action === "stunned") continue;
      const d = Math.hypot(opp.dx - p.dx, opp.dz - p.dz);
      if (d < nearestDefDist) {
        nearestDefDist = d;
        nearestDef = opp;
      }
    }

    // Check if an open ally has a cleaner look
    let bestOpenAllyDist = 0;
    for (const ally of allies) {
      let allyDef = 99;
      for (const opp of s.players) {
        if (opp.team !== ally.team) allyDef = Math.min(allyDef, Math.hypot(opp.dx - ally.dx, opp.dz - ally.dz));
      }
      if (allyDef > bestOpenAllyDist) bestOpenAllyDist = allyDef;
    }

    if (p.charging) {
      // Smart meter release: aims for each shot's randomized green center with contest-scaled human variance
      const jitter = (contest * 0.065) * (nextRng() > 0.5 ? 1 : -1);
      const releaseTarget = clamp(p.greenCenter + jitter, 0.52, 0.94);
      shootHeld = p.meter < releaseTarget;
    } else if (s.shotClockSec <= 2.4) {
      // Beat the shot clock!
      shootHeld = true;
    } else if (zone.inPaint && (contest < 0.48 || p.aiThinkTimer <= 0)) {
      if (contest > 0.42 && p.crossCd <= 0 && nextRng() < 0.45) {
        // Euro-step / spin around paint protector!
        skillPressed = true;
        p.aiThinkTimer = 0.42;
      } else {
        shootHeld = true;
        p.aiThinkTimer = 0.75;
      }
    } else if (zone.isThree && contest < (role.isPerimeterShooter ? 0.34 : 0.2) && p.aiThinkTimer <= 0 && zone.distToRim < 7.8) {
      // Role-aware 3PT shot selection (SG/PF pull triggers on open looks; C passes back out)
      if (p.pos === "C" && allies.length > 0) { passPressed = true; p.aiThinkTimer = 0.6; }
      else { shootHeld = true; p.aiThinkTimer = 0.9; }
    } else if ((contest > 0.48 || (p.pos === "PG" && bestOpenAllyDist > 3.1)) && allies.length > 0 && bestOpenAllyDist > 2.35 && p.aiThinkTimer <= 0) {
      // Kick out to open 3PT shooter / cutter when doubled or PG sees wide-open teammate
      passPressed = true;
      p.aiThinkTimer = 0.85;
    } else if (nearestDef && nearestDefDist < 1.85 && p.crossCd <= 0 && p.aiThinkTimer <= 0) {
      const roll = nextRng();
      if (roll < 0.55) {
        skillPressed = true; // Crossover / Step-Back / Spin
      } else if (roll < 0.75) {
        pumpFakePressed = true;
      } else if (allies.length > 0) {
        passPressed = true;
      }
      p.aiThinkTimer = 0.85;
    } else {
      // Attack open lane or probe wing; sprint on fast break!
      const fastBreak = nearestDefDist > 3.2;
      const laneBias = nearestDef ? (nearestDef.dx > p.dx ? -2.2 : 2.2) : Math.sin(s.seq * 0.02 + slotIdx) * 2.2;
      tx = clamp(rim.dx + laneBias, FC_MIN_DX + 1.1, FC_MAX_DX - 1.1);
      tz = clamp(rim.dz - atkDir * (fastBreak ? 1.8 : 3.2), FC_MIN_DZ + 0.8, FC_MAX_DZ - 0.8);
      drive = fastBreak || zone.distToRim > 5.5;
    }
  } else if (teamBall) {
    // NBA 2K Pick & Roll Screen + Roll to Rim!
    const holder = b.holderId ? s.players.find((pl) => pl.id === b.holderId) : null;
    if (s.screenerId === p.id && (s.screenTimer ?? 0) > 0 && holder) {
      if ((s.screenTimer ?? 0) > 1.35) {
        const side = holder.dx >= 0 ? -1.15 : 1.15;
        tx = clamp(holder.dx + side, FC_MIN_DX + 0.9, FC_MAX_DX - 0.9);
        tz = clamp(holder.dz + atkDir * 0.65, FC_MIN_DZ + 0.9, FC_MAX_DZ - 0.9);
        drive = true;
      } else {
        tx = rim.dx + (holder.dx >= 0 ? -0.9 : 0.9);
        tz = rim.dz - atkDir * 1.45;
        drive = true;
      }
    } else {
      // Disciplined Role-Based 5-Out Spacing (ZERO swarming! Only SF does timed backdoor cuts)
      const slot = getRoleSpacingSlot(p.team, p.pos, slotIdx, s.format === "5v5", holder?.dx ?? 0);
      if (p.pos === "SF" && p.aiThinkTimer <= 0) {
        p.aiThinkTimer = 4.2 + nextRng() * 2.4;
      }
      const cuttingNow = p.pos === "SF" && p.aiThinkTimer > 3.1 && holder && Math.hypot(holder.dx - rim.dx, holder.dz - rim.dz) > 4.6;
      if (cuttingNow) {
        tx = rim.dx + p.aiCutSide * 2.1;
        tz = rim.dz - atkDir * 1.9;
        drive = true;
      } else {
        tx = slot.dx;
        tz = slot.dz;
        // Soft anti-clumping repulsion from nearby offensive teammates
        for (const ally of s.players) {
          if (ally.team !== p.team || ally.id === p.id) continue;
          const adx = p.dx - ally.dx; const adz = p.dz - ally.dz; const ad = Math.hypot(adx, adz);
          if (ad > 0.01 && ad < 2.6) {
            tx = clamp(tx + (adx / ad) * (2.6 - ad) * 0.55, FC_MIN_DX + 0.85, FC_MAX_DX - 0.85);
            tz = clamp(tz + (adz / ad) * (2.6 - ad) * 0.55, FC_MIN_DZ + 0.85, FC_MAX_DZ - 0.85);
          }
        }
        drive = Math.hypot(p.dx - tx, p.dz - tz) > 4.2;
      }
    }
  } else {
    // Disciplined Man-to-Man Defense: stay home on 3PT shooters; ONLY Rim Protector (C) drops for paint help!
    const holder = b.holderId ? s.players.find((pl) => pl.id === b.holderId) : null;
    const opps = s.players.filter((o) => o.team !== p.team);
    const mark = opps.find((o) => o.pos && o.pos === p.pos) ?? opps[slotIdx % opps.length] ?? holder;
    const ownRim = getRimPos(p.team === "blue" ? "south" : "north");

    if (mark) {
      const isBallMark = mark.id === b.holderId;
      const rx = ownRim.dx - mark.dx;
      const rz = ownRim.dz - mark.dz;
      const len = Math.hypot(rx, rz) || 1;
      const cush = isBallMark ? 1.32 : role.isRimProtector ? 2.25 : 1.75;
      tx = clamp(mark.dx + (rx / len) * cush, FC_MIN_DX + 0.75, FC_MAX_DX - 0.75);
      tz = clamp(mark.dz + (rz / len) * cush, FC_MIN_DZ + 0.75, FC_MAX_DZ - 0.75);

      // ONLY the Center (Rim Protector) rotates to protect the paint when a perimeter teammate gets beat!
      if (!isBallMark && holder && p.pos === "C") {
        const holderToRim = Math.hypot(holder.dx - ownRim.dx, holder.dz - ownRim.dz);
        if (holderToRim < FC_PAINT_DIST + 0.5) {
          tx = ownRim.dx + (holder.dx - ownRim.dx) * 0.42;
          tz = ownRim.dz + (holder.dz - ownRim.dz) * 0.42;
          drive = true;
        }
      }

      if (isBallMark) {
        const distToMark = Math.hypot(mark.dx - p.dx, mark.dz - p.dz);
        drive = distToMark < 2.8 && !p.isFatigued;
        if (distToMark < 1.95) {
          if (p.blockCd <= 0 && (mark.charging || mark.action === "dunk" || mark.action === "layup" || mark.action === "fadeaway")) {
            blockPressed = nextRng() < 0.17;
          } else if (p.stealCd <= 0 && mark.action !== "spin" && mark.action !== "eurostep" && nextRng() < 0.022) {
            stealPressed = true;
          }
        }
      }
    } else {
      tx = 0;
      tz = FC_CENTER_DZ;
    }
  }

  const dx = tx - p.dx;
  const dz = tz - p.dz;
  const d = Math.hypot(dx, dz);
  return {
    moveX: d > 0.25 ? clamp(-dz / d, -1, 1) : 0,
    moveZ: d > 0.25 ? clamp(dx / d, -1, 1) : 0,
    drive,
    shootHeld,
    passPressed,
    stealPressed,
    blockPressed,
    switchPressed: false,
    skillPressed,
    pumpFakePressed,
  };
}

function setMoveAction(p: FcAiPlayerView, action: FullCourtPlayerAction, dur: number) {
  p.action = action;
  p.actionTimer = 0;
  p.actionDur = dur;
  p.actionProgress = 0;
}

export function executeFullCourtSkillMove(
  players: readonly FcAiPlayerView[],
  p: FcAiPlayerView,
  cx: number,
  cz: number,
  controlledPlayerId: string,
  emitCallout: (text: string, tone: FullCourtCallout["tone"]) => void,
): BasketballSfxKind {
  const rim = getRimPos(getAttackHoop(p.team));
  const toRimX = rim.dx - p.dx;
  const toRimZ = rim.dz - p.dz;
  const distRim = Math.hypot(toRimX, toRimZ) || 1;
  const pullDot = (cx * toRimX + cz * toRimZ) / distRim;

  let nearestDef: FcAiPlayerView | null = null;
  let minD = 99;
  for (const opp of players) {
    if (opp.team !== p.team && opp.action !== "stunned") {
      const d = Math.hypot(opp.dx - p.dx, opp.dz - p.dz);
      if (d < minD) { minD = d; nearestDef = opp; }
    }
  }

  p.crossCd = FC_SKILL_CD;
  p.stamina = Math.max(0, p.stamina - 14);
  p.dribbleHand = p.dribbleHand === 1 ? -1 : 1;

  if (pullDot < -0.35) {
    setMoveAction(p, "stepback", 0.4);
    p.burstVx = -(toRimX / distRim) * 6.8;
    p.burstVz = -(toRimZ / distRim) * 6.8;
    if (p.id === controlledPlayerId) emitCallout("STEP-BACK!", "gold");
    return "crossover";
  }
  if (distRim < 5.1 && pullDot > 0.25) {
    const side = nearestDef ? (nearestDef.dx > p.dx ? -1 : 1) : p.dribbleHand;
    setMoveAction(p, "eurostep", 0.44);
    p.burstVx = side * 5.2 + (toRimX / distRim) * 4.4;
    p.burstVz = (toRimZ / distRim) * 5.4;
    if (p.id === controlledPlayerId) emitCallout("EURO-STEP!", "gold");
    return "crossover";
  }
  if (nearestDef && minD < 1.7 && distRim < 6.8) {
    const side = nearestDef.dx >= p.dx ? -1 : 1;
    setMoveAction(p, "spin", 0.42);
    p.burstVx = side * 5.4 + (toRimX / distRim) * 3.8;
    p.burstVz = (toRimZ / distRim) * 4.8;
    if (minD < 1.55) {
      setMoveAction(nearestDef, "stunned", 1.15);
      if (p.id === controlledPlayerId) emitCallout("SPIN MOVE!", "gold");
      return "ankle-break";
    }
    return "crossover";
  }

  const side = Math.abs(cx) > 0.25 ? Math.sign(cx) : p.dribbleHand;
  setMoveAction(p, "crossover", 0.36);
  p.burstVx = side * 6.4;
  p.burstVz = (toRimZ / distRim) * 3.2;
  if (nearestDef && minD < 1.65) {
    setMoveAction(nearestDef, "stunned", 1.3);
    if (p.id === controlledPlayerId) emitCallout("ANKLE BREAKER!", "gold");
    return "ankle-break";
  }
  return "crossover";
}

export function executeFullCourtPumpFake(
  players: readonly FcAiPlayerView[],
  p: FcAiPlayerView,
  controlledPlayerId: string,
  nextRng: () => number,
  emitCallout: (text: string, tone: FullCourtCallout["tone"]) => void,
): BasketballSfxKind {
  setMoveAction(p, "pump-fake", 0.34);
  p.fakeCd = FC_FAKE_CD;
  p.crossCd = Math.max(p.crossCd, 0.35);
  const rim = getRimPos(getAttackHoop(p.team));
  p.yaw = Math.atan2(rim.dx - p.dx, rim.dz - p.dz);
  for (const opp of players) {
    if (opp.team !== p.team && opp.action !== "stunned" && opp.blockCd <= 0.2 && Math.hypot(opp.dx - p.dx, opp.dz - p.dz) < 2.55) {
      if (nextRng() < 0.74) {
        setMoveAction(opp, "block", 0.56);
        opp.blockCd = 1.15;
        opp.fakeBiteTimer = 0.9;
        if (p.id === controlledPlayerId) emitCallout("PUMP FAKE · BAITED!", "gold");
      }
    }
  }
  return "pump-fake";
}
