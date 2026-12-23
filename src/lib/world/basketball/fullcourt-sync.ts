import {
  FC_MAX_DX, FC_MAX_DZ, FC_MIN_DX, FC_MIN_DZ,
  type FullCourtBallState, type FullCourtCallout, type FullCourtFormat, type FullCourtMatchResult, type FullCourtMode,
  type FullCourtPackedSync, type FullCourtPlayerState, type FullCourtTeam,
} from "@/lib/world/basketball/fullcourt-types";

export interface FullCourtSyncableState {
  format: FullCourtFormat;
  paused: boolean;
  finished: boolean;
  blueScore: number;
  redScore: number;
  quarter: number;
  clockSec: number;
  shotClockSec: number;
  possessionTeam: FullCourtTeam | null;
  controlledPlayerId: string;
  northRimSeq: number;
  northRimPower: number;
  southRimSeq: number;
  southRimPower: number;
  cameraShakeSeq: number;
  cameraShakePower: number;
  callout: FullCourtCallout | null;
  calloutTimer: number;
  seq: number;
  ball: FullCourtBallState;
  players: FullCourtPlayerState[];
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const round2 = (v: number) => Math.round(v * 100) / 100;

export function packFullCourtSync(s: FullCourtSyncableState): FullCourtPackedSync {
  const b = s.ball;
  return {
    seq: s.seq, fmt: s.format, bs: s.blueScore, rs: s.redScore, q: s.quarter, clk: round2(s.clockSec), sc: round2(s.shotClockSec), fin: s.finished, pt: s.possessionTeam,
    nSeq: s.northRimSeq, nPow: round2(s.northRimPower), sSeq: s.southRimSeq, sPow: round2(s.southRimPower), shSeq: s.cameraShakeSeq, shPow: round2(s.cameraShakePower),
    cSeq: s.callout?.seq ?? 0, cTxt: s.callout?.text ?? null, cTone: s.callout?.tone ?? "gold",
    b: [b.kind, round2(b.x), round2(b.y), round2(b.z), b.holderId, b.targetHoop, round2(b.flightT), b.shotPoints, b.shotKind, b.shotMade, b.shotPerfect],
    p: s.players.map((p) => [p.id, round2(p.dx), round2(p.dz), round2(p.yaw), round2(p.jumpY), p.action, round2(p.actionProgress), p.dribbleHand, Math.round(p.stamina), p.points]),
  };
}

export function applyFullCourtSync(s: FullCourtSyncableState, pk: FullCourtPackedSync, localUserId: string): void {
  if (pk.seq < s.seq) return;
  Object.assign(s, {
    seq: pk.seq, blueScore: pk.bs, redScore: pk.rs, quarter: pk.q, clockSec: pk.clk, shotClockSec: pk.sc,
    finished: pk.fin, possessionTeam: pk.pt, northRimSeq: pk.nSeq, northRimPower: pk.nPow,
    southRimSeq: pk.sSeq, southRimPower: pk.sPow, cameraShakeSeq: pk.shSeq, cameraShakePower: pk.shPow,
    callout: pk.cTxt ? { text: pk.cTxt, tone: pk.cTone, seq: pk.cSeq } : null,
    controlledPlayerId: localUserId,
  });
  const [kind, bx, by, bz, holderId, hoop, ft, pts, sk, made, perf] = pk.b;
  Object.assign(s.ball, { kind, x: bx, y: by, z: bz, holderId, targetHoop: hoop, flightT: ft, shotPoints: pts, shotKind: sk, shotMade: made, shotPerfect: perf });
  for (const [id, dx, dz, yaw, jumpY, action, ap, hand, stam, points] of pk.p) {
    const pl = s.players.find((x) => x.id === id);
    if (pl) {
      Object.assign(pl, {
        vx: (dx - pl.dx) * 14, vz: (dz - pl.dz) * 14, dx, dz, yaw, jumpY, action, actionProgress: ap,
        dribbleHand: hand, stamina: stam, points, isUserControlled: pl.id === localUserId,
      });
    }
  }
}

/** Smoothly advances client-side basketball visuals between 15Hz host snapshots. */
export function stepFullCourtClientVisuals(s: FullCourtSyncableState, rawDt: number): void {
  if (s.paused || s.finished) return;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  for (const p of s.players) {
    p.dx = clamp(p.dx + p.vx * dt * 0.42, FC_MIN_DX, FC_MAX_DX);
    p.dz = clamp(p.dz + p.vz * dt * 0.42, FC_MIN_DZ, FC_MAX_DZ);
    p.vx *= 0.88;
    p.vz *= 0.88;
    if (p.action !== "idle" && p.action !== "dribble" && p.action !== "drive" && p.action !== "defend" && p.action !== "stunned" && p.action !== "celebrate") {
      p.actionProgress = clamp(p.actionProgress + dt * 1.9, 0, 1);
    }
  }
  if (s.ball.kind === "loose") s.ball.y = Math.max(0.16, s.ball.y - 3.2 * dt);
}

/** Hands a disconnected human slot seamlessly over to an AI hooper mid-match. */
export function handoffFullCourtPlayerToBot(
  s: FullCourtSyncableState,
  userId: string,
  resetInFlightBall = false,
): boolean {
  const pl = s.players.find((x) => x.id === userId && !x.isBot);
  if (!pl) return false;
  pl.isBot = true;
  pl.isUserControlled = false;
  if (resetInFlightBall && (s.ball.kind === "pass" || s.ball.kind === "shot")) {
    Object.assign(s.ball, { kind: "loose", holderId: null, passTargetId: null, vx: 0, vy: 1.6, vz: 0 });
  }
  s.callout = { text: `${pl.name} -> BOT SUB`, tone: pl.team, seq: (s.callout?.seq ?? 0) + 1 };
  s.calloutTimer = 1.65;
  return true;
}

export function buildFullCourtResult(s: {
  format: FullCourtFormat; mode: FullCourtMode; blueScore: number; redScore: number;
  localUserId: string; players: readonly FullCourtPlayerState[];
}): FullCourtMatchResult {
  let mvp = s.players[0]!;
  for (const p of s.players) if (p.points > mvp.points) mvp = p;
  const u = s.players.find((p) => p.id === s.localUserId) ?? s.players[0]!;
  return {
    winner: s.blueScore >= s.redScore ? "blue" : "red",
    blueScore: s.blueScore, redScore: s.redScore, format: s.format, mode: s.mode,
    mvpName: mvp.name, mvpPoints: mvp.points,
    userPoints: u.points, userAssists: u.assists, userSteals: u.steals, userBlocks: u.blocks, userRebounds: u.rebounds,
  };
}
