export type BoxingMoveKind = "jab" | "cross" | "hook" | "block" | "dodge";
export type BoxingCorner = "red" | "blue";

export interface BoxingFighterState {
  id: string;
  name: string;
  isBot: boolean;
  hp: number;
  stamina: number;
  guarding: boolean;
  dodgeUntilMs: number;
  attackCooldownUntilMs: number;
  stunUntilMs: number;
  lastMove: BoxingMoveKind | null;
  lastMoveSeq: number;
  roundsWon: number;
  combo: number;
}

export interface BoxingMatchState {
  matchId: string;
  hostId: string;
  mode: "bot" | "pvp";
  status: "lobby" | "fighting" | "round_over" | "match_over";
  round: number;
  roundTimeLeftSec: number;
  red: BoxingFighterState;
  blue: BoxingFighterState;
  callout: string;
  winnerCorner: BoxingCorner | null;
  seq: number;
}

const MOVE_SPECS: Record<
  Exclude<BoxingMoveKind, "block" | "dodge">,
  { dmg: number; staminaCost: number; cooldownMs: number; label: string }
> = {
  jab: { dmg: 8, staminaCost: 10, cooldownMs: 320, label: "Snappy Jab!" },
  cross: { dmg: 14, staminaCost: 18, cooldownMs: 520, label: "Heavy Cross!" },
  hook: { dmg: 23, staminaCost: 28, cooldownMs: 780, label: "POWER HOOK!" },
};

function makeFighter(
  id: string,
  name: string,
  isBot: boolean,
  roundsWon = 0,
): BoxingFighterState {
  return {
    id,
    name,
    isBot,
    hp: 100,
    stamina: 100,
    guarding: false,
    dodgeUntilMs: 0,
    attackCooldownUntilMs: 0,
    stunUntilMs: 0,
    lastMove: null,
    lastMoveSeq: 0,
    roundsWon,
    combo: 0,
  };
}

export function createBoxingMatch(options: {
  hostId: string;
  hostName: string;
  mode: "bot" | "pvp";
}): BoxingMatchState {
  const isBot = options.mode === "bot";
  return {
    matchId: `box-${Date.now().toString(36)}`,
    hostId: options.hostId,
    mode: options.mode,
    status: isBot ? "fighting" : "lobby",
    round: 1,
    roundTimeLeftSec: 60,
    red: makeFighter(options.hostId, options.hostName, false),
    blue: makeFighter(
      isBot ? "bot-tyson" : "",
      isBot ? "Coach Tyson Bot" : "Waiting for challenger...",
      isBot,
    ),
    callout: isBot ? "DING DING! Round 1 — Touch Gloves!" : "Open Ring Challenge · Waiting for Blue Corner",
    winnerCorner: null,
    seq: 0,
  };
}

export function joinBoxingBlueCorner(
  state: BoxingMatchState,
  userId: string,
  name: string,
): BoxingMatchState {
  if (state.mode !== "pvp" || state.status !== "lobby" || userId === state.red.id) {
    return state;
  }
  return {
    ...state,
    status: "fighting",
    blue: makeFighter(userId, name, false),
    callout: `DING DING! ${state.red.name} vs ${name} — Round 1!`,
    seq: state.seq + 1,
  };
}

export function startNextBoxingRound(state: BoxingMatchState): BoxingMatchState {
  const freshMatch = state.status === "match_over";
  return {
    ...state,
    status: "fighting",
    round: freshMatch ? 1 : state.round + 1,
    roundTimeLeftSec: 60,
    red: makeFighter(state.red.id, state.red.name, state.red.isBot, freshMatch ? 0 : state.red.roundsWon),
    blue: makeFighter(state.blue.id, state.blue.name, state.blue.isBot, freshMatch ? 0 : state.blue.roundsWon),
    callout: `DING DING! Round ${freshMatch ? 1 : state.round + 1} — FIGHT!`,
    winnerCorner: null,
    seq: state.seq + 1,
  };
}

function finishRound(
  state: BoxingMatchState,
  winner: BoxingCorner,
  reason: string,
): BoxingMatchState {
  const red = { ...state.red };
  const blue = { ...state.blue };
  if (winner === "red") red.roundsWon += 1;
  else blue.roundsWon += 1;
  const matchOver = red.roundsWon >= 2 || blue.roundsWon >= 2;
  const winName = winner === "red" ? red.name : blue.name;
  return {
    ...state,
    red,
    blue,
    status: matchOver ? "match_over" : "round_over",
    winnerCorner: winner,
    callout: matchOver ? `CHAMPION! ${winName} wins (${reason})!` : `Round ${state.round} to ${winName} (${reason})!`,
    seq: state.seq + 1,
  };
}

export function applyBoxingAction(
  state: BoxingMatchState,
  corner: BoxingCorner,
  move: BoxingMoveKind,
  nowMs: number,
  guardActive = true,
): BoxingMatchState {
  if (state.status !== "fighting") return state;
  const attacker = { ...(corner === "red" ? state.red : state.blue) };
  const defender = { ...(corner === "red" ? state.blue : state.red) };

  if (move === "block") {
    attacker.guarding = guardActive && attacker.stamina > 5;
    attacker.lastMove = guardActive ? "block" : null;
    return {
      ...state,
      red: corner === "red" ? attacker : defender,
      blue: corner === "blue" ? attacker : defender,
      seq: state.seq + 1,
    };
  }

  if (nowMs < attacker.stunUntilMs || nowMs < attacker.attackCooldownUntilMs) {
    return state;
  }

  if (move === "dodge") {
    if (attacker.stamina < 12) return state;
    attacker.guarding = false;
    attacker.stamina = Math.max(0, attacker.stamina - 12);
    attacker.dodgeUntilMs = nowMs + 380;
    attacker.attackCooldownUntilMs = nowMs + 420;
    attacker.lastMove = "dodge";
    attacker.lastMoveSeq += 1;
    return {
      ...state,
      red: corner === "red" ? attacker : defender,
      blue: corner === "blue" ? attacker : defender,
      callout: `${attacker.name} slips cleanly!`,
      seq: state.seq + 1,
    };
  }

  const spec = MOVE_SPECS[move];
  if (attacker.stamina < spec.staminaCost) {
    return { ...state, callout: `${attacker.name} is gassed — recover stamina!` };
  }

  attacker.guarding = false;
  attacker.stamina = Math.max(0, attacker.stamina - spec.staminaCost);
  attacker.attackCooldownUntilMs = nowMs + spec.cooldownMs;
  attacker.lastMove = move;
  attacker.lastMoveSeq += 1;

  // Defender slipped the punch cleanly!
  if (nowMs <= defender.dodgeUntilMs) {
    attacker.combo = 0;
    attacker.stunUntilMs = nowMs + 420;
    return {
      ...state,
      red: corner === "red" ? attacker : defender,
      blue: corner === "blue" ? attacker : defender,
      callout: `WHOOSH! ${defender.name} slipped the ${move} — COUNTER WINDOW!`,
      seq: state.seq + 1,
    };
  }

  const isCounter = nowMs < defender.stunUntilMs;
  let dmg = isCounter ? Math.round(spec.dmg * 1.45) : spec.dmg;
  let callout = isCounter
    ? `COUNTER ${spec.label} (-${dmg} HP)`
    : `${attacker.name} lands ${spec.label}`;

  if (defender.guarding) {
    if (move === "hook" && defender.stamina < 30) {
      defender.guarding = false;
      defender.stunUntilMs = nowMs + 550;
      dmg = Math.round(spec.dmg * 0.85);
      callout = `GUARD CRUSH! ${attacker.name} breaks through!`;
    } else {
      dmg = Math.max(2, Math.round(dmg * 0.25));
      defender.stamina = Math.max(0, defender.stamina - 10);
      callout = `${defender.name} blocks the ${move} (-${dmg} chip)`;
    }
  } else {
    attacker.combo += 1;
    if (move === "hook") {
      defender.stunUntilMs = nowMs + 340;
    }
  }

  defender.hp = Math.max(0, defender.hp - dmg);
  const next: BoxingMatchState = {
    ...state,
    red: corner === "red" ? attacker : defender,
    blue: corner === "blue" ? attacker : defender,
    callout,
    seq: state.seq + 1,
  };

  if (defender.hp <= 0) {
    return finishRound(next, corner, "KO");
  }
  return next;
}

export function stepBoxingTick(
  state: BoxingMatchState,
  dt: number,
  nowMs: number,
): BoxingMatchState {
  if (state.status !== "fighting") return state;
  const red = { ...state.red };
  const blue = { ...state.blue };
  for (const f of [red, blue]) {
    const rate = f.guarding ? 6 : 22;
    f.stamina = Math.min(100, f.stamina + rate * dt);
    if (f.guarding && f.stamina < 4) f.guarding = false;
  }
  const timeLeft = Math.max(0, state.roundTimeLeftSec - dt);
  let next: BoxingMatchState = {
    ...state,
    red,
    blue,
    roundTimeLeftSec: timeLeft,
  };

  if (timeLeft <= 0) {
    const winner: BoxingCorner = red.hp >= blue.hp ? "red" : "blue";
    return finishRound(next, winner, "Decision");
  }

  // Smart Bot sparring cadence in Bot mode
  if (state.mode === "bot" && blue.isBot && nowMs >= blue.attackCooldownUntilMs && nowMs >= blue.stunUntilMs) {
    const roll = Math.random();
    if (red.lastMove === "hook" && nowMs < red.attackCooldownUntilMs && roll < 0.35) {
      next = applyBoxingAction(next, "blue", "dodge", nowMs);
    } else if (blue.stamina < 28) {
      next = applyBoxingAction(next, "blue", "block", nowMs, true);
    } else if (roll < 0.065) {
      const move: BoxingMoveKind =
        roll < 0.032 ? "jab" : roll < 0.052 ? "cross" : "hook";
      next = applyBoxingAction(next, "blue", move, nowMs);
    }
  }
  return next;
}
