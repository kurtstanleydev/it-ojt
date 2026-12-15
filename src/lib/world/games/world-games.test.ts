import { describe, expect, it } from "vitest";
import {
  applyFullCourtSync,
  createFullCourtMatch,
  EMPTY_FC_INPUT,
  handoffFullCourtPlayerToBot,
  packFullCourtSync,
  snapshotFullCourtFrame,
  stepFullCourtClientVisuals,
  stepFullCourtMatch,
} from "@/lib/world/basketball/fullcourt-sim";
import {
  consumeFullCourtLatchedInputs,
  createMatchId,
  latchFullCourtInput,
  pickNextHumanHost,
  shouldAdoptRemoteLobby,
} from "@/lib/world/games/multiplayer-sync";
import { createGymSimState, stepGymSim } from "@/lib/world/gym/gym-engine";
import {
  createBoxingSim,
  joinBoxingSimRed,
  setBoxingSimGuard,
  setBoxingSimMoveDir,
  snapshotBoxingPose,
  stepBoxingClientVisuals,
  stepBoxingSim,
  triggerBoxingSimMove,
} from "@/lib/world/games/boxing-sim";
import {
  applyTttMove,
  chooseBotTttMove,
  createTttState,
  resetTttRound,
} from "@/lib/world/games/ttt-engine";
import {
  addUnoSeat,
  callUnoOrCatch,
  canPlayUnoCard,
  chooseBotUnoMove,
  createUnoLobby,
  drawUnoCard,
  leaveUnoPlayer,
  playUnoCard,
  startUnoMatch,
} from "@/lib/world/games/uno-engine";
import {
  advancePracticeDrill,
  createPracticeState,
  MINIGAME_TUTORIALS,
  setMinigameTutorialAutoShow,
  shouldAutoShowMinigameTutorial,
  type WorldMinigameTutorialId,
} from "@/lib/world/games/minigame-tutorials";
import { buildPlayroomHitboxes } from "@/lib/world/studio/playroom-layout";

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

    // Pre-match options: 5-card turbo hand & 4-seat bot auto-fill
    const turbo = startUnoMatch(createUnoLobby("u1", "Kurt"), () => 0.25, {
      handSize: 5,
      targetSeats: 4,
    });
    expect(turbo.players).toHaveLength(4);
    expect(turbo.players[0]!.hand).toHaveLength(5);
  });

  it("handles UNO self-shout, catching uncaught rivals even when caller has <=2 cards, explicit targetId, and bot forgetfulness", () => {
    let g = createUnoLobby("u1", "Kurt");
    g = addUnoSeat(g, { id: "bot-1", name: "Kuya Bot", isBot: true });
    g = startUnoMatch(g, () => 0.35);

    // Prepare controlled 2-card human hand + 1-card uncaught bot hand
    const twoCardHuman = {
      ...g,
      currentTurnIdx: 0,
      activeColor: "red" as const,
      discardPile: [{ id: "top", color: "red" as const, value: "3" as const }],
      players: [
        {
          ...g.players[0]!,
          hand: [
            { id: "h1", color: "red" as const, value: "7" as const },
            { id: "h2", color: "blue" as const, value: "9" as const },
          ],
          saidUno: false,
        },
        {
          ...g.players[1]!,
          hand: [{ id: "b1", color: "green" as const, value: "4" as const }],
          saidUno: false,
        },
      ],
    };

    // 1. Explicit targetId catches uncaught rival even while caller has 2 cards & !saidUno
    const explicitCaught = callUnoOrCatch(twoCardHuman, "u1", () => 0.5, "bot-1");
    expect(explicitCaught.players[1]!.hand).toHaveLength(3);
    expect(explicitCaught.lastAction).toContain("Caught");

    // 2. Self-shout marks saidUno: true, then calling UNO again immediately catches uncaught rival!
    const shouted = callUnoOrCatch(twoCardHuman, "u1", () => 0.5);
    expect(shouted.players[0]!.saidUno).toBe(true);
    expect(shouted.players[1]!.hand).toHaveLength(1);

    const caughtAfterShout = callUnoOrCatch(shouted, "u1", () => 0.5);
    expect(caughtAfterShout.players[1]!.hand).toHaveLength(3);

    // 3. Playing down from 2 -> 1 card preserves self-shout safety
    const playedDown = playUnoCard(shouted, "u1", "h1", undefined, () => 0.5);
    expect(playedDown.players[0]!.hand).toHaveLength(1);
    expect(playedDown.players[0]!.saidUno).toBe(true);

    // 4. Bot playing from 2 -> 1 card can forget UNO when rng >= 0.65 (making CATCH usable in Solo!)
    const botTwoCards = {
      ...twoCardHuman,
      currentTurnIdx: 1,
      players: [
        twoCardHuman.players[0]!,
        {
          ...twoCardHuman.players[1]!,
          hand: [
            { id: "b1", color: "red" as const, value: "4" as const },
            { id: "b2", color: "yellow" as const, value: "8" as const },
          ],
          saidUno: false,
        },
      ],
    };
    const botForgot = playUnoCard(botTwoCards, "bot-1", "b1", undefined, () => 0.9);
    expect(botForgot.players[1]!.hand).toHaveLength(1);
    expect(botForgot.players[1]!.saidUno).toBe(false);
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

describe("Stick N Move 60fps Boxing Sim", () => {
  it("supports footwork separation, telegraphed strikes, impact sparks, guard chip, and PvP join", () => {
    let sim = createBoxingSim({ hostId: "u1", hostName: "Kurt", mode: "pvp" });
    expect(sim.status).toBe("lobby");
    sim = joinBoxingSimRed(sim, "u2", "Mika");
    expect(sim.status).toBe("fighting");

    // Both fighters step toward center -> never clip closer than 0.78m
    sim = setBoxingSimMoveDir(sim, "blue", 1);
    sim = setBoxingSimMoveDir(sim, "red", -1);
    for (let i = 0; i < 20; i += 1) sim = stepBoxingSim(sim, 0.05);
    expect(sim.red.ringX - sim.blue.ringX).toBeGreaterThanOrEqual(0.77);

    // Blue lands a clean jab -> deals damage, raises special & triggers impactSeq
    sim = setBoxingSimGuard(sim, "red", false);
    sim = triggerBoxingSimMove(sim, "blue", "jab");
    for (let i = 0; i < 6; i += 1) sim = stepBoxingSim(sim, 0.04);
    expect(sim.red.hp).toBeLessThan(100);
    expect(sim.blue.special).toBeGreaterThan(0);
    expect(sim.impactSeq).toBeGreaterThan(0);

    const pose = snapshotBoxingPose(sim);
    expect(pose.active).toBe(true);
    expect(pose.deckY).toBeGreaterThan(0.3);

    // Pre-match options: Quick 1-round Sparring bout
    const quick = createBoxingSim({
      hostId: "u1",
      hostName: "Kurt",
      mode: "bot",
      difficulty: "sparring",
      roundsToWin: 1,
    });
    expect(quick.difficulty).toBe("sparring");
    expect(quick.roundsToWin).toBe(1);
    expect(quick.red.name).toBe("Rookie Bot");
  });
});

describe("NBA Live Mobile 60fps Full-Court Basketball Sim", () => {
  it("runs 3v3 full-court movement, 3D flying pass + teammate switch, shot flight, and online sync", () => {
    const sim = createFullCourtMatch("3v3", "solo", "u1", "Kurt");
    expect(sim.players).toHaveLength(6);
    expect(sim.ball.kind).toBe("held");

    // Step forward with joystick + trigger pass to open teammate
    stepFullCourtMatch(sim, 0.05, {
      [sim.controlledPlayerId]: { ...EMPTY_FC_INPUT, moveX: 1, passPressed: true },
    });
    expect(sim.ball.kind).toBe("pass");

    // Advance pass flight until teammate catches & takes local control
    for (let i = 0; i < 14; i += 1) {
      stepFullCourtMatch(sim, 0.04, {});
      if (sim.ball.kind === "held") break;
    }
    expect(sim.ball.kind).toBe("held");
    expect(sim.controlledPlayerId).not.toBe("u1");

    // Hold shoot to charge meter then release to launch 3D shot arc
    for (let i = 0; i < 12; i += 1) {
      stepFullCourtMatch(sim, 0.04, {
        [sim.controlledPlayerId]: { ...EMPTY_FC_INPUT, shootHeld: true },
      });
    }
    stepFullCourtMatch(sim, 0.04, {
      [sim.controlledPlayerId]: { ...EMPTY_FC_INPUT, shootHeld: false },
    });
    expect(sim.ball.kind).toBe("shot");

    const frame = snapshotFullCourtFrame(sim);
    expect(frame.active).toBe(true);
    expect(frame.players).toHaveLength(6);

    // Compact online sync packs and applies cleanly on a peer
    const peer = createFullCourtMatch("3v3", "online", "u2", "Mika");
    const packed = packFullCourtSync(sim);
    applyFullCourtSync(peer, packed, "u2");
    expect(peer.seq).toBe(sim.seq);
    expect(peer.ball.kind).toBe("shot");
  });
});

describe("Playroom 1:1 hitbox builder", () => {
  it("builds all 14 aligned playroom & credenza hitboxes", () => {
    const boxes = buildPlayroomHitboxes();
    expect(boxes).toHaveLength(14);
  });
});

describe("Multiplayer lobby reconciliation, input latching & disconnect resilience", () => {
  it("deterministically resolves simultaneous lobby split-brain and prefers active matches", () => {
    const lobbyA = { matchId: "m-a", hostId: "u-alpha", status: "lobby" as const, seq: 0, humanCount: 1 };
    const lobbyB = { matchId: "m-b", hostId: "u-beta", status: "lobby" as const, seq: 0, humanCount: 1 };
    // Lower hostId deterministically wins 1-player lobby tie
    expect(shouldAdoptRemoteLobby(lobbyB, lobbyA)).toBe(true);
    expect(shouldAdoptRemoteLobby(lobbyA, lobbyB)).toBe(false);
    // Larger human count or active game always wins
    expect(shouldAdoptRemoteLobby(lobbyA, { ...lobbyB, humanCount: 2 })).toBe(true);
    expect(shouldAdoptRemoteLobby(lobbyA, { ...lobbyB, status: "playing" })).toBe(true);
    // Same matchId requires strictly higher seq
    expect(shouldAdoptRemoteLobby(lobbyA, { ...lobbyA, seq: 1 })).toBe(true);
    expect(shouldAdoptRemoteLobby({ ...lobbyA, seq: 2 }, { ...lobbyA, seq: 1 })).toBe(false);
  });

  it("latches edge-triggered basketball actions across ticks and clears once consumed", () => {
    const first = latchFullCourtInput(undefined, { ...EMPTY_FC_INPUT, moveX: 0.5, passPressed: true });
    const merged = latchFullCourtInput(first, { ...EMPTY_FC_INPUT, moveX: 1, passPressed: false, stealPressed: true });
    expect(merged.moveX).toBe(1);
    expect(merged.passPressed).toBe(true);
    expect(merged.stealPressed).toBe(true);

    const bucket: Record<string, typeof merged> = { u2: merged };
    consumeFullCourtLatchedInputs(bucket);
    expect(bucket.u2?.passPressed).toBe(false);
    expect(bucket.u2?.stealPressed).toBe(false);
  });

  it("handles UNO disconnect bot-takeover, Full-Court bot handoff, and 60fps client visual smoothing", () => {
    let uno = createUnoLobby("u1", "Kurt");
    uno = addUnoSeat(uno, { id: "u2", name: "Mika", isBot: false });
    expect(pickNextHumanHost(uno.players, "u1")).toBe("u2");
    const started = startUnoMatch(uno, () => 0.35);
    const migrated = leaveUnoPlayer(started, "u1");
    expect(migrated.hostId).toBe("u2");
    expect(migrated.players.find((p) => p.id === "u1")?.isBot).toBe(true);
    expect(migrated.turnSeq).toBeGreaterThan(started.turnSeq);

    const fc = createFullCourtMatch("2v2", "online", "u1", "Kurt");
    fc.players[1] = { ...fc.players[1]!, id: "u2", name: "Mika", isBot: false };
    fc.ball.kind = "shot";
    expect(handoffFullCourtPlayerToBot(fc, "u2", true)).toBe(true);
    expect(fc.players[1]!.isBot).toBe(true);
    expect(fc.ball.kind).toBe("loose");
    expect(createMatchId("uno")).not.toBe(createMatchId("uno"));
    const beforeX = fc.players[0]!.dx;
    fc.players[0]!.vx = 2.5;
    stepFullCourtClientVisuals(fc, 0.04);
    expect(fc.players[0]!.dx).toBeGreaterThan(beforeX);

    let box = createBoxingSim({ hostId: "u1", hostName: "Kurt", mode: "pvp" });
    box = joinBoxingSimRed(box, "u2", "Mika");
    box = setBoxingSimMoveDir(box, "red", -1);
    const smooth = stepBoxingClientVisuals(box, 0.05);
    expect(smooth.red.ringX).toBeLessThan(box.red.ringX);
    expect(smooth.seq).toBe(box.seq);
    expect(smooth.red.hp).toBe(box.red.hp);
  });
});

describe("Mini-game first-time tutorial catalog & controls guide", () => {
  it("provides complete keyboard and touch controls for every mini-game and persists opt-out cleanly", () => {
    const ids: WorldMinigameTutorialId[] = [
      "basketball-kuroko",
      "basketball-fullcourt",
      "boxing",
      "uno",
      "ttt",
      "gym",
    ];
    for (const id of ids) {
      const spec = MINIGAME_TUTORIALS[id];
      expect(spec.title.length).toBeGreaterThan(4);
      expect(spec.rules.length).toBeGreaterThanOrEqual(3);
      expect(spec.controls.length).toBeGreaterThanOrEqual(3);
      expect(spec.drills.length).toBeGreaterThanOrEqual(1);
      for (const ctrl of spec.controls) {
        expect(ctrl.keys.length).toBeGreaterThan(0);
        expect(ctrl.touch.length).toBeGreaterThan(0);
      }
      // Step through every live interactive drill cleanly until allDone === true
      let st = createPracticeState(id, true);
      expect(st.allDone).toBe(false);
      // Unrelated action must not advance
      const ignored = advancePracticeDrill(st, "unrelated-action");
      expect(ignored.next).toBe(st);
      for (const drill of spec.drills) {
        for (let r = 0; r < drill.targetCount; r += 1) {
          const res = advancePracticeDrill(st, drill.id);
          st = res.next;
        }
      }
      expect(st.allDone).toBe(true);
    }
    // Safe SSR / Node fallback defaults to showing first-time tutorial
    expect(shouldAutoShowMinigameTutorial("basketball-kuroko")).toBe(true);
    setMinigameTutorialAutoShow("basketball-kuroko", false);

    // Practice-mode AI stays ultra-easy across Boxing, Full-Court Basketball, UNO, and Tic-Tac-Toe
    let pBox = createBoxingSim({ hostId: "u1", hostName: "Kurt", mode: "bot", practiceMode: true });
    expect(pBox.red.name).toBe("Training Dummy");
    pBox = setBoxingSimMoveDir(pBox, "blue", 1);
    for (let i = 0; i < 30; i += 1) pBox = stepBoxingSim(pBox, 0.05);
    expect(pBox.red.guarding).toBe(false);
    expect(pBox.blue.hp).toBeGreaterThanOrEqual(98);

    const pFc = createFullCourtMatch("3v3", "solo", "u1", "Kurt");
    pFc.practiceMode = true;
    for (let i = 0; i < 20; i += 1) stepFullCourtMatch(pFc, 0.04, {});
    expect(pFc.redScore).toBe(0);
    expect(pFc.players.filter((p) => p.team === "red").every((p) => p.steals === 0 && p.blocks === 0)).toBe(true);

    const pTtt = createTttState({ playerXId: "u1", playerXName: "Kurt", vsBot: true, mode: "classic" });
    pTtt.board = ["O", "O", null, "X", null, null, null, null, null];
    pTtt.turn = "O";
    expect(chooseBotTttMove(pTtt, { easy: true })).not.toBe(2);

    const pUno = startUnoMatch(createUnoLobby("u1", "Kurt"), () => 0.42);
    const botIdx = pUno.players.findIndex((p) => p.isBot);
    if (botIdx >= 0) {
      const lowHand = {
        ...pUno,
        currentTurnIdx: botIdx,
        players: pUno.players.map((p, idx) =>
          idx === botIdx ? { ...p, hand: p.hand.slice(0, 2) } : p,
        ),
      };
      expect(chooseBotUnoMove(lowHand, { gentle: true }).action).toBe("draw");
    }

    // Gym practice mode keeps pace-keep target oscillating without expiring the timer
    const pace = createGymSimState("treadmill-run");
    const initialCenter = pace.targetCenter;
    for (let i = 0; i < 400; i += 1) {
      stepGymSim(pace, 0.05, { disableTimerExpiry: true });
    }
    expect(pace.done).toBe(false);
    expect(pace.elapsed).toBeGreaterThan(15);
    expect(pace.targetCenter).not.toBe(initialCenter);
  });
});
