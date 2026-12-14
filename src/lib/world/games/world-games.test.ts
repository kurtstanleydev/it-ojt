import { describe, expect, it } from "vitest";
import {
  attemptHoopsSteal,
  createHoopsLobby,
  joinHoopsTeam,
  passHoopsBall,
  resolveHoopsShot,
  startHoopsMultiplayerMatch,
} from "@/lib/world/basketball/multiplayer-hoops";
import {
  applyBoxingAction,
  createBoxingMatch,
  joinBoxingBlueCorner,
  startNextBoxingRound,
  stepBoxingTick,
} from "@/lib/world/games/boxing-engine";
import {
  applyTttMove,
  chooseBotTttMove,
  createTttState,
  resetTttRound,
} from "@/lib/world/games/ttt-engine";
import {
  addUnoSeat,
  canPlayUnoCard,
  chooseBotUnoMove,
  createUnoLobby,
  drawUnoCard,
  playUnoCard,
  startUnoMatch,
} from "@/lib/world/games/uno-engine";

describe("Playroom UNO engine", () => {
  it("runs a full lobby, seat join, bot fill, legal play/draw, and bot move cleanly", () => {
    let g = createUnoLobby("u1", "Kurt");
    g = addUnoSeat(g, { id: "u2", name: "Mika", isBot: false });
    g = addUnoSeat(g, { id: "bot-1", name: "Kuya Bot", isBot: true });
    expect(g.players).toHaveLength(3);

    g = startUnoMatch(g, () => 0.42);
    expect(g.status).toBe("playing");
    expect(g.players[0]!.hand).toHaveLength(7);

    const active = g.players[g.currentTurnIdx]!;
    const topCard = g.discardPile[g.discardPile.length - 1];
    const playable = active.hand.find((c) => canPlayUnoCard(c, topCard, g.activeColor));
    if (playable) {
      const next = playUnoCard(g, active.id, playable.id, "blue");
      expect(next.players[g.currentTurnIdx]!.hand.length).toBe(6);
      expect(next.turnSeq).toBeGreaterThan(g.turnSeq);
    } else {
      const drawn = drawUnoCard(g, active.id);
      expect(drawn.players[g.currentTurnIdx]!.hand.length).toBe(8);
    }

    const botChoice = chooseBotUnoMove(g);
    expect(botChoice.action === "play" || botChoice.action === "draw").toBe(true);
  });
});

describe("Playroom Tic-Tac-Toe engine", () => {
  it("supports classic & infinity modes, win detection, bot defense, and round reset", () => {
    let pvp = createTttState({ playerXId: "u1", playerXName: "Kurt", vsBot: false });
    pvp = applyTttMove(pvp, 0, "X");
    pvp = applyTttMove(pvp, 3, "O");
    pvp = applyTttMove(pvp, 1, "X");
    pvp = applyTttMove(pvp, 4, "O");
    pvp = applyTttMove(pvp, 2, "X");
    expect(pvp.winner).toBe("X");
    expect(pvp.winLine).toEqual([0, 1, 2]);
    expect(pvp.xScore).toBe(1);

    const rematched = resetTttRound(pvp, "infinity");
    expect(rematched.mode).toBe("infinity");
    expect(rematched.board.every((c) => c === null)).toBe(true);
    expect(rematched.xScore).toBe(1);

    // Bot blocks immediate X win at cell 2
    const botState = createTttState({ playerXId: "u1", playerXName: "Kurt", vsBot: true });
    botState.board = ["X", "X", null, null, "O", null, null, null, null];
    botState.turn = "O";
    expect(chooseBotTttMove(botState)).toBe(2);
  });
});

describe("Moby Gym Boxing Ring engine", () => {
  it("handles PvP challenges, guard chips, dodged counter windows, KO rounds, and match victory", () => {
    let pvp = createBoxingMatch({ hostId: "u1", hostName: "Kurt", mode: "pvp" });
    expect(pvp.status).toBe("lobby");
    pvp = joinBoxingBlueCorner(pvp, "u2", "Mika");
    expect(pvp.status).toBe("fighting");

    // Blue holds guard -> jab deals reduced chip damage
    pvp = applyBoxingAction(pvp, "blue", "block", 1000, true);
    pvp = applyBoxingAction(pvp, "red", "jab", 1100);
    expect(pvp.blue.hp).toBe(98);

    // Blue slips red's hook -> red gets stunned
    pvp = applyBoxingAction(pvp, "blue", "dodge", 1600);
    pvp = applyBoxingAction(pvp, "red", "hook", 1700);
    expect(pvp.red.stunUntilMs).toBeGreaterThan(1700);

    // Stamina recovers cleanly on tick
    const ticked = stepBoxingTick(pvp, 0.5, 2200);
    expect(ticked.red.stamina).toBeGreaterThan(pvp.red.stamina);

    // KO wins round -> rematch next round -> 2 rounds wins match
    const nearKo = {
      ...ticked,
      blue: { ...ticked.blue, hp: 5, guarding: false, dodgeUntilMs: 0 },
      red: { ...ticked.red, stamina: 100, stunUntilMs: 0, attackCooldownUntilMs: 0 },
    };
    const r1 = applyBoxingAction(nearKo, "red", "jab", 3000);
    expect(r1.status).toBe("round_over");
    expect(r1.red.roundsWon).toBe(1);

    const r2Start = startNextBoxingRound(r1);
    expect(r2Start.round).toBe(2);
    const r2End = applyBoxingAction(
      { ...r2Start, blue: { ...r2Start.blue, hp: 5 } },
      "red",
      "cross",
      4000,
    );
    expect(r2End.status).toBe("match_over");
    expect(r2End.winnerCorner).toBe("red");
  });
});

describe("Full-Court Multiplayer Basketball engine", () => {
  it("supports 1v1/2v2/3v3 rosters, bot auto-fill, passing, steals, and synced shots", () => {
    let lobby = createHoopsLobby("u1", "Kurt", "2v2");
    lobby = joinHoopsTeam(lobby, "u2", "Mika", "blue");
    lobby = joinHoopsTeam(lobby, "u3", "Leo", "red");
    const match = startHoopsMultiplayerMatch(lobby);
    expect(match.status).toBe("playing");
    expect(match.roster).toHaveLength(4);
    expect(match.roster.filter((p) => p.team === "red" && p.isBot)).toHaveLength(1);

    const passed = passHoopsBall(match, "u1", "u2");
    expect(passed.possessionUserId).toBe("u2");
    expect(passed.lastPasserId).toBe("u1");

    const scored = resolveHoopsShot(passed, "u2", 3, true, () => 0.1);
    expect(scored.blueScore).toBe(3);
    expect(scored.roster.find((p) => p.id === "u1")?.assists).toBe(1);
    expect(scored.lastShot?.made).toBe(true);
    expect(scored.lastShot?.points).toBe(3);

    const stolen = attemptHoopsSteal(scored, "u1", () => 0.1);
    expect(stolen.possessionUserId).toBe("u1");
    expect(stolen.roster.find((p) => p.id === "u1")?.steals).toBe(1);
  });
});
