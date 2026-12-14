import type { BasketballShotLaunch, KurokoStyleId } from "@/lib/world/basketball/kuroko-types";

export type HoopsTeam = "blue" | "red";
export type HoopsFormat = "1v1" | "2v2" | "3v3";

export interface HoopsRosterMember {
  id: string;
  name: string;
  team: HoopsTeam;
  styleId: KurokoStyleId;
  points: number;
  assists: number;
  steals: number;
  isBot: boolean;
}

export interface HoopsMultiplayerState {
  matchId: string;
  hostId: string;
  format: HoopsFormat;
  targetScore: number;
  status: "lobby" | "playing" | "finished";
  roster: HoopsRosterMember[];
  blueScore: number;
  redScore: number;
  possessionUserId: string;
  lastPasserId: string | null;
  shotClockSec: number;
  callout: string;
  winnerTeam: HoopsTeam | null;
  lastShot?: BasketballShotLaunch & { seq: number; shooterId: string };
  seq: number;
}

export function maxPlayersPerTeam(format: HoopsFormat): number {
  return format === "3v3" ? 3 : format === "2v2" ? 2 : 1;
}

export function createHoopsLobby(
  hostId: string,
  hostName: string,
  format: HoopsFormat = "2v2",
): HoopsMultiplayerState {
  return {
    matchId: `hoops-${Date.now().toString(36)}`,
    hostId,
    format,
    targetScore: format === "3v3" ? 15 : 11,
    status: "lobby",
    roster: [
      {
        id: hostId,
        name: hostName,
        team: "blue",
        styleId: "kuroko",
        points: 0,
        assists: 0,
        steals: 0,
        isBot: false,
      },
    ],
    blueScore: 0,
    redScore: 0,
    possessionUserId: hostId,
    lastPasserId: null,
    shotClockSec: 18,
    callout: `${hostName} opened a Full-Court ${format.toUpperCase()} Run!`,
    winnerTeam: null,
    seq: 0,
  };
}

export function joinHoopsTeam(
  state: HoopsMultiplayerState,
  userId: string,
  name: string,
  team: HoopsTeam,
): HoopsMultiplayerState {
  if (state.status !== "lobby") return state;
  const cap = maxPlayersPerTeam(state.format);
  const existing = state.roster.find((p) => p.id === userId);
  const teamCount = state.roster.filter((p) => p.team === team && p.id !== userId).length;
  if (teamCount >= cap) return state;

  const nextRoster = existing
    ? state.roster.map((p) => (p.id === userId ? { ...p, team } : p))
    : [
        ...state.roster,
        {
          id: userId,
          name,
          team,
          styleId: "aomine" as KurokoStyleId,
          points: 0,
          assists: 0,
          steals: 0,
          isBot: false,
        },
      ];
  return {
    ...state,
    roster: nextRoster,
    callout: `${name} joined Team ${team === "blue" ? "Blue" : "Red"}!`,
    seq: state.seq + 1,
  };
}

export function startHoopsMultiplayerMatch(
  lobby: HoopsMultiplayerState,
): HoopsMultiplayerState {
  const cap = maxPlayersPerTeam(lobby.format);
  const roster = lobby.roster.map((p) => ({ ...p, points: 0, assists: 0, steals: 0 }));
  const botStyles: KurokoStyleId[] = ["kagami", "aomine", "midorima", "akashi", "kuroko"];
  let botCounter = 1;
  for (const team of ["blue", "red"] as const) {
    while (roster.filter((p) => p.team === team).length < cap) {
      const idx = botCounter++;
      roster.push({
        id: `hoops-bot-${team}-${idx}`,
        name: `${team === "blue" ? "Blue" : "Red"} Bot #${idx}`,
        team,
        styleId: botStyles[idx % botStyles.length]!,
        points: 0,
        assists: 0,
        steals: 0,
        isBot: true,
      });
    }
  }
  const starter = roster.find((p) => p.team === "blue") ?? roster[0]!;
  return {
    ...lobby,
    status: "playing",
    roster,
    blueScore: 0,
    redScore: 0,
    possessionUserId: starter.id,
    lastPasserId: null,
    shotClockSec: 18,
    callout: `TIP-OFF! ${lobby.format.toUpperCase()} Full-Court · First to ${lobby.targetScore}!`,
    winnerTeam: null,
    seq: lobby.seq + 1,
  };
}

export function passHoopsBall(
  state: HoopsMultiplayerState,
  fromUserId: string,
  toUserId?: string,
): HoopsMultiplayerState {
  if (state.status !== "playing" || state.possessionUserId !== fromUserId) return state;
  const sender = state.roster.find((p) => p.id === fromUserId);
  if (!sender) return state;
  const teammates = state.roster.filter((p) => p.team === sender.team && p.id !== fromUserId);
  if (teammates.length === 0) return state;
  const receiver =
    (toUserId ? teammates.find((t) => t.id === toUserId) : null) ?? teammates[0]!;
  return {
    ...state,
    possessionUserId: receiver.id,
    lastPasserId: fromUserId,
    callout: `${sender.name} dishes a crisp pass to ${receiver.name}!`,
    seq: state.seq + 1,
  };
}

export function attemptHoopsSteal(
  state: HoopsMultiplayerState,
  defenderId: string,
  rng = Math.random,
): HoopsMultiplayerState {
  if (state.status !== "playing") return state;
  const def = state.roster.find((p) => p.id === defenderId);
  const holder = state.roster.find((p) => p.id === state.possessionUserId);
  if (!def || !holder || def.team === holder.team) return state;

  if (rng() < 0.34) {
    return {
      ...state,
      roster: state.roster.map((p) =>
        p.id === defenderId ? { ...p, steals: p.steals + 1 } : p,
      ),
      possessionUserId: defenderId,
      lastPasserId: null,
      shotClockSec: 18,
      callout: `PICKPOCKET! ${def.name} steals from ${holder.name}!`,
      seq: state.seq + 1,
    };
  }
  return {
    ...state,
    callout: `${holder.name} protects the dribble against ${def.name}!`,
    seq: state.seq + 1,
  };
}

export function resolveHoopsShot(
  state: HoopsMultiplayerState,
  shooterId: string,
  points: 2 | 3,
  perfect: boolean,
  rng = Math.random,
): HoopsMultiplayerState {
  if (state.status !== "playing" || state.possessionUserId !== shooterId) return state;
  const shooter = state.roster.find((p) => p.id === shooterId);
  if (!shooter) return state;

  const baseChance = points === 3 ? 0.56 : 0.74;
  const assistBoost = state.lastPasserId ? 0.12 : 0;
  const made = perfect ? rng() < 0.94 : rng() < Math.min(0.92, baseChance + assistBoost);

  let blueScore = state.blueScore;
  let redScore = state.redScore;
  let roster = state.roster;
  if (made) {
    if (shooter.team === "blue") blueScore += points;
    else redScore += points;
    roster = state.roster.map((p) => {
      if (p.id === shooterId) return { ...p, points: p.points + points };
      if (p.id === state.lastPasserId) return { ...p, assists: p.assists + 1 };
      return p;
    });
  }

  const oppTeam: HoopsTeam = shooter.team === "blue" ? "red" : "blue";
  const nextHolder = roster.find((p) => p.team === oppTeam) ?? roster[0]!;
  const won = blueScore >= state.targetScore || redScore >= state.targetScore;
  const winnerTeam: HoopsTeam | null = won
    ? blueScore >= state.targetScore
      ? "blue"
      : "red"
    : null;

  const shotLaunch: BasketballShotLaunch & { seq: number; shooterId: string } = {
    seq: state.seq + 1,
    shooterId,
    shooter: shooter.isBot ? "bot" : "player",
    styleId: shooter.styleId,
    fromDx: shooter.team === "blue" ? -1.1 : 1.1,
    fromDz: points === 3 ? 1.8 : 0.4,
    reboundDx: 0.6,
    reboundDz: 0.8,
    made,
    blocked: false,
    points,
    perfect,
    inZone: perfect,
    shotKind: points === 3 ? "high-arc" : perfect ? "meteor-jam" : "standard",
    accentHex: shooter.team === "blue" ? "#3B82F6" : "#EF4444",
    trailHex: shooter.team === "blue" ? "#38BDF8" : "#F87171",
  };

  return {
    ...state,
    status: won ? "finished" : "playing",
    roster,
    blueScore,
    redScore,
    possessionUserId: nextHolder.id,
    lastPasserId: null,
    shotClockSec: 18,
    winnerTeam,
    lastShot: shotLaunch,
    callout: won
      ? `GAME OVER! Team ${winnerTeam === "blue" ? "Blue" : "Red"} wins ${blueScore}–${redScore}!`
      : made
        ? `SWISH! ${shooter.name} drains +${points}${perfect ? " (GREEN!)" : ""}!`
        : `${shooter.name} rims out — ${nextHolder.name} grabs the board!`,
    seq: state.seq + 1,
  };
}
