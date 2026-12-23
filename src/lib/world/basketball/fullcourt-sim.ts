import {
  classifyFullCourtShot, computeFullCourtBotInput, computeFullCourtContest,
  executeFullCourtPumpFake, executeFullCourtSkillMove, findFcPassTarget,
  getAttackHoop, getRimPos, projectFcMove, type FcAiPlayerView,
} from "@/lib/world/basketball/fullcourt-ai";
import { getRoleSpec, ROLE_ORDER } from "@/lib/world/basketball/fullcourt-roles";
import {
  applyFullCourtSync, buildFullCourtResult, handoffFullCourtPlayerToBot, packFullCourtSync, stepFullCourtClientVisuals,
} from "@/lib/world/basketball/fullcourt-sync";
import {
  FC_BLOCK_CD, FC_CENTER_DZ, FC_MAX_DX, FC_MAX_DZ, FC_MIN_DX, FC_MIN_DZ,
  FC_NORTH_RIM, FC_QUARTER_SEC, FC_SHOT_CLOCK_SEC, FC_SOUTH_RIM, FC_STEAL_CD,
  FC_SWEET_MAX, FC_SWEET_MIN,
  type FullCourtBallState, type FullCourtCallout, type FullCourtCamView,
  type FullCourtFormat, type FullCourtInput, type FullCourtLiveFrame,
  type FullCourtMatchResult, type FullCourtMode, type FullCourtPosition,
  type FullCourtPlayerAction, type FullCourtPlayerState, type FullCourtRosterSpec,
  type FullCourtShotGrade, type FullCourtShotKind, type FullCourtTeam,
} from "@/lib/world/basketball/fullcourt-types";
import {
  classifyShotQuality, evaluateRealisticShot, rollDynamicShotWindow, selectDunkPackage,
  type ShotQualityLabel,
} from "@/lib/world/basketball/shot-mechanics";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

export {
  applyFullCourtSync, classifyFullCourtShot, getAttackHoop, getRimPos,
  handoffFullCourtPlayerToBot, packFullCourtSync, stepFullCourtClientVisuals,
};

export const EMPTY_FC_INPUT: FullCourtInput = {
  moveX: 0, moveZ: 0, drive: false, shootHeld: false,
  passPressed: false, stealPressed: false, blockPressed: false, switchPressed: false,
  skillPressed: false, pumpFakePressed: false, camView: "broadcast",
};

interface InternalPlayer extends FcAiPlayerView {
  burstVx: number;
  burstVz: number;
}

export interface FullCourtSimState {
  format: FullCourtFormat; mode: FullCourtMode; camView: FullCourtCamView;
  paused: boolean; finished: boolean; practiceMode?: boolean;
  blueScore: number; redScore: number; targetScore: number;
  quarter: number; clockSec: number; shotClockSec: number;
  possessionTeam: FullCourtTeam | null; localUserId: string; controlledPlayerId: string;
  localTeam: FullCourtTeam; players: InternalPlayer[]; ball: FullCourtBallState;
  lastPasserId: string | null; inboundTimer: number; inboundTeam: FullCourtTeam | null;
  lastGrade: FullCourtShotGrade | null; lastShotQuality: ShotQualityLabel | null; gradeTimer: number; meterOff: boolean;
  takeover: number; takeoverSec: number; screenTimer: number; screenerId: string | null;
  callout: FullCourtCallout | null; calloutTimer: number;
  northRimSeq: number; northRimPower: number; southRimSeq: number; southRimPower: number;
  cameraShakeSeq: number; cameraShakePower: number; dribbleSfxAcc: number; rng: number; seq: number;
}

export interface FullCourtStepOutcome { sfx: BasketballSfxKind | null; finished: FullCourtMatchResult | null; }

const POSITIONS: readonly FullCourtPosition[] = ["PG", "SG", "SF", "PF", "C"];
const BLUE_BOTS = [{ name: "Walker", jersey: 15 }, { name: "Mika", jersey: 23 }, { name: "Kobe", jersey: 21 }, { name: "Tatum", jersey: 0 }, { name: "Bam", jersey: 13 }] as const;
const RED_BOTS = [{ name: "Drummond", jersey: 25 }, { name: "Reyes", jersey: 2 }, { name: "Santos", jersey: 7 }, { name: "Cruz", jersey: 34 }, { name: "Vega", jersey: 32 }] as const;
const SKINS = ["#E8BE9E", "#D6A17C", "#C58C63", "#F0CAAE", "#A66E4E", "#DFB18D"] as const;
const HAIRS = ["#111827", "#1F2937", "#3B2314", "#0F172A", "#2B1B12", "#18181B"] as const;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const nextRng = (s: FullCourtSimState) => ((s.rng = (s.rng * 1664525 + 1013904223) >>> 0) / 0x100000000);
const setAction = (p: InternalPlayer, action: FullCourtPlayerAction, dur: number) => {
  p.action = action; p.actionTimer = 0; p.actionDur = dur; p.actionProgress = 0;
};
const emitCallout = (s: FullCourtSimState, text: string, tone: FullCourtCallout["tone"]) => {
  s.callout = { text, tone, seq: (s.callout?.seq ?? 0) + 1 };
  s.calloutTimer = 1.65;
};

export function createFullCourtMatch(
  format: FullCourtFormat, mode: FullCourtMode, localUserId: string, localUserName: string,
  customRoster?: readonly FullCourtRosterSpec[], seed = 4201, localRole: FullCourtPosition = "PG",
): FullCourtSimState {
  const cap = format === "5v5" ? 5 : format === "3v3" ? 3 : format === "2v2" ? 2 : 1;
  const specs: FullCourtRosterSpec[] = customRoster ? [...customRoster] : [];
  if (specs.length === 0) specs.push({ id: localUserId, name: localUserName || "You", team: "blue", isBot: false, jersey: 15, pos: localRole });
  for (const team of ["blue", "red"] as const) {
    const pool = team === "blue" ? BLUE_BOTS : RED_BOTS;
    const taken = new Set(specs.filter((r) => r.team === team && r.pos).map((r) => r.pos!));
    for (let idx = specs.filter((r) => r.team === team).length; idx < cap; idx += 1) {
      const bot = pool[idx % pool.length]!; const np = ROLE_ORDER.find((rp) => !taken.has(rp)) ?? ROLE_ORDER[idx % 5]!; taken.add(np);
      specs.push({ id: `fc-bot-${team}-${idx + 1}`, name: bot.name, team, isBot: true, jersey: bot.jersey, pos: np });
    }
  }
  const xInit = [0, -5.2, 5.2, -5.8, 2.6] as const; let bSlot = 0; let rSlot = 0;
  const players: InternalPlayer[] = specs.map((sp, i) => {
    const isBlue = sp.team === "blue"; const slot = isBlue ? bSlot++ : rSlot++;
    return {
      id: sp.id, name: sp.name.slice(0, 14), jersey: sp.jersey ?? (isBlue ? 10 + slot * 5 : 20 + slot * 3), pos: sp.pos ?? POSITIONS[slot % 5],
      team: sp.team, isBot: sp.isBot, isUserControlled: sp.id === localUserId, isPassTarget: false,
      dx: xInit[slot % 5]!, dz: isBlue ? FC_CENTER_DZ + 1.9 + slot * 0.9 : FC_CENTER_DZ - 1.9 - slot * 0.9,
      vx: 0, vz: 0, yaw: isBlue ? Math.PI : 0, jumpY: 0, action: "idle", actionProgress: 0,
      dribbleHand: 1, stamina: 100, isFatigued: false, streak: 0, skinHex: SKINS[i % SKINS.length]!, hairHex: HAIRS[i % HAIRS.length]!,
      points: 0, assists: 0, steals: 0, blocks: 0, rebounds: 0, actionTimer: 0, actionDur: 0, stealCd: 0, blockCd: 0, crossCd: 0, fakeCd: 0, fakeBiteTimer: 0,
      aiThinkTimer: 0.5 + (i % 3) * 0.25, aiCutSide: i % 2 === 0 ? 1 : -1, prevDrive: false, charging: false, meter: 0,
      greenCenter: 0.72, greenMin: 0.69, greenMax: 0.75, goodMin: FC_SWEET_MIN, goodMax: FC_SWEET_MAX, burstVx: 0, burstVz: 0,
    };
  });
  const localP = players.find((p) => p.id === localUserId) ?? players[0]!;
  const st = players.find((p) => p.team === "blue") ?? players[0]!;
  return {
    format, mode, camView: "broadcast", paused: false, finished: false,
    blueScore: 0, redScore: 0, targetScore: format === "5v5" || format === "3v3" ? 21 : 15,
    quarter: 1, clockSec: FC_QUARTER_SEC, shotClockSec: FC_SHOT_CLOCK_SEC,
    possessionTeam: "blue", localUserId, controlledPlayerId: mode === "solo" ? st.id : localP.id, localTeam: localP.team, players,
    ball: {
      kind: "held", x: st.dx, y: 0.72, z: st.dz, vx: 0, vy: 0, vz: 0,
      holderId: st.id, passTargetId: null, shooterId: null, targetHoop: "north",
      shotMade: false, shotBlocked: false, shotPoints: 2, shotPerfect: false, shotKind: "jumper",
      flightT: 0, flightDur: 0.76, startX: st.dx, startY: 1.4, startZ: st.dz,
      endX: FC_NORTH_RIM.dx, endY: FC_NORTH_RIM.y, endZ: FC_NORTH_RIM.dz,
    },
    lastPasserId: null, inboundTimer: 0, inboundTeam: null, lastGrade: null, lastShotQuality: null, gradeTimer: 0, meterOff: false, takeover: 0, takeoverSec: 0, screenTimer: 0, screenerId: null, callout: null, calloutTimer: 0,
    northRimSeq: 0, northRimPower: 0, southRimSeq: 0, southRimPower: 0, cameraShakeSeq: 0, cameraShakePower: 0, dribbleSfxAcc: 0, rng: seed >>> 0, seq: 1,
  };
}

function launchPass(s: FullCourtSimState, passer: InternalPlayer, target: InternalPlayer): BasketballSfxKind {
  setAction(passer, "pass", 0.28);
  passer.yaw = Math.atan2(target.dx - passer.dx, target.dz - passer.dz);
  passer.charging = false; passer.meter = 0;
  const dist = Math.hypot(target.dx - passer.dx, target.dz - passer.dz);
  Object.assign(s.ball, {
    kind: "pass", holderId: null, passTargetId: target.id, shooterId: passer.id, flightT: 0,
    flightDur: clamp(0.24 + dist * 0.028, 0.24, 0.52),
    startX: passer.dx, startY: 1.08, startZ: passer.dz,
    endX: clamp(target.dx + target.vx * 0.22, FC_MIN_DX, FC_MAX_DX),
    endY: 1.04,
    endZ: clamp(target.dz + target.vz * 0.22, FC_MIN_DZ, FC_MAX_DZ),
  });
  s.lastPasserId = passer.id;
  return "crossover";
}

function launchShot(s: FullCourtSimState, shooter: InternalPlayer, meterVal: number, pullAway: boolean): BasketballSfxKind {
  const hoop = getAttackHoop(shooter.team); const rim = getRimPos(hoop);
  const zone = classifyFullCourtShot(shooter.dx, shooter.dz, shooter.team);
  const wasEuro = shooter.action === "eurostep";
  const rawContest = computeFullCourtContest(s.players, shooter, s.practiceMode, s.localTeam);
  const spd = Math.hypot(shooter.vx, shooter.vz);
  const canSlam = zone.inPaint && shooter.stamina >= 18 && !wasEuro && (spd > 1.7 || shooter.prevDrive) && (rawContest < 0.62 || shooter.streak >= 2);
  const shotKind: FullCourtShotKind = canSlam ? "dunk" : zone.inPaint ? "layup" : pullAway ? "fadeaway" : zone.isThree ? "three" : "jumper";
  const contest = shotKind === "fadeaway" ? rawContest * 0.58 : wasEuro ? rawContest * 0.5 : rawContest;
  const dunkStyle = shotKind === "dunk" ? selectDunkPackage(shooter.streak >= 2, contest, spd / 6.2, () => nextRng(s)) : undefined;
  shooter.dunkStyle = dunkStyle;

  const role = getRoleSpec(shooter.pos);
  const localTakeover = shooter.team === s.localTeam && s.takeoverSec > 0;
  const evalRes = evaluateRealisticShot({
    rng: () => nextRng(s), category: shotKind, contest, stamina: shooter.stamina, isFatigued: shooter.isFatigued,
    isHotOrZone: shooter.streak >= 2 || localTakeover, styleWindowBonus: shotKind === "three" ? role.threeBoost : zone.inPaint ? role.paintBoost : 0,
    meterOff: shooter.id === s.controlledPlayerId && s.meterOff, practiceMode: Boolean(s.practiceMode && shooter.team === s.localTeam), meterVal,
    window: { greenCenter: shooter.greenCenter, greenMin: shooter.greenMin, greenMax: shooter.greenMax, goodMin: shooter.goodMin, goodMax: shooter.goodMax },
    fromDx: shooter.dx, distToRim: zone.distToRim,
  });
  if (shotKind === "dunk") { shooter.stamina = Math.max(0, shooter.stamina - 16); setAction(shooter, "dunk", 0.68); }
  else if (shotKind === "layup") setAction(shooter, "layup", 0.54);
  else {
    setAction(shooter, shotKind === "fadeaway" ? "fadeaway" : "shoot", 0.56);
    if (shotKind === "fadeaway") { const rx = rim.dx - shooter.dx; const rz = rim.dz - shooter.dz; const rl = Math.hypot(rx, rz) || 1; shooter.burstVx = -(rx / rl) * 2.8; shooter.burstVz = -(rz / rl) * 2.8; }
  }
  if (shooter.id === s.controlledPlayerId) { s.lastGrade = evalRes.grade; s.lastShotQuality = evalRes.qualityLabel; s.gradeTimer = 1.25; }
  shooter.yaw = Math.atan2(rim.dx - shooter.dx, rim.dz - shooter.dz); shooter.charging = false; shooter.meter = 0;
  Object.assign(s.ball, {
    kind: "shot", holderId: null, passTargetId: null, shooterId: shooter.id, targetHoop: hoop,
    shotMade: evalRes.made, shotBlocked: false, shotPoints: zone.isThree ? 3 : 2, shotPerfect: evalRes.perfect, shotKind,
    dunkStyle, bankShot: evalRes.bankShot, rimRattle: evalRes.rimRattle,
    flightT: 0, flightDur: shotKind === "dunk" ? 0.54 : shotKind === "layup" ? 0.5 : shotKind === "three" ? 0.92 : 0.76,
    startX: shooter.dx, startY: shotKind === "dunk" ? 1.85 : 1.62, startZ: shooter.dz,
    endX: rim.dx + (evalRes.made ? 0 : (nextRng(s) - 0.5) * 0.46), endY: rim.y, endZ: rim.dz + (evalRes.made ? 0 : (nextRng(s) - 0.5) * 0.38),
  });
  return "charge";
}

function triggerInbound(s: FullCourtSimState, team: FullCourtTeam) {
  const dir = team === "blue" ? -1 : 1; const baseDz = team === "blue" ? FC_SOUTH_RIM.dz - 0.9 : FC_NORTH_RIM.dz + 0.9;
  let bIdx = 0; let rIdx = 0;
  for (const p of s.players) {
    const isBlue = p.team === "blue"; const slot = isBlue ? bIdx++ : rIdx++;
    p.vx = 0; p.vz = 0; p.burstVx = 0; p.burstVz = 0; p.jumpY = 0; p.charging = false; p.meter = 0; p.fakeBiteTimer = 0; p.yaw = isBlue ? Math.PI : 0;
    p.dx = slot === 0 ? 0 : (slot % 2 === 1 ? -1 : 1) * (p.team === team ? 4.2 : 3.4);
    p.dz = clamp(p.team === team ? baseDz + dir * slot * 1.4 : FC_CENTER_DZ - dir * (1.8 + slot * 0.9), FC_MIN_DZ + 0.65, FC_MAX_DZ - 0.65);
    setAction(p, "idle", 0);
  }
  const st = s.players.find((p) => p.team === team && p.id === s.localUserId) ?? s.players.find((p) => p.team === team)!;
  s.possessionTeam = team; s.shotClockSec = FC_SHOT_CLOCK_SEC; s.lastPasserId = null;
  if (s.mode === "solo" && team === s.localTeam) s.controlledPlayerId = st.id;
  Object.assign(s.ball, { kind: "held", holderId: st.id, x: st.dx, y: 0.72, z: st.dz });
}

export function stepFullCourtMatch(
  s: FullCourtSimState, dtRaw: number, inputsByPlayerId: Readonly<Record<string, FullCourtInput>>,
): FullCourtStepOutcome {
  if (s.paused || s.finished) return { sfx: null, finished: null };
  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  let sfx: BasketballSfxKind | null = null; s.seq += 1;
  if (s.gradeTimer > 0) s.gradeTimer = Math.max(0, s.gradeTimer - dt);
  if (s.calloutTimer > 0) { s.calloutTimer = Math.max(0, s.calloutTimer - dt); if (s.calloutTimer === 0) s.callout = null; }
  if (s.takeoverSec > 0) { s.takeoverSec = Math.max(0, s.takeoverSec - dt); if (s.takeoverSec === 0) s.takeover = 0; }
  if (s.screenTimer > 0) { s.screenTimer = Math.max(0, s.screenTimer - dt); if (s.screenTimer === 0) s.screenerId = null; }

  const localInp = inputsByPlayerId[s.controlledPlayerId];
  if (localInp?.camView) s.camView = localInp.camView;
  if (localInp?.meterOff !== undefined) s.meterOff = localInp.meterOff;

  if (s.inboundTimer > 0) {
    s.inboundTimer = Math.max(0, s.inboundTimer - dt); s.ball.vy -= 9.8 * dt; s.ball.y += s.ball.vy * dt;
    if (s.ball.y <= 0.16) { s.ball.y = 0.16; s.ball.vy = Math.abs(s.ball.vy) * 0.52; }
    if (s.inboundTimer === 0 && s.inboundTeam) { triggerInbound(s, s.inboundTeam); s.inboundTeam = null; }
    return { sfx, finished: null };
  }
  s.clockSec = Math.max(0, s.clockSec - dt);
  if (s.ball.kind === "held" || s.ball.kind === "pass") {
    s.shotClockSec = Math.max(0, s.shotClockSec - dt);
    if (s.shotClockSec <= 0 && s.possessionTeam) { const nt: FullCourtTeam = s.possessionTeam === "blue" ? "red" : "blue"; emitCallout(s, "SHOT CLOCK!", nt); triggerInbound(s, nt); return { sfx: "whistle", finished: null }; }
  }
  if (s.clockSec <= 0) {
    if (s.quarter < 4) { s.quarter += 1; s.clockSec = FC_QUARTER_SEC; emitCallout(s, `QUARTER ${s.quarter}`, "gold"); sfx = "whistle"; }
    else if (s.blueScore === s.redScore) { s.clockSec = 45; emitCallout(s, "OVERTIME!", "gold"); sfx = "whistle"; }
    else { s.finished = true; emitCallout(s, s.blueScore > s.redScore ? "BLUE WINS!" : "RED WINS!", s.blueScore > s.redScore ? "blue" : "red"); return { sfx: "buzzer", finished: buildFullCourtResult(s) }; }
  }

  if (s.mode === "solo" && localInp?.switchPressed && s.possessionTeam !== s.localTeam) {
    const allies = s.players.filter((p) => p.team === s.localTeam);
    let best = allies[0]!; let bestD = 999;
    for (const a of allies) {
      const d = Math.hypot(a.dx - s.ball.x, a.dz - s.ball.z);
      if (d < bestD && (allies.length === 1 || a.id !== s.controlledPlayerId || d < 1.8)) { bestD = d; best = a; }
    }
    s.controlledPlayerId = best.id;
  }

  const holder = s.ball.holderId ? s.players.find((p) => p.id === s.ball.holderId) ?? null : null;
  let iconCounter = 1;
  for (const p of s.players) {
    p.isUserControlled = p.id === s.controlledPlayerId; p.isPassTarget = false;
    p.iconSlot = holder && holder.id === s.controlledPlayerId && p.team === holder.team && p.id !== holder.id ? iconCounter++ : undefined;
  }
  if (holder && holder.id === s.controlledPlayerId) {
    const aim = projectFcMove(localInp?.moveX ?? 0, localInp?.moveZ ?? 0, s.camView);
    const pt = findFcPassTarget(s.players, holder, aim.cx, aim.cz);
    if (pt) pt.isPassTarget = true;
    if (localInp?.callScreenPressed && s.screenTimer <= 0) {
      const big = [...s.players].reverse().find((a) => a.team === holder.team && a.id !== holder.id);
      if (big) { s.screenerId = big.id; s.screenTimer = 2.65; emitCallout(s, `PICK & ROLL · ${big.name.toUpperCase()}`, "gold"); }
    }
  }

  let bSlot = 0; let rSlot = 0;
  for (const p of s.players) {
    const slotIdx = p.team === "blue" ? bSlot++ : rSlot++;
    p.stealCd = Math.max(0, p.stealCd - dt); p.blockCd = Math.max(0, p.blockCd - dt);
    p.crossCd = Math.max(0, p.crossCd - dt); p.fakeCd = Math.max(0, p.fakeCd - dt);
    p.fakeBiteTimer = Math.max(0, p.fakeBiteTimer - dt); p.aiThinkTimer = Math.max(0, p.aiThinkTimer - dt);
    if (p.actionDur > 0) {
      p.actionTimer += dt; p.actionProgress = clamp(p.actionTimer / p.actionDur, 0, 1);
      if (p.actionTimer >= p.actionDur) {
        p.action = "idle"; p.actionDur = 0; p.actionProgress = 0; p.jumpY = 0; p.burstVx = 0; p.burstVz = 0;
      }
    }
    if (p.action === "stunned") { p.vx *= 0.85; p.vz *= 0.85; continue; }

    const hInp = inputsByPlayerId[p.id];
    const isHumanCtrl = Boolean(hInp && (!p.isBot || (s.mode === "solo" && p.id === s.controlledPlayerId)));
    const inp = isHumanCtrl ? hInp! : computeFullCourtBotInput(s, p, slotIdx, () => nextRng(s));
    const hasBall = s.ball.kind === "held" && s.ball.holderId === p.id;
    const onDef = !hasBall && s.possessionTeam !== null && s.possessionTeam !== p.team;
    const { cx, cz } = projectFcMove(inp.moveX, inp.moveZ, isHumanCtrl ? (inp.camView ?? s.camView) : "broadcast");

    if (hasBall && inp.pumpFakePressed && p.fakeCd <= 0 && !p.charging && p.actionDur === 0) {
      sfx = executeFullCourtPumpFake(s.players, p, s.controlledPlayerId, () => nextRng(s), (t, tone) => emitCallout(s, t, tone));
    } else if (hasBall && inp.skillPressed && p.crossCd <= 0 && !p.isFatigued && p.stamina >= 14 && !p.charging) {
      sfx = executeFullCourtSkillMove(s.players, p, cx, cz, s.controlledPlayerId, (t, tone) => emitCallout(s, t, tone));
    }

    if (hasBall) {
      const zone = classifyFullCourtShot(p.dx, p.dz, p.team);
      const rim = getRimPos(getAttackHoop(p.team));
      const toRimX = rim.dx - p.dx; const toRimZ = rim.dz - p.dz;
      const pullAway = (cx * toRimX + cz * toRimZ) / (Math.hypot(toRimX, toRimZ) || 1) < -0.35;
      if (inp.iconPassSlot) {
        const iconTarget = s.players.find((a) => a.team === p.team && a.iconSlot === inp.iconPassSlot);
        if (iconTarget) sfx = launchPass(s, p, iconTarget);
      } else if (inp.passPressed) {
        const target = findFcPassTarget(s.players, p, cx, cz);
        if (target) sfx = launchPass(s, p, target);
      } else if (inp.shootHeld && !p.charging) {
        const contestNow = computeFullCourtContest(s.players, p, s.practiceMode, s.localTeam);
        const w = rollDynamicShotWindow({
          rng: () => nextRng(s), category: zone.inPaint ? "layup" : zone.isThree ? "three" : "jumper",
          contest: contestNow, stamina: p.stamina, isFatigued: p.isFatigued, isHotOrZone: p.streak >= 2,
          practiceMode: Boolean(s.practiceMode && p.team === s.localTeam),
        });
        p.greenCenter = w.greenCenter; p.greenMin = w.greenMin; p.greenMax = w.greenMax; p.goodMin = w.goodMin; p.goodMax = w.goodMax;
        if (zone.inPaint) sfx = launchShot(s, p, w.greenCenter, false);
        else { p.charging = true; p.meter = 0; setAction(p, "shoot", 1.15); sfx = "charge"; }
      } else if (p.charging) {
        p.meter = clamp(p.meter + dt * (s.practiceMode ? 0.68 : 0.92), 0, 1);
        if (!inp.shootHeld || p.meter >= 1) sfx = launchShot(s, p, p.meter, pullAway);
      }
    } else {
      p.charging = false; p.meter = 0;
      if (onDef && inp.blockPressed && p.blockCd <= 0 && p.action !== "block") {
        const bReach = 2.05 * getRoleSpec(p.pos).blockReach;
        p.blockCd = FC_BLOCK_CD; p.stamina = Math.max(0, p.stamina - 10); setAction(p, "block", 0.5);
        const b = s.ball;
        if (b.kind === "shot" && !b.shotBlocked && b.flightT < 0.44 && Math.hypot(b.x - p.dx, b.z - p.dz) < bReach) {
          Object.assign(b, { shotBlocked: true, kind: "loose", vx: Math.sin(p.yaw) * 4.2 + (nextRng(s) - 0.5) * 2.2, vy: 2.9, vz: Math.cos(p.yaw) * 4.2 });
          p.blocks += 1; s.lastGrade = "BLOCKED"; s.gradeTimer = 1.1; s.cameraShakeSeq += 1; s.cameraShakePower = 0.36;
          emitCallout(s, "BLOCKED!", p.team); sfx = "block";
        }
      } else if (onDef && inp.stealPressed && p.stealCd <= 0 && holder && holder.team !== p.team) {
        p.stealCd = FC_STEAL_CD; p.stamina = Math.max(0, p.stamina - 11); setAction(p, "steal", 0.38);
        if (Math.hypot(holder.dx - p.dx, holder.dz - p.dz) < 1.65 && holder.action !== "spin" && holder.action !== "eurostep" && nextRng(s) < 0.42) {
          p.steals += 1; s.ball.kind = "held"; s.ball.holderId = p.id; s.possessionTeam = p.team; s.shotClockSec = FC_SHOT_CLOCK_SEC; s.lastPasserId = null;
          if (s.mode === "solo" && p.team === s.localTeam) s.controlledPlayerId = p.id;
          emitCallout(s, "STEAL!", p.team); sfx = "steal";
        }
      }
    }
    p.prevDrive = inp.drive;

    const sprinting = inp.drive && !p.isFatigued && p.stamina > 4 && !p.charging;
    const isBurstMove = p.action === "crossover" || p.action === "eurostep" || p.action === "spin" || p.action === "stepback" || p.action === "fadeaway";
    const fatigueMult = p.isFatigued ? 0.8 : 1;
    const stealRecoveryMult = p.action === "steal" ? 0.45 : 1;
    let contactMult = 1;
    if (hasBall && !isBurstMove) {
      for (const opp of s.players) {
        if (opp.team !== p.team && opp.action === "defend" && Math.hypot(opp.dx - p.dx, opp.dz - p.dz) < 1.32) {
          contactMult = 0.68; p.stamina = Math.max(0, p.stamina - 6 * dt); break;
        }
      }
    }
    const role = getRoleSpec(p.pos);
    const takeoverBoost = p.team === s.localTeam && s.takeoverSec > 0 ? 1.12 : 1;
    const rawSpd = (sprinting ? (onDef ? 5.65 : 6.75) : onDef ? 4.85 : 5.1) * role.speedMult * fatigueMult * stealRecoveryMult * contactMult * takeoverBoost;
    const baseSpd = s.practiceMode && p.team !== s.localTeam ? rawSpd * 0.4 : rawSpd;

    if (p.action === "dunk" || p.action === "layup") {
      const rim = getRimPos(getAttackHoop(p.team)); const l = Math.min(1, dt * 6.8);
      p.dx += (rim.dx - p.dx) * l; p.dz += (rim.dz + (p.team === "blue" ? 0.48 : -0.48) - p.dz) * l;
      if (p.action === "dunk") {
        const ap = p.actionProgress;
        p.jumpY = ap < 0.56 ? Math.sin((ap / 0.56) * Math.PI * 0.5) * 1.72 : ap < 0.74 ? 1.72 - (ap - 0.56) * 0.35 : Math.max(0, 1.66 * (1 - (ap - 0.74) / 0.26));
      } else p.jumpY = Math.sin(p.actionProgress * Math.PI) * 1.05;
    } else if (isBurstMove) {
      const decay = Math.max(0.15, 1 - p.actionProgress);
      p.dx = clamp(p.dx + p.burstVx * decay * dt, FC_MIN_DX, FC_MAX_DX); p.dz = clamp(p.dz + p.burstVz * decay * dt, FC_MIN_DZ, FC_MAX_DZ);
      p.jumpY = p.action === "fadeaway" ? Math.sin(p.actionProgress * Math.PI) * 0.88 : p.action === "stepback" ? Math.sin(p.actionProgress * Math.PI) * 0.32 : 0;
    } else {
      const targetVx = p.charging ? 0 : cx * baseSpd; const targetVz = p.charging ? 0 : cz * baseSpd;
      const acc = Math.min(1, dt * (p.vx * targetVx + p.vz * targetVz < -1.5 ? 6.8 : 9.6) * role.accelMult);
      p.vx += (targetVx - p.vx) * acc; p.vz += (targetVz - p.vz) * acc;
      p.dx = clamp(p.dx + p.vx * dt, FC_MIN_DX, FC_MAX_DX); p.dz = clamp(p.dz + p.vz * dt, FC_MIN_DZ, FC_MAX_DZ);
      p.jumpY = p.action === "block" ? Math.sin(p.actionProgress * Math.PI) * 1.15 : p.action === "shoot" && !p.charging ? Math.sin(p.actionProgress * Math.PI) * 0.72 : 0;
    }

    p.stamina = clamp(p.stamina + (sprinting ? -22 : 17) * dt, 0, 100);
    if (p.stamina <= 10) p.isFatigued = true;
    else if (p.stamina >= 28) p.isFatigued = false;
    const spd = Math.hypot(p.vx, p.vz);
    if (p.actionDur === 0) p.action = hasBall ? (sprinting && spd > 2.2 ? "drive" : "dribble") : onDef ? "defend" : "idle";
    if (spd > 0.35 && !p.charging && !onDef && p.action !== "stepback" && p.action !== "fadeaway") p.yaw = Math.atan2(p.vx, p.vz);
    else if (hasBall) { const rim = getRimPos(getAttackHoop(p.team)); p.yaw = Math.atan2(rim.dx - p.dx, rim.dz - p.dz); }
    else p.yaw = Math.atan2(s.ball.x - p.dx, s.ball.z - p.dz);
  }

  for (let i = 0; i < s.players.length; i += 1) {
    for (let j = i + 1; j < s.players.length; j += 1) {
      const a = s.players[i]!; const b = s.players[j]!;
      const dx = b.dx - a.dx; const dz = b.dz - a.dz; const dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < 0.88) {
        const push = (0.88 - dist) * 0.5;
        a.dx = clamp(a.dx - (dx / dist) * push, FC_MIN_DX, FC_MAX_DX); a.dz = clamp(a.dz - (dz / dist) * push, FC_MIN_DZ, FC_MAX_DZ);
        b.dx = clamp(b.dx + (dx / dist) * push, FC_MIN_DX, FC_MAX_DX); b.dz = clamp(b.dz + (dz / dist) * push, FC_MIN_DZ, FC_MAX_DZ);
        if (s.screenTimer > 1.35 && a.team !== b.team) {
          if (a.id === s.screenerId && b.action !== "stunned") setAction(b, "stunned", 0.55 * getRoleSpec(a.pos).screenPower);
          else if (b.id === s.screenerId && a.action !== "stunned") setAction(a, "stunned", 0.55 * getRoleSpec(b.pos).screenPower);
        }
      }
    }
  }

  const b = s.ball;
  if (b.kind === "held") {
    const h = s.players.find((p) => p.id === b.holderId);
    if (h) {
      b.x = h.dx + Math.cos(h.yaw) * 0.34 * h.dribbleHand + Math.sin(h.yaw) * 0.3;
      b.z = h.dz - Math.sin(h.yaw) * 0.34 * h.dribbleHand + Math.cos(h.yaw) * 0.3;
      b.y = h.charging || h.action === "pump-fake" ? 1.18 + h.meter * 0.48 : 0.16 + Math.abs(Math.sin(s.seq * 0.16)) * 0.66;
      if (h.id === s.controlledPlayerId && !h.charging && Math.hypot(h.vx, h.vz) > 0.5) {
        s.dribbleSfxAcc += dt; if (s.dribbleSfxAcc >= 0.44) { s.dribbleSfxAcc = 0; if (!sfx) sfx = "dribble"; }
      }
    }
  } else if (b.kind === "pass") {
    const target = s.players.find((p) => p.id === b.passTargetId); if (target) { b.endX = target.dx; b.endZ = target.dz; }
    b.flightT = Math.min(1, b.flightT + dt / b.flightDur);
    b.x = b.startX + (b.endX - b.startX) * b.flightT; b.z = b.startZ + (b.endZ - b.startZ) * b.flightT;
    b.y = b.startY + (b.endY - b.startY) * b.flightT + Math.sin(b.flightT * Math.PI) * 0.68;
    if (b.flightT >= 1 && target) {
      b.kind = "held"; b.holderId = target.id; b.passTargetId = null; s.possessionTeam = target.team;
      if (s.mode === "solo" && target.team === s.localTeam) s.controlledPlayerId = target.id;
      sfx = "rebound";
    }
  } else if (b.kind === "shot") {
    b.flightT = Math.min(1, b.flightT + dt / b.flightDur);
    const dist = Math.hypot(b.endX - b.startX, b.endZ - b.startZ);
    const arcH = b.shotKind === "three" ? 2.85 + Math.min(0.8, dist * 0.08) : b.shotKind === "fadeaway" ? 2.45 : b.shotKind === "jumper" ? 2.0 + dist * 0.09 : b.shotKind === "dunk" ? 0.92 : 1.15;
    b.x = b.startX + (b.endX - b.startX) * b.flightT; b.z = b.startZ + (b.endZ - b.startZ) * b.flightT;
    b.y = b.startY + (b.endY - b.startY) * b.flightT + Math.sin(b.flightT * Math.PI) * arcH;
    if (b.bankShot && b.flightT > 0.65 && b.flightT < 0.94) {
      const bt = Math.sin(((b.flightT - 0.65) / 0.29) * Math.PI);
      b.z += (b.targetHoop === "north" ? -0.34 : 0.34) * bt; b.y += 0.32 * bt;
    } else if (b.rimRattle && b.flightT > 0.84) {
      const rt = (b.flightT - 0.84) / 0.16;
      b.y += Math.abs(Math.sin(rt * Math.PI * 2)) * 0.28; b.x += Math.sin(rt * Math.PI * 2) * 0.14;
    }
    if (b.flightT >= 1) {
      const shooter = s.players.find((p) => p.id === b.shooterId);
      const isNorth = b.targetHoop === "north"; const rimPow = b.shotKind === "dunk" ? 1 : b.shotMade ? 0.35 : 0.65;
      if (isNorth) { s.northRimSeq += 1; s.northRimPower = rimPow; } else { s.southRimSeq += 1; s.southRimPower = rimPow; }
      if (b.shotMade && shooter) {
        if (shooter.team === "blue") s.blueScore += b.shotPoints; else s.redScore += b.shotPoints;
        shooter.points += b.shotPoints;
        shooter.streak += 1;
        if (s.lastPasserId && s.lastPasserId !== shooter.id) {
          const passer = s.players.find((p) => p.id === s.lastPasserId);
          if (passer && passer.team === shooter.team) passer.assists += 1;
        }
        if (shooter.team === s.localTeam && s.takeoverSec <= 0) {
          s.takeover = Math.min(100, s.takeover + (b.shotPerfect ? 26 : 18));
          if (s.takeover >= 100) { s.takeoverSec = 12; emitCallout(s, "TAKEOVER ACTIVE!", "gold"); }
        }
        setAction(shooter, "celebrate", 0.72);
        if (b.shotKind === "dunk") { s.cameraShakeSeq += 1; s.cameraShakePower = 0.46; const dl = b.dunkStyle === "windmill" ? "WINDMILL SLAM!" : b.dunkStyle === "tomahawk" ? "TOMAHAWK DUNK!" : "POWER SLAM!"; emitCallout(s, shooter.streak >= 3 ? `ON FIRE · ${dl}` : dl, "gold"); sfx = "dunk"; }
        else if (b.bankShot) { emitCallout(s, `BANK SHOT +${b.shotPoints}!`, "gold"); sfx = "swish"; }
        else if (shooter.streak >= 3) { emitCallout(s, `${shooter.name.toUpperCase()} ON FIRE!`, "gold"); sfx = "swish"; }
        else if (b.shotKind === "fadeaway") { emitCallout(s, `FADEAWAY +${b.shotPoints}!`, "gold"); sfx = "swish"; }
        else if (b.shotKind === "three" && b.shotPerfect) { emitCallout(s, "GREEN +3!", "green"); sfx = "swish"; }
        else { emitCallout(s, `+${b.shotPoints} ${shooter.name.toUpperCase()}`, shooter.team); sfx = "swish"; }
        if (s.blueScore >= s.targetScore || s.redScore >= s.targetScore) {
          s.finished = true; emitCallout(s, s.blueScore >= s.targetScore ? "BLUE WINS!" : "RED WINS!", s.blueScore >= s.targetScore ? "blue" : "red");
          return { sfx: "buzzer", finished: buildFullCourtResult(s) };
        }
        Object.assign(b, { kind: "loose", vx: 0, vy: -1.8, vz: 0 });
        s.inboundTimer = 0.78; s.inboundTeam = shooter.team === "blue" ? "red" : "blue";
      } else {
        if (shooter) shooter.streak = 0;
        Object.assign(b, { kind: "loose", vx: (nextRng(s) - 0.5) * 4.2, vy: 2.3 + nextRng(s) * 1.3, vz: (isNorth ? 1 : -1) * (2.6 + nextRng(s) * 1.8) });
        s.possessionTeam = null; sfx = "clank";
      }
    }
  } else {
    b.vy -= 11.2 * dt; b.x = clamp(b.x + b.vx * dt, FC_MIN_DX, FC_MAX_DX); b.z = clamp(b.z + b.vz * dt, FC_MIN_DZ, FC_MAX_DZ); b.y += b.vy * dt;
    if (b.y <= 0.16) { b.y = 0.16; b.vy = Math.abs(b.vy) * 0.68; b.vx *= 0.86; b.vz *= 0.86; }
    if (b.y < 1.95 && s.inboundTimer <= 0) {
      for (const p of s.players) {
        const rs = getRoleSpec(p.pos);
        if (p.action !== "stunned" && b.y <= 1.55 * rs.heightScale && Math.hypot(p.dx - b.x, p.dz - b.z) < 0.98 * rs.reboundReach) {
          b.kind = "held"; b.holderId = p.id; s.possessionTeam = p.team; s.shotClockSec = FC_SHOT_CLOCK_SEC; s.lastPasserId = null; p.rebounds += 1;
          if (s.mode === "solo" && p.team === s.localTeam) s.controlledPlayerId = p.id; sfx = "rebound"; break;
        }
      }
    }
  }
  return { sfx, finished: null };
}

export function snapshotFullCourtFrame(s: FullCourtSimState): FullCourtLiveFrame {
  const c = s.players.find((p) => p.id === s.controlledPlayerId) ?? s.players[0]!;
  const z = classifyFullCourtShot(c.dx, c.dz, c.team);
  const contestLevel = computeFullCourtContest(s.players, c, s.practiceMode, s.localTeam);
  return {
    active: true, format: s.format, mode: s.mode, camView: s.camView, paused: s.paused, finished: s.finished,
    blueScore: s.blueScore, redScore: s.redScore, targetScore: s.targetScore, quarter: s.quarter,
    clockSec: s.clockSec, shotClockSec: s.shotClockSec, possessionTeam: s.possessionTeam,
    controlledPlayerId: s.controlledPlayerId, localTeam: s.localTeam, charging: c.charging,
    shotMeter: c.meter, sweetMin: c.goodMin, sweetMax: c.goodMax, greenMin: c.greenMin, greenMax: c.greenMax, meterOff: s.meterOff,
    canDunk: z.inPaint, shotPoints: z.points, contestLevel, shotQuality: classifyShotQuality(contestLevel), lastShotQuality: s.lastShotQuality,
    skillCd: c.crossCd, fakeCd: c.fakeCd, stealCd: c.stealCd, blockCd: c.blockCd,
    isFatigued: c.isFatigued, streak: c.streak, takeover: s.takeover, inTakeover: s.takeoverSec > 0, screenActive: s.screenTimer > 0,
    lastGrade: s.lastGrade, gradeTimer: s.gradeTimer, ball: { ...s.ball }, callout: s.callout,
    northRimSeq: s.northRimSeq, northRimPower: s.northRimPower, southRimSeq: s.southRimSeq, southRimPower: s.southRimPower,
    cameraShakeSeq: s.cameraShakeSeq, cameraShakePower: s.cameraShakePower,
    cameraFocusDx: s.ball.x * 0.65 + c.dx * 0.35, cameraFocusDz: s.ball.z * 0.65 + c.dz * 0.35, seq: s.seq,
    players: s.players.map((p): FullCourtPlayerState => ({
      id: p.id, name: p.name, jersey: p.jersey, pos: p.pos, iconSlot: p.iconSlot, team: p.team, isBot: p.isBot, isUserControlled: p.isUserControlled, isPassTarget: p.isPassTarget,
      dx: p.dx, dz: p.dz, vx: p.vx, vz: p.vz, yaw: p.yaw, jumpY: p.jumpY, action: p.action, actionProgress: p.actionProgress, dunkStyle: p.dunkStyle,
      dribbleHand: p.dribbleHand, stamina: p.stamina, isFatigued: p.isFatigued, streak: p.streak, skinHex: p.skinHex, hairHex: p.hairHex,
      points: p.points, assists: p.assists, steals: p.steals, blocks: p.blocks, rebounds: p.rebounds,
    })),
  };
}
