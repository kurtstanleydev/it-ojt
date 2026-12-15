import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";
import {
  FC_CENTER_DZ, FC_CORNER_THREE_DX, FC_MAX_DX, FC_MAX_DZ, FC_MIN_DX, FC_MIN_DZ,
  FC_NORTH_RIM, FC_PAINT_DIST, FC_QUARTER_SEC, FC_SHOT_CLOCK_SEC, FC_SOUTH_RIM,
  FC_SWEET_MAX, FC_SWEET_MIN, FC_THREE_RADIUS,
  type FullCourtBallState, type FullCourtCallout, type FullCourtFormat, type FullCourtHoopId,
  type FullCourtInput, type FullCourtLiveFrame, type FullCourtMatchResult, type FullCourtMode,
  type FullCourtPackedSync, type FullCourtPlayerAction, type FullCourtPlayerState,
  type FullCourtRosterSpec, type FullCourtShotGrade, type FullCourtShotKind, type FullCourtTeam,
} from "@/lib/world/basketball/fullcourt-types";

export const EMPTY_FC_INPUT: FullCourtInput = { moveX: 0, moveZ: 0, drive: false, shootHeld: false, passPressed: false, stealPressed: false, blockPressed: false, switchPressed: false };
interface InternalPlayer extends FullCourtPlayerState { actionTimer: number; actionDur: number; stealCd: number; crossCd: number; aiThinkTimer: number; aiCutSide: -1 | 1; prevDrive: boolean; charging: boolean; meter: number; }
export interface FullCourtSimState {
  format: FullCourtFormat; mode: FullCourtMode; paused: boolean; finished: boolean; practiceMode?: boolean; blueScore: number; redScore: number; targetScore: number;
  quarter: number; clockSec: number; shotClockSec: number; possessionTeam: FullCourtTeam | null; localUserId: string; controlledPlayerId: string;
  localTeam: FullCourtTeam; players: InternalPlayer[]; ball: FullCourtBallState; lastPasserId: string | null; inboundTimer: number; inboundTeam: FullCourtTeam | null;
  lastGrade: FullCourtShotGrade | null; gradeTimer: number; callout: FullCourtCallout | null; calloutTimer: number;
  northRimSeq: number; northRimPower: number; southRimSeq: number; southRimPower: number;
  cameraShakeSeq: number; cameraShakePower: number; dribbleSfxAcc: number; rng: number; seq: number;
}
export interface FullCourtStepOutcome { sfx: BasketballSfxKind | null; finished: FullCourtMatchResult | null; }
const BLUE_BOTS = [{ name: "Walker", jersey: 15 }, { name: "Mika", jersey: 23 }, { name: "Kobe", jersey: 21 }] as const;
const RED_BOTS = [{ name: "Drummond", jersey: 25 }, { name: "Reyes", jersey: 2 }, { name: "Santos", jersey: 7 }] as const;
const SKINS = ["#E8BE9E", "#D6A17C", "#C58C63", "#F0CAAE", "#A66E4E", "#DFB18D"] as const;
const HAIRS = ["#111827", "#1F2937", "#3B2314", "#0F172A", "#2B1B12", "#18181B"] as const;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const round2 = (v: number) => Math.round(v * 100) / 100;
const nextRng = (s: FullCourtSimState) => ((s.rng = (s.rng * 1664525 + 1013904223) >>> 0) / 0x100000000);
export const getAttackHoop = (team: FullCourtTeam): FullCourtHoopId => (team === "blue" ? "north" : "south");
export const getRimPos = (hoop: FullCourtHoopId) => (hoop === "north" ? FC_NORTH_RIM : FC_SOUTH_RIM);
const setAction = (p: InternalPlayer, action: FullCourtPlayerAction, dur: number) => { p.action = action; p.actionTimer = 0; p.actionDur = dur; p.actionProgress = 0; };
const emitCallout = (s: FullCourtSimState, text: string, tone: FullCourtCallout["tone"]) => { s.callout = { text, tone, seq: (s.callout?.seq ?? 0) + 1 }; s.calloutTimer = 1.65; };

export function classifyFullCourtShot(dx: number, dz: number, team: FullCourtTeam) {
  const rim = getRimPos(getAttackHoop(team)); const distToRim = Math.hypot(dx - rim.dx, dz - rim.dz);
  const arcZ = team === "blue" ? FC_NORTH_RIM.dz + 0.85 : FC_SOUTH_RIM.dz - 0.85;
  const isThree = Math.abs(dx) >= FC_CORNER_THREE_DX || ((team === "blue" ? dz > arcZ - 0.25 : dz < arcZ + 0.25) && Math.hypot(dx, dz - arcZ) >= FC_THREE_RADIUS);
  return { distToRim, inPaint: distToRim <= FC_PAINT_DIST, isThree, points: (isThree ? 3 : 2) as 2 | 3 };
}
function getAttackSlot(team: FullCourtTeam, slotIdx: number) {
  const dir = team === "blue" ? -1 : 1; const rimDz = team === "blue" ? FC_NORTH_RIM.dz : FC_SOUTH_RIM.dz;
  const sp = ([[0, rimDz - dir * 3.1], [-2.75, rimDz - dir * 1.45], [2.75, rimDz - dir * 1.75]] as const)[slotIdx % 3]!;
  return { dx: sp[0], dz: clamp(sp[1], FC_MIN_DZ + 0.45, FC_MAX_DZ - 0.45) };
}

export function createFullCourtMatch(
  format: FullCourtFormat, mode: FullCourtMode, localUserId: string, localUserName: string,
  customRoster?: readonly FullCourtRosterSpec[], seed = 4201,
): FullCourtSimState {
  const cap = format === "3v3" ? 3 : format === "2v2" ? 2 : 1;
  const specs: FullCourtRosterSpec[] = customRoster ? [...customRoster] : [];
  if (specs.length === 0) specs.push({ id: localUserId, name: localUserName || "You", team: "blue", isBot: false, jersey: 15 });
  for (const team of ["blue", "red"] as const) {
    const pool = team === "blue" ? BLUE_BOTS : RED_BOTS;
    for (let idx = specs.filter((r) => r.team === team).length; idx < cap; idx += 1) {
      const bot = pool[idx % pool.length]!;
      specs.push({ id: `fc-bot-${team}-${idx + 1}`, name: bot.name, team, isBot: true, jersey: bot.jersey });
    }
  }
  let bSlot = 0; let rSlot = 0;
  const players: InternalPlayer[] = specs.map((sp, i) => {
    const isBlue = sp.team === "blue"; const slot = isBlue ? bSlot++ : rSlot++;
    return {
      id: sp.id, name: sp.name.slice(0, 14), jersey: sp.jersey ?? (isBlue ? 10 + slot * 5 : 20 + slot * 3),
      team: sp.team, isBot: sp.isBot, isUserControlled: sp.id === localUserId, isPassTarget: false,
      dx: slot === 0 ? 0 : slot === 1 ? -2.25 : 2.25,
      dz: isBlue ? FC_CENTER_DZ + 1.05 + slot * 0.45 : FC_CENTER_DZ - 1.05 - slot * 0.45,
      vx: 0, vz: 0, yaw: isBlue ? Math.PI : 0, jumpY: 0, action: "idle", actionProgress: 0,
      dribbleHand: 1, stamina: 100, skinHex: SKINS[i % SKINS.length]!, hairHex: HAIRS[i % HAIRS.length]!,
      points: 0, assists: 0, steals: 0, blocks: 0, rebounds: 0,
      actionTimer: 0, actionDur: 0, stealCd: 0, crossCd: 0,
      aiThinkTimer: 0.5 + (i % 3) * 0.25, aiCutSide: i % 2 === 0 ? 1 : -1, prevDrive: false, charging: false, meter: 0,
    };
  });
  const localP = players.find((p) => p.id === localUserId) ?? players[0]!;
  const st = players.find((p) => p.team === "blue") ?? players[0]!;
  return {
    format, mode, paused: false, finished: false, blueScore: 0, redScore: 0, targetScore: format === "3v3" ? 15 : 11, quarter: 1, clockSec: FC_QUARTER_SEC, shotClockSec: FC_SHOT_CLOCK_SEC,
    possessionTeam: "blue", localUserId, controlledPlayerId: mode === "solo" ? st.id : localP.id, localTeam: localP.team, players,
    ball: { kind: "held", x: st.dx, y: 0.72, z: st.dz, vx: 0, vy: 0, vz: 0, holderId: st.id, passTargetId: null, shooterId: null, targetHoop: "north", shotMade: false, shotBlocked: false, shotPoints: 2, shotPerfect: false, shotKind: "jumper", flightT: 0, flightDur: 0.72, startX: st.dx, startY: 1.3, startZ: st.dz, endX: FC_NORTH_RIM.dx, endY: FC_NORTH_RIM.y, endZ: FC_NORTH_RIM.dz },
    lastPasserId: null, inboundTimer: 0, inboundTeam: null, lastGrade: null, gradeTimer: 0, callout: null, calloutTimer: 0,
    northRimSeq: 0, northRimPower: 0, southRimSeq: 0, southRimPower: 0, cameraShakeSeq: 0, cameraShakePower: 0, dribbleSfxAcc: 0, rng: seed >>> 0, seq: 1,
  };
}

function findPassTarget(s: FullCourtSimState, passer: InternalPlayer, aimX: number, aimZ: number) {
  const allies = s.players.filter((p) => p.team === passer.team && p.id !== passer.id);
  if (allies.length === 0) return null;
  const hasAim = Math.hypot(aimX, aimZ) > 0.25;
  const dirX = aimZ; const dirZ = -aimX; const dirLen = Math.hypot(dirX, dirZ) || 1;
  const rim = getRimPos(getAttackHoop(passer.team));
  let best = allies[0]!; let bestScore = -999;
  for (const ally of allies) {
    const vx = ally.dx - passer.dx; const vz = ally.dz - passer.dz; const dist = Math.hypot(vx, vz) || 1;
    let score = -Math.hypot(ally.dx - rim.dx, ally.dz - rim.dz) * 0.35 + (hasAim ? ((vx * dirX + vz * dirZ) / (dist * dirLen)) * 4.2 : 0);
    let minDef = 9;
    for (const opp of s.players) if (opp.team !== ally.team) minDef = Math.min(minDef, Math.hypot(opp.dx - ally.dx, opp.dz - ally.dz));
    score += Math.min(2.2, minDef * 0.7);
    if (score > bestScore) { bestScore = score; best = ally; }
  }
  return best;
}

function launchPass(s: FullCourtSimState, passer: InternalPlayer, target: InternalPlayer): BasketballSfxKind {
  setAction(passer, "pass", 0.26);
  passer.yaw = Math.atan2(target.dx - passer.dx, target.dz - passer.dz); passer.charging = false; passer.meter = 0;
  const b = s.ball;
  Object.assign(b, {
    kind: "pass", holderId: null, passTargetId: target.id, shooterId: passer.id, flightT: 0,
    flightDur: clamp(0.22 + Math.hypot(target.dx - passer.dx, target.dz - passer.dz) * 0.035, 0.24, 0.42),
    startX: passer.dx, startY: 1.02, startZ: passer.dz, endX: target.dx, endY: 1.0, endZ: target.dz,
  });
  s.lastPasserId = passer.id;
  return "crossover";
}

function launchShot(s: FullCourtSimState, shooter: InternalPlayer, meterVal: number): BasketballSfxKind {
  const hoop = getAttackHoop(shooter.team); const rim = getRimPos(hoop);
  const zone = classifyFullCourtShot(shooter.dx, shooter.dz, shooter.team);
  const shotKind: FullCourtShotKind = zone.inPaint
    ? (shooter.stamina >= 22 && Math.hypot(shooter.vx, shooter.vz) > 1.3 ? "dunk" : "layup")
    : zone.isThree ? "three" : "jumper";
  let contest = 0;
  if (!(s.practiceMode && shooter.team === s.localTeam)) {
    for (const opp of s.players) {
      if (opp.team === shooter.team || opp.action === "stunned") continue;
      const d = Math.hypot(opp.dx - shooter.dx, opp.dz - shooter.dz);
      if (d < 1.85) contest = Math.max(contest, clamp((1.85 - d) / 1.85, 0, 1) * 0.44 + (opp.action === "block" ? 0.36 : opp.action === "defend" ? 0.16 : 0.08));
    }
  }
  let perfect = false; let grade: FullCourtShotGrade = "GOOD"; let makeChance = 0.65;
  if (shotKind === "dunk") {
    perfect = true; grade = "GREEN"; makeChance = 0.96 - contest * 0.14;
    shooter.stamina = Math.max(0, shooter.stamina - 16); setAction(shooter, "dunk", 0.56);
  } else if (shotKind === "layup") {
    perfect = meterVal >= FC_SWEET_MIN && meterVal <= FC_SWEET_MAX;
    grade = perfect ? "GREEN" : "GOOD"; makeChance = (perfect ? 0.91 : 0.8) - contest * 0.28; setAction(shooter, "layup", 0.52);
  } else {
    const inGreen = meterVal >= 0.62 && meterVal <= 0.73; const inSweet = meterVal >= FC_SWEET_MIN && meterVal <= FC_SWEET_MAX;
    perfect = inGreen; grade = inGreen ? "GREEN" : inSweet ? "GOOD" : meterVal < FC_SWEET_MIN ? "EARLY" : "LATE";
    makeChance = clamp((shotKind === "three" ? 0.52 : 0.66) + (inGreen ? 0.42 : inSweet ? 0.24 : -0.22) - contest * 0.34, 0.12, 0.96);
    setAction(shooter, "shoot", 0.54);
  }
  if (shooter.id === s.controlledPlayerId) { s.lastGrade = grade; s.gradeTimer = 1.05; }
  const made = nextRng(s) < makeChance;
  shooter.yaw = Math.atan2(rim.dx - shooter.dx, rim.dz - shooter.dz); shooter.charging = false; shooter.meter = 0;
  Object.assign(s.ball, {
    kind: "shot", holderId: null, passTargetId: null, shooterId: shooter.id, targetHoop: hoop,
    shotMade: made, shotBlocked: false, shotPoints: shotKind === "three" ? 3 : 2, shotPerfect: perfect, shotKind,
    flightT: 0, flightDur: shotKind === "dunk" || shotKind === "layup" ? 0.48 : shotKind === "three" ? 0.88 : 0.72,
    startX: shooter.dx, startY: shotKind === "dunk" ? 1.65 : 1.52, startZ: shooter.dz,
    endX: rim.dx + (made ? 0 : (nextRng(s) - 0.5) * 0.42), endY: rim.y, endZ: rim.dz + (made ? 0 : (nextRng(s) - 0.5) * 0.35),
  });
  return "charge";
}

function triggerInbound(s: FullCourtSimState, team: FullCourtTeam) {
  const dir = team === "blue" ? -1 : 1;
  const baseDz = team === "blue" ? FC_SOUTH_RIM.dz - 0.5 : FC_NORTH_RIM.dz + 0.5;
  let bIdx = 0; let rIdx = 0;
  for (const p of s.players) {
    const isBlue = p.team === "blue"; const slot = isBlue ? bIdx++ : rIdx++;
    p.vx = 0; p.vz = 0; p.jumpY = 0; p.charging = false; p.meter = 0; p.yaw = isBlue ? Math.PI : 0;
    p.dx = slot === 0 ? 0 : (slot === 1 ? -1 : 1) * (p.team === team ? 2.3 : 1.9);
    p.dz = clamp(p.team === team ? baseDz + dir * slot * 1.1 : FC_CENTER_DZ - dir * (0.9 + slot * 0.55), FC_MIN_DZ + 0.45, FC_MAX_DZ - 0.45);
    setAction(p, "idle", 0);
  }
  const st = s.players.find((p) => p.team === team && p.id === s.localUserId) ?? s.players.find((p) => p.team === team)!;
  s.possessionTeam = team; s.shotClockSec = FC_SHOT_CLOCK_SEC; s.lastPasserId = null;
  if (s.mode === "solo" && team === s.localTeam) s.controlledPlayerId = st.id;
  Object.assign(s.ball, { kind: "held", holderId: st.id, x: st.dx, y: 0.72, z: st.dz });
}

function buildResult(s: FullCourtSimState): FullCourtMatchResult {
  let mvp = s.players[0]!;
  for (const p of s.players) if (p.points > mvp.points) mvp = p;
  const u = s.players.find((p) => p.id === s.localUserId) ?? s.players[0]!;
  return { winner: s.blueScore >= s.redScore ? "blue" : "red", blueScore: s.blueScore, redScore: s.redScore, format: s.format, mode: s.mode, mvpName: mvp.name, mvpPoints: mvp.points, userPoints: u.points, userAssists: u.assists, userSteals: u.steals, userBlocks: u.blocks, userRebounds: u.rebounds };
}

function computeBotInput(s: FullCourtSimState, p: InternalPlayer, slotIdx: number): FullCourtInput {
  const b = s.ball; const hasBall = b.kind === "held" && b.holderId === p.id;
  const teamBall = s.possessionTeam === p.team && b.kind !== "loose";
  const rim = getRimPos(getAttackHoop(p.team));
  let tx = p.dx; let tz = p.dz; let drive = false; let shootHeld = false;
  let passPressed = false; let stealPressed = false; let blockPressed = false;
  const isPracticeOpp = Boolean(s.practiceMode && p.team !== s.localTeam);

  if (isPracticeOpp) {
    // Ultra-easy teaching opponent: stands back patiently, never steals/blocks/shoots!
    const ownRim = getRimPos(p.team === "blue" ? "south" : "north");
    tx = slotIdx === 0 ? 0 : slotIdx === 1 ? -2.2 : 2.2;
    tz = ownRim.dz + (p.team === "blue" ? -1.4 : 1.4);
  } else if (b.kind === "loose") { tx = b.x; tz = b.z; drive = true; }
  else if (hasBall) {
    const zone = classifyFullCourtShot(p.dx, p.dz, p.team);
    const hasAllies = s.players.some((a) => a.team === p.team && a.id !== p.id);
    if (p.charging) shootHeld = p.meter < 0.65;
    else if (zone.inPaint && p.aiThinkTimer <= 0) { shootHeld = true; p.aiThinkTimer = 0.8; }
    else if (zone.distToRim < 3.6 && p.aiThinkTimer <= 0) {
      if (hasAllies && nextRng(s) < 0.36) passPressed = true; else shootHeld = true; p.aiThinkTimer = 0.95;
    } else { tx = rim.dx + Math.sin(s.seq * 0.03 + slotIdx) * 1.4; tz = rim.dz + (p.team === "blue" ? 1.55 : -1.55); drive = zone.distToRim > 3.2; }
  } else if (teamBall) {
    const slot = getAttackSlot(p.team, slotIdx); const cut = p.aiThinkTimer < 0.28 && slotIdx > 0;
    tx = cut ? rim.dx + p.aiCutSide * 0.9 : slot.dx; tz = cut ? rim.dz + (p.team === "blue" ? 1.15 : -1.15) : slot.dz; drive = cut;
  } else {
    const holder = b.holderId ? s.players.find((pl) => pl.id === b.holderId) : null;
    const opps = s.players.filter((o) => o.team !== p.team); const mark = opps[slotIdx % opps.length] ?? holder;
    if (mark) {
      const ownRim = getRimPos(p.team === "blue" ? "south" : "north");
      const rx = ownRim.dx - mark.dx; const rz = ownRim.dz - mark.dz; const len = Math.hypot(rx, rz) || 1;
      const cush = mark.id === b.holderId ? 1.05 : 1.35;
      tx = mark.dx + (rx / len) * cush; tz = mark.dz + (rz / len) * cush;
      if (mark.id === b.holderId && Math.hypot(mark.dx - p.dx, mark.dz - p.dz) < 1.15) {
        if (mark.charging || mark.action === "dunk" || mark.action === "layup") blockPressed = nextRng(s) < 0.14;
        else if (p.stealCd <= 0 && nextRng(s) < 0.025) stealPressed = true;
      }
    }
  }
  const dx = tx - p.dx; const dz = tz - p.dz; const d = Math.hypot(dx, dz);
  return {
    moveX: d > 0.22 ? clamp(-dz / d, -1, 1) : 0, moveZ: d > 0.22 ? clamp(dx / d, -1, 1) : 0,
    drive, shootHeld, passPressed, stealPressed, blockPressed, switchPressed: false,
  };
}

export function stepFullCourtMatch(
  s: FullCourtSimState, dtRaw: number, inputsByPlayerId: Readonly<Record<string, FullCourtInput>>,
): FullCourtStepOutcome {
  if (s.paused || s.finished) return { sfx: null, finished: null };
  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  let sfx: BasketballSfxKind | null = null; s.seq += 1;
  if (s.gradeTimer > 0) s.gradeTimer = Math.max(0, s.gradeTimer - dt);
  if (s.calloutTimer > 0) { s.calloutTimer = Math.max(0, s.calloutTimer - dt); if (s.calloutTimer === 0) s.callout = null; }

  if (s.inboundTimer > 0) {
    s.inboundTimer = Math.max(0, s.inboundTimer - dt);
    s.ball.vy -= 9.8 * dt; s.ball.y += s.ball.vy * dt;
    if (s.ball.y <= 0.16) { s.ball.y = 0.16; s.ball.vy = Math.abs(s.ball.vy) * 0.52; }
    if (s.inboundTimer === 0 && s.inboundTeam) { triggerInbound(s, s.inboundTeam); s.inboundTeam = null; }
    return { sfx, finished: null };
  }

  s.clockSec = Math.max(0, s.clockSec - dt);
  if (s.ball.kind === "held" || s.ball.kind === "pass") {
    s.shotClockSec = Math.max(0, s.shotClockSec - dt);
    if (s.shotClockSec <= 0 && s.possessionTeam) {
      const nextTeam: FullCourtTeam = s.possessionTeam === "blue" ? "red" : "blue";
      emitCallout(s, "SHOT CLOCK!", nextTeam); triggerInbound(s, nextTeam); return { sfx: "whistle", finished: null };
    }
  }
  if (s.clockSec <= 0) {
    if (s.quarter < 4) { s.quarter += 1; s.clockSec = FC_QUARTER_SEC; emitCallout(s, `QUARTER ${s.quarter}`, "gold"); sfx = "whistle"; }
    else if (s.blueScore === s.redScore) { s.clockSec = 45; emitCallout(s, "OVERTIME!", "gold"); sfx = "whistle"; }
    else { s.finished = true; emitCallout(s, s.blueScore > s.redScore ? "BLUE WINS!" : "RED WINS!", s.blueScore > s.redScore ? "blue" : "red"); return { sfx: "buzzer", finished: buildResult(s) }; }
  }

  const localInp = inputsByPlayerId[s.controlledPlayerId];
  if (s.mode === "solo" && localInp?.switchPressed && s.possessionTeam !== s.localTeam) {
    const allies = s.players.filter((p) => p.team === s.localTeam);
    let best = allies[0]!; let bestD = 999;
    for (const a of allies) {
      const d = Math.hypot(a.dx - s.ball.x, a.dz - s.ball.z);
      if (d < bestD && (allies.length === 1 || a.id !== s.controlledPlayerId || d < 1.3)) { bestD = d; best = a; }
    }
    s.controlledPlayerId = best.id;
  }

  const holder = s.ball.holderId ? s.players.find((p) => p.id === s.ball.holderId) ?? null : null;
  for (const p of s.players) { p.isUserControlled = p.id === s.controlledPlayerId; p.isPassTarget = false; }
  if (holder && holder.id === s.controlledPlayerId) {
    const pt = findPassTarget(s, holder, localInp?.moveX ?? 0, localInp?.moveZ ?? 0);
    if (pt) pt.isPassTarget = true;
  }

  let bSlot = 0; let rSlot = 0;
  for (const p of s.players) {
    const slotIdx = p.team === "blue" ? bSlot++ : rSlot++;
    p.stealCd = Math.max(0, p.stealCd - dt); p.crossCd = Math.max(0, p.crossCd - dt); p.aiThinkTimer = Math.max(0, p.aiThinkTimer - dt);
    if (p.actionDur > 0) {
      p.actionTimer += dt; p.actionProgress = clamp(p.actionTimer / p.actionDur, 0, 1);
      if (p.actionTimer >= p.actionDur) { p.action = "idle"; p.actionDur = 0; p.actionProgress = 0; p.jumpY = 0; }
    }
    if (p.action === "stunned") { p.vx *= 0.85; p.vz *= 0.85; continue; }

    const hInp = inputsByPlayerId[p.id];
    const inp = hInp && (!p.isBot || (s.mode === "solo" && p.id === s.controlledPlayerId)) ? hInp : computeBotInput(s, p, slotIdx);
    const hasBall = s.ball.kind === "held" && s.ball.holderId === p.id;
    const onDef = !hasBall && s.possessionTeam !== null && s.possessionTeam !== p.team;
    let cx = inp.moveZ; let cz = -inp.moveX; const mag = Math.hypot(cx, cz); if (mag > 1) { cx /= mag; cz /= mag; }

    if (hasBall && inp.drive && !p.prevDrive && p.crossCd <= 0 && p.stamina >= 14 && !p.charging) {
      p.crossCd = 1.15; p.stamina = Math.max(0, p.stamina - 14); p.dribbleHand = p.dribbleHand === 1 ? -1 : 1;
      setAction(p, "crossover", 0.36); sfx = "crossover";
      for (const opp of s.players) {
        if (opp.team !== p.team && Math.hypot(opp.dx - p.dx, opp.dz - p.dz) < 1.18) {
          setAction(opp, "stunned", 1.15); sfx = "ankle-break";
          if (p.id === s.controlledPlayerId) emitCallout(s, "ANKLE BREAKER!", "gold");
        }
      }
    }

    if (hasBall) {
      const zone = classifyFullCourtShot(p.dx, p.dz, p.team);
      if (inp.passPressed) { const target = findPassTarget(s, p, inp.moveX, inp.moveZ); if (target) sfx = launchPass(s, p, target); }
      else if (inp.shootHeld && !p.charging) {
        if (zone.inPaint) sfx = launchShot(s, p, 0.68);
        else { p.charging = true; p.meter = 0; setAction(p, "shoot", 1.1); sfx = "charge"; }
      } else if (p.charging) {
        p.meter = clamp(p.meter + dt * (s.practiceMode ? 0.68 : 0.95), 0, 1);
        if (!inp.shootHeld || p.meter >= 1) sfx = launchShot(s, p, p.meter);
      }
    } else {
      p.charging = false; p.meter = 0;
      if (onDef && inp.blockPressed && p.action !== "block") {
        setAction(p, "block", 0.48);
        const b = s.ball;
        if (b.kind === "shot" && !b.shotBlocked && b.flightT < 0.42 && Math.hypot(b.x - p.dx, b.z - p.dz) < 1.55) {
          Object.assign(b, { shotBlocked: true, kind: "loose", vx: (p.dx - b.startX) * 2.2 + (nextRng(s) - 0.5) * 2.6, vy: 2.4, vz: (p.dz - b.startZ) * 2.2 });
          p.blocks += 1; s.lastGrade = "BLOCKED"; s.gradeTimer = 1.05; s.cameraShakeSeq += 1; s.cameraShakePower = 0.34;
          emitCallout(s, "BLOCKED!", p.team); sfx = "block";
        }
      } else if (onDef && inp.stealPressed && p.stealCd <= 0 && holder && holder.team !== p.team) {
        p.stealCd = 1.25; setAction(p, "steal", 0.34);
        if (Math.hypot(holder.dx - p.dx, holder.dz - p.dz) < 1.2 && nextRng(s) < 0.42) {
          p.steals += 1; s.ball.kind = "held"; s.ball.holderId = p.id; s.possessionTeam = p.team; s.shotClockSec = FC_SHOT_CLOCK_SEC; s.lastPasserId = null;
          if (s.mode === "solo" && p.team === s.localTeam) s.controlledPlayerId = p.id;
          emitCallout(s, "STEAL!", p.team); sfx = "steal";
        }
      }
    }
    p.prevDrive = inp.drive;

    const sprinting = inp.drive && p.stamina > 4 && !p.charging;
    const rawSpd = p.action === "crossover" ? 5.15 : sprinting ? 4.75 : onDef ? 3.55 : 3.65;
    const baseSpd = s.practiceMode && p.team !== s.localTeam ? rawSpd * 0.36 : rawSpd;
    if (p.action === "dunk" || p.action === "layup") {
      const rim = getRimPos(getAttackHoop(p.team)); const l = Math.min(1, dt * 6.5);
      p.dx += (rim.dx - p.dx) * l; p.dz += (rim.dz + (p.team === "blue" ? 0.32 : -0.32) - p.dz) * l;
      p.jumpY = Math.sin(p.actionProgress * Math.PI) * (p.action === "dunk" ? 1.45 : 0.88);
    } else {
      const acc = Math.min(1, dt * 11);
      p.vx += ((p.charging ? 0 : cx * baseSpd) - p.vx) * acc; p.vz += ((p.charging ? 0 : cz * baseSpd) - p.vz) * acc;
      p.dx = clamp(p.dx + p.vx * dt, FC_MIN_DX, FC_MAX_DX); p.dz = clamp(p.dz + p.vz * dt, FC_MIN_DZ, FC_MAX_DZ);
      p.jumpY = p.action === "block" ? Math.sin(p.actionProgress * Math.PI) * 0.96 : p.action === "shoot" && !p.charging ? Math.sin(p.actionProgress * Math.PI) * 0.62 : 0;
    }
    p.stamina = clamp(p.stamina + (sprinting ? -22 : 16) * dt, 0, 100);
    const spd = Math.hypot(p.vx, p.vz);
    if (p.actionDur === 0) p.action = hasBall ? (sprinting && spd > 1.5 ? "drive" : "dribble") : onDef ? "defend" : "idle";
    if (spd > 0.25 && !p.charging) p.yaw = Math.atan2(p.vx, p.vz);
    else if (hasBall) { const rim = getRimPos(getAttackHoop(p.team)); p.yaw = Math.atan2(rim.dx - p.dx, rim.dz - p.dz); }
    else p.yaw = Math.atan2(s.ball.x - p.dx, s.ball.z - p.dz);
  }

  for (let i = 0; i < s.players.length; i += 1) {
    for (let j = i + 1; j < s.players.length; j += 1) {
      const a = s.players[i]!; const b = s.players[j]!;
      const dx = b.dx - a.dx; const dz = b.dz - a.dz; const dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < 0.76) {
        const push = (0.76 - dist) * 0.5;
        a.dx = clamp(a.dx - (dx / dist) * push, FC_MIN_DX, FC_MAX_DX); a.dz = clamp(a.dz - (dz / dist) * push, FC_MIN_DZ, FC_MAX_DZ);
        b.dx = clamp(b.dx + (dx / dist) * push, FC_MIN_DX, FC_MAX_DX); b.dz = clamp(b.dz + (dz / dist) * push, FC_MIN_DZ, FC_MAX_DZ);
      }
    }
  }

  const b = s.ball;
  if (b.kind === "held") {
    const h = s.players.find((p) => p.id === b.holderId);
    if (h) {
      b.x = h.dx + Math.cos(h.yaw) * 0.3 * h.dribbleHand + Math.sin(h.yaw) * 0.28; b.z = h.dz - Math.sin(h.yaw) * 0.3 * h.dribbleHand + Math.cos(h.yaw) * 0.28;
      b.y = h.charging ? 1.12 + h.meter * 0.45 : 0.16 + Math.abs(Math.sin(s.seq * 0.16)) * 0.62;
      if (h.id === s.controlledPlayerId && !h.charging && Math.hypot(h.vx, h.vz) > 0.4) { s.dribbleSfxAcc += dt; if (s.dribbleSfxAcc >= 0.46) { s.dribbleSfxAcc = 0; if (!sfx) sfx = "dribble"; } }
    }
  } else if (b.kind === "pass") {
    const target = s.players.find((p) => p.id === b.passTargetId); if (target) { b.endX = target.dx; b.endZ = target.dz; }
    b.flightT = Math.min(1, b.flightT + dt / b.flightDur);
    b.x = b.startX + (b.endX - b.startX) * b.flightT; b.z = b.startZ + (b.endZ - b.startZ) * b.flightT; b.y = b.startY + (b.endY - b.startY) * b.flightT + Math.sin(b.flightT * Math.PI) * 0.56;
    if (b.flightT >= 1 && target) { b.kind = "held"; b.holderId = target.id; b.passTargetId = null; s.possessionTeam = target.team; if (s.mode === "solo" && target.team === s.localTeam) s.controlledPlayerId = target.id; sfx = "rebound"; }
  } else if (b.kind === "shot") {
    b.flightT = Math.min(1, b.flightT + dt / b.flightDur);
    const arcH = b.shotKind === "three" ? 2.45 : b.shotKind === "jumper" ? 1.75 : b.shotKind === "dunk" ? 0.76 : 0.96;
    b.x = b.startX + (b.endX - b.startX) * b.flightT; b.z = b.startZ + (b.endZ - b.startZ) * b.flightT;
    b.y = b.startY + (b.endY - b.startY) * b.flightT + Math.sin(b.flightT * Math.PI) * arcH;
    if (b.flightT >= 1) {
      const shooter = s.players.find((p) => p.id === b.shooterId);
      const isNorth = b.targetHoop === "north"; const rimPow = b.shotKind === "dunk" ? 1 : b.shotMade ? 0.35 : 0.65;
      if (isNorth) { s.northRimSeq += 1; s.northRimPower = rimPow; } else { s.southRimSeq += 1; s.southRimPower = rimPow; }
      if (b.shotMade && shooter) {
        if (shooter.team === "blue") s.blueScore += b.shotPoints; else s.redScore += b.shotPoints;
        shooter.points += b.shotPoints;
        if (s.lastPasserId && s.lastPasserId !== shooter.id) {
          const passer = s.players.find((p) => p.id === s.lastPasserId);
          if (passer && passer.team === shooter.team) passer.assists += 1;
        }
        setAction(shooter, "celebrate", 0.72);
        if (b.shotKind === "dunk") { s.cameraShakeSeq += 1; s.cameraShakePower = 0.42; emitCallout(s, "MONSTER DUNK!", "gold"); sfx = "dunk"; }
        else if (b.shotKind === "three" && b.shotPerfect) { emitCallout(s, "GREEN +3!", "green"); sfx = "swish"; }
        else { emitCallout(s, `+${b.shotPoints} ${shooter.name.toUpperCase()}`, shooter.team); sfx = "swish"; }
        if (s.blueScore >= s.targetScore || s.redScore >= s.targetScore) {
          s.finished = true; emitCallout(s, s.blueScore >= s.targetScore ? "BLUE WINS!" : "RED WINS!", s.blueScore >= s.targetScore ? "blue" : "red");
          return { sfx: "buzzer", finished: buildResult(s) };
        }
        Object.assign(b, { kind: "loose", vx: 0, vy: -1.8, vz: 0 });
        s.inboundTimer = 0.78; s.inboundTeam = shooter.team === "blue" ? "red" : "blue";
      } else {
        Object.assign(b, { kind: "loose", vx: (nextRng(s) - 0.5) * 3.1, vy: 1.9 + nextRng(s) * 1.1, vz: (isNorth ? 1 : -1) * (1.8 + nextRng(s) * 1.4) });
        s.possessionTeam = null; sfx = "clank";
      }
    }
  } else {
    b.vy -= 9.8 * dt; b.x = clamp(b.x + b.vx * dt, FC_MIN_DX, FC_MAX_DX); b.z = clamp(b.z + b.vz * dt, FC_MIN_DZ, FC_MAX_DZ); b.y += b.vy * dt;
    if (b.y <= 0.16) { b.y = 0.16; b.vy = Math.abs(b.vy) * 0.62; b.vx *= 0.84; b.vz *= 0.84; }
    if (b.y < 1.35 && s.inboundTimer <= 0) {
      for (const p of s.players) {
        if (p.action !== "stunned" && Math.hypot(p.dx - b.x, p.dz - b.z) < 0.72) {
          b.kind = "held"; b.holderId = p.id; s.possessionTeam = p.team; s.shotClockSec = FC_SHOT_CLOCK_SEC; s.lastPasserId = null; p.rebounds += 1;
          if (s.mode === "solo" && p.team === s.localTeam) s.controlledPlayerId = p.id;
          sfx = "rebound"; break;
        }
      }
    }
  }
  return { sfx, finished: null };
}

export function snapshotFullCourtFrame(s: FullCourtSimState): FullCourtLiveFrame {
  const c = s.players.find((p) => p.id === s.controlledPlayerId) ?? s.players[0]!;
  const z = classifyFullCourtShot(c.dx, c.dz, c.team);
  return {
    active: true, format: s.format, mode: s.mode, paused: s.paused, finished: s.finished,
    blueScore: s.blueScore, redScore: s.redScore, targetScore: s.targetScore, quarter: s.quarter,
    clockSec: s.clockSec, shotClockSec: s.shotClockSec, possessionTeam: s.possessionTeam,
    controlledPlayerId: s.controlledPlayerId, localTeam: s.localTeam, charging: c.charging,
    shotMeter: c.meter, sweetMin: FC_SWEET_MIN, sweetMax: FC_SWEET_MAX, canDunk: z.inPaint, shotPoints: z.points,
    lastGrade: s.lastGrade, gradeTimer: s.gradeTimer, ball: { ...s.ball }, callout: s.callout,
    northRimSeq: s.northRimSeq, northRimPower: s.northRimPower, southRimSeq: s.southRimSeq, southRimPower: s.southRimPower,
    cameraShakeSeq: s.cameraShakeSeq, cameraShakePower: s.cameraShakePower,
    cameraFocusDx: s.ball.x * 0.65 + c.dx * 0.35, cameraFocusDz: s.ball.z * 0.65 + c.dz * 0.35, seq: s.seq,
    players: s.players.map((p): FullCourtPlayerState => ({
      id: p.id, name: p.name, jersey: p.jersey, team: p.team, isBot: p.isBot, isUserControlled: p.isUserControlled, isPassTarget: p.isPassTarget,
      dx: p.dx, dz: p.dz, vx: p.vx, vz: p.vz, yaw: p.yaw, jumpY: p.jumpY, action: p.action, actionProgress: p.actionProgress,
      dribbleHand: p.dribbleHand, stamina: p.stamina, skinHex: p.skinHex, hairHex: p.hairHex,
      points: p.points, assists: p.assists, steals: p.steals, blocks: p.blocks, rebounds: p.rebounds,
    })),
  };
}

export function packFullCourtSync(s: FullCourtSimState): FullCourtPackedSync {
  const b = s.ball;
  return {
    seq: s.seq, fmt: s.format, bs: s.blueScore, rs: s.redScore, q: s.quarter, clk: round2(s.clockSec), sc: round2(s.shotClockSec), fin: s.finished, pt: s.possessionTeam,
    nSeq: s.northRimSeq, nPow: round2(s.northRimPower), sSeq: s.southRimSeq, sPow: round2(s.southRimPower), shSeq: s.cameraShakeSeq, shPow: round2(s.cameraShakePower),
    cSeq: s.callout?.seq ?? 0, cTxt: s.callout?.text ?? null, cTone: s.callout?.tone ?? "gold",
    b: [b.kind, round2(b.x), round2(b.y), round2(b.z), b.holderId, b.targetHoop, round2(b.flightT), b.shotPoints, b.shotKind, b.shotMade, b.shotPerfect],
    p: s.players.map((p) => [p.id, round2(p.dx), round2(p.dz), round2(p.yaw), round2(p.jumpY), p.action, round2(p.actionProgress), p.dribbleHand, Math.round(p.stamina), p.points]),
  };
}
export function applyFullCourtSync(s: FullCourtSimState, pk: FullCourtPackedSync, localUserId: string): void {
  if (pk.seq < s.seq) return;
  Object.assign(s, { seq: pk.seq, blueScore: pk.bs, redScore: pk.rs, quarter: pk.q, clockSec: pk.clk, shotClockSec: pk.sc, finished: pk.fin, possessionTeam: pk.pt, northRimSeq: pk.nSeq, northRimPower: pk.nPow, southRimSeq: pk.sSeq, southRimPower: pk.sPow, cameraShakeSeq: pk.shSeq, cameraShakePower: pk.shPow, callout: pk.cTxt ? { text: pk.cTxt, tone: pk.cTone, seq: pk.cSeq } : null, controlledPlayerId: localUserId });
  const [kind, bx, by, bz, holderId, hoop, ft, pts, sk, made, perf] = pk.b;
  Object.assign(s.ball, { kind, x: bx, y: by, z: bz, holderId, targetHoop: hoop, flightT: ft, shotPoints: pts, shotKind: sk, shotMade: made, shotPerfect: perf });
  for (const [id, dx, dz, yaw, jumpY, action, ap, hand, stam, points] of pk.p) {
    const pl = s.players.find((x) => x.id === id);
    if (pl) Object.assign(pl, { vx: (dx - pl.dx) * 14, vz: (dz - pl.dz) * 14, dx, dz, yaw, jumpY, action, actionProgress: ap, dribbleHand: hand, stamina: stam, points, isUserControlled: pl.id === localUserId });
  }
}

/** Smoothly advances client-side basketball visuals between 15Hz host snapshots. */
export function stepFullCourtClientVisuals(s: FullCourtSimState, rawDt: number): void {
  if (s.paused || s.finished) return;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  for (const p of s.players) {
    p.dx = clamp(p.dx + p.vx * dt * 0.42, FC_MIN_DX, FC_MAX_DX); p.dz = clamp(p.dz + p.vz * dt * 0.42, FC_MIN_DZ, FC_MAX_DZ);
    p.vx *= 0.88; p.vz *= 0.88;
    if (p.action !== "idle" && p.action !== "dribble" && p.action !== "drive" && p.action !== "defend" && p.action !== "stunned" && p.action !== "celebrate") {
      p.actionProgress = clamp(p.actionProgress + dt * 1.9, 0, 1);
    }
  }
  if (s.ball.kind === "loose") s.ball.y = Math.max(0.16, s.ball.y - 3.2 * dt);
}

/** Hands a disconnected human slot seamlessly over to an AI hooper mid-match. */
export function handoffFullCourtPlayerToBot(s: FullCourtSimState, userId: string, resetInFlightBall = false): boolean {
  const pl = s.players.find((x) => x.id === userId && !x.isBot);
  if (!pl) return false;
  pl.isBot = true; pl.isUserControlled = false;
  if (resetInFlightBall && (s.ball.kind === "pass" || s.ball.kind === "shot")) {
    Object.assign(s.ball, { kind: "loose", holderId: null, passTargetId: null, vx: 0, vy: 1.6, vz: 0 });
  }
  emitCallout(s, `${pl.name} -> BOT SUB`, pl.team);
  return true;
}
