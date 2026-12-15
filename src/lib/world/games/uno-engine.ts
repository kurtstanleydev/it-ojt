import { createMatchId, pickNextHumanHost } from "@/lib/world/games/multiplayer-sync";

export type UnoColor = "red" | "yellow" | "green" | "blue";
export type UnoCardColor = UnoColor | "wild";
export type UnoValue =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "skip"
  | "reverse"
  | "draw2"
  | "wild"
  | "wild4";

export interface UnoCard {
  id: string;
  color: UnoCardColor;
  value: UnoValue;
}

export interface UnoPlayer {
  id: string;
  name: string;
  isBot: boolean;
  hand: UnoCard[];
  saidUno: boolean;
}

export interface UnoMatchState {
  matchId: string;
  hostId: string;
  status: "lobby" | "playing" | "finished";
  players: UnoPlayer[];
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  activeColor: UnoColor;
  currentTurnIdx: number;
  direction: 1 | -1;
  winnerId: string | null;
  lastAction: string;
  turnSeq: number;
}

export const UNO_COLORS: readonly UnoColor[] = ["red", "yellow", "green", "blue"];

const NUMBER_VALUES: readonly UnoValue[] = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
];
const ACTION_VALUES: readonly UnoValue[] = ["skip", "reverse", "draw2"];

function shuffleCards(cards: UnoCard[], rng = Math.random): UnoCard[] {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export function createUnoDeck(rng = Math.random): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 0;
  for (const color of UNO_COLORS) {
    for (const val of NUMBER_VALUES) {
      deck.push({ id: `c${seq++}`, color, value: val });
      if (val !== "0") {
        deck.push({ id: `c${seq++}`, color, value: val });
      }
    }
    for (const act of ACTION_VALUES) {
      deck.push({ id: `c${seq++}`, color, value: act });
      deck.push({ id: `c${seq++}`, color, value: act });
    }
  }
  for (let i = 0; i < 4; i += 1) {
    deck.push({ id: `w${seq++}`, color: "wild", value: "wild" });
    deck.push({ id: `w${seq++}`, color: "wild", value: "wild4" });
  }
  return shuffleCards(deck, rng);
}

export function createUnoLobby(hostId: string, hostName: string): UnoMatchState {
  return {
    matchId: createMatchId("uno"),
    hostId,
    status: "lobby",
    players: [{ id: hostId, name: hostName, isBot: false, hand: [], saidUno: false }],
    drawPile: [],
    discardPile: [],
    activeColor: "red",
    currentTurnIdx: 0,
    direction: 1,
    winnerId: null,
    lastAction: `${hostName} opened the UNO table`,
    turnSeq: 0,
  };
}

export function addUnoSeat(
  state: UnoMatchState,
  seat: { id: string; name: string; isBot: boolean },
): UnoMatchState {
  if (state.status !== "lobby" || state.players.length >= 4) return state;
  if (state.players.some((p) => p.id === seat.id)) return state;
  return {
    ...state,
    players: [...state.players, { ...seat, hand: [], saidUno: false }],
    lastAction: `${seat.name} joined the UNO table`,
    turnSeq: state.turnSeq + 1,
  };
}

export function removeUnoSeat(state: UnoMatchState, playerId: string): UnoMatchState {
  if (state.status !== "lobby") return state;
  const remaining = state.players.filter((p) => p.id !== playerId);
  if (remaining.length === 0) return state;
  const nextHost = remaining.some((p) => p.id === state.hostId)
    ? state.hostId
    : (pickNextHumanHost(remaining, "") ?? remaining[0]!.id);
  return {
    ...state,
    hostId: nextHost,
    players: remaining,
    turnSeq: state.turnSeq + 1,
  };
}

/**
 * Gracefully handles a human player closing or disconnecting from an online UNO table:
 * removes them in lobby or hands their seat to an AI bot mid-match and migrates hostId.
 */
export function leaveUnoPlayer(state: UnoMatchState, playerId: string): UnoMatchState {
  if (state.status === "lobby") return removeUnoSeat(state, playerId);
  const idx = state.players.findIndex((p) => p.id === playerId && !p.isBot);
  if (idx < 0) return state;
  const leaving = state.players[idx]!;
  const nextPlayers = state.players.map((p, i) =>
    i === idx ? { ...p, isBot: true, name: `${p.name} (Bot)` } : p,
  );
  const nextHost =
    state.hostId === playerId
      ? (pickNextHumanHost(nextPlayers, playerId) ?? state.hostId)
      : state.hostId;
  return {
    ...state,
    hostId: nextHost,
    players: nextPlayers,
    lastAction: `${leaving.name} left — Bot took over`,
    turnSeq: state.turnSeq + 1,
  };
}

export interface UnoStartOptions {
  handSize?: 5 | 7;
  targetSeats?: 2 | 3 | 4;
}

export function startUnoMatch(
  lobby: UnoMatchState,
  rng = Math.random,
  options?: UnoStartOptions,
): UnoMatchState {
  const players: UnoPlayer[] = lobby.players.map((p) => ({
    ...p,
    hand: [],
    saidUno: false,
  }));
  const minPlayers = Math.max(2, Math.min(4, options?.targetSeats ?? 2));
  const handSize = options?.handSize === 5 ? 5 : 7;
  const botNames = ["Kuya Bot", "Ate Bot", "Intern Bot"];
  while (players.length < minPlayers) {
    const idx = players.length;
    players.push({
      id: `bot-${idx}`,
      name: botNames[(idx - 1) % botNames.length] ?? `Bot ${idx}`,
      isBot: true,
      hand: [],
      saidUno: false,
    });
  }

  const deck = createUnoDeck(rng);
  for (let round = 0; round < handSize; round += 1) {
    for (const p of players) {
      const card = deck.pop();
      if (card) p.hand.push(card);
    }
  }

  // Pick a clean non-wild starting card for the discard pile.
  let startIdx = deck.findIndex((c) => c.color !== "wild" && !ACTION_VALUES.includes(c.value));
  if (startIdx < 0) startIdx = deck.length - 1;
  const [starter] = deck.splice(startIdx, 1);
  const firstCard = starter ?? { id: "start", color: "red" as const, value: "5" as const };
  const activeColor: UnoColor = firstCard.color === "wild" ? "red" : firstCard.color;

  return {
    ...lobby,
    status: "playing",
    players,
    drawPile: deck,
    discardPile: [firstCard],
    activeColor,
    currentTurnIdx: 0,
    direction: 1,
    winnerId: null,
    lastAction: `Cards dealt! ${players[0]!.name} goes first.`,
    turnSeq: lobby.turnSeq + 1,
  };
}

export function canPlayUnoCard(
  card: UnoCard,
  topCard: UnoCard | undefined,
  activeColor: UnoColor,
): boolean {
  if (!topCard) return true;
  if (card.color === "wild") return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

function drawFromPile(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  count: number,
  rng = Math.random,
): { drawn: UnoCard[]; drawPile: UnoCard[]; discardPile: UnoCard[] } {
  let dPile = [...drawPile];
  let disc = [...discardPile];
  const drawn: UnoCard[] = [];
  for (let i = 0; i < count; i += 1) {
    if (dPile.length === 0 && disc.length > 1) {
      const top = disc.pop()!;
      dPile = shuffleCards(disc, rng);
      disc = [top];
    }
    const next = dPile.pop();
    if (next) drawn.push(next);
  }
  return { drawn, drawPile: dPile, discardPile: disc };
}

function nextIndex(idx: number, dir: 1 | -1, len: number, steps = 1): number {
  return (((idx + dir * steps) % len) + len) % len;
}

export function playUnoCard(
  state: UnoMatchState,
  playerId: string,
  cardId: string,
  chosenColor?: UnoColor,
  rng = Math.random,
): UnoMatchState {
  if (state.status !== "playing") return state;
  const player = state.players[state.currentTurnIdx];
  if (!player || player.id !== playerId) return state;

  const cardIdx = player.hand.findIndex((c) => c.id === cardId);
  if (cardIdx < 0) return state;
  const card = player.hand[cardIdx]!;
  const topCard = state.discardPile[state.discardPile.length - 1];
  if (!canPlayUnoCard(card, topCard, state.activeColor)) return state;

  const botCalledUno = player.isBot && player.hand.length - 1 === 1 ? rng() < 0.65 : false;
  const nextPlayers = state.players.map((p, idx) =>
    idx === state.currentTurnIdx
      ? {
          ...p,
          hand: p.hand.filter((c) => c.id !== cardId),
          saidUno: p.hand.length - 1 === 1 ? (p.isBot ? botCalledUno : p.saidUno) : false,
        }
      : { ...p, hand: [...p.hand] },
  );

  const actor = nextPlayers[state.currentTurnIdx]!;
  let drawPile = [...state.drawPile];
  let discardPile = [...state.discardPile, card];
  let direction = state.direction;
  const nextColor: UnoColor =
    card.color === "wild" ? (chosenColor ?? "red") : card.color;

  if (actor.hand.length === 0) {
    return {
      ...state,
      status: "finished",
      players: nextPlayers,
      drawPile,
      discardPile,
      activeColor: nextColor,
      winnerId: actor.id,
      lastAction: `${actor.name} wins the UNO match!`,
      turnSeq: state.turnSeq + 1,
    };
  }

  let step = 1;
  let note = `${actor.name} played ${card.color === "wild" ? `${card.value.toUpperCase()} (${nextColor})` : `${card.color} ${card.value}`}`;

  if (card.value === "reverse") {
    if (nextPlayers.length === 2) {
      step = 2;
      note = `${actor.name} played Reverse (extra turn!)`;
    } else {
      direction = direction === 1 ? -1 : 1;
      note = `${actor.name} reversed turn order!`;
    }
  } else if (card.value === "skip") {
    const skipped = nextPlayers[nextIndex(state.currentTurnIdx, direction, nextPlayers.length, 1)]!;
    step = 2;
    note = `${actor.name} skipped ${skipped.name}!`;
  } else if (card.value === "draw2" || card.value === "wild4") {
    const drawCount = card.value === "wild4" ? 4 : 2;
    const victimIdx = nextIndex(state.currentTurnIdx, direction, nextPlayers.length, 1);
    const res = drawFromPile(drawPile, discardPile, drawCount, rng);
    drawPile = res.drawPile;
    discardPile = res.discardPile;
    nextPlayers[victimIdx] = {
      ...nextPlayers[victimIdx]!,
      hand: [...nextPlayers[victimIdx]!.hand, ...res.drawn],
      saidUno: false,
    };
    step = 2;
    note = `${actor.name} hit ${nextPlayers[victimIdx]!.name} with +${drawCount}!`;
  }

  if (botCalledUno) {
    note = `${actor.name} shouted UNO!`;
  }
  const nextTurnIdx = nextIndex(state.currentTurnIdx, direction, nextPlayers.length, step);
  return {
    ...state,
    players: nextPlayers,
    drawPile,
    discardPile,
    activeColor: nextColor,
    direction,
    currentTurnIdx: nextTurnIdx,
    lastAction: note,
    turnSeq: state.turnSeq + 1,
  };
}

export function drawUnoCard(
  state: UnoMatchState,
  playerId: string,
  rng = Math.random,
): UnoMatchState {
  if (state.status !== "playing") return state;
  const player = state.players[state.currentTurnIdx];
  if (!player || player.id !== playerId) return state;

  const res = drawFromPile(state.drawPile, state.discardPile, 1, rng);
  const nextPlayers = state.players.map((p, idx) =>
    idx === state.currentTurnIdx
      ? { ...p, hand: [...p.hand, ...res.drawn], saidUno: false }
      : p,
  );
  const nextTurnIdx = nextIndex(
    state.currentTurnIdx,
    state.direction,
    nextPlayers.length,
    1,
  );
  return {
    ...state,
    players: nextPlayers,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    currentTurnIdx: nextTurnIdx,
    lastAction: `${player.name} drew a card`,
    turnSeq: state.turnSeq + 1,
  };
}

export function callUnoOrCatch(
  state: UnoMatchState,
  callerId: string,
  rng = Math.random,
  targetId?: string,
): UnoMatchState {
  if (state.status !== "playing") return state;
  const selfIdx = state.players.findIndex((p) => p.id === callerId);
  const self = selfIdx >= 0 ? state.players[selfIdx] : null;

  const findUncaught = (preferredId?: string) =>
    state.players.findIndex(
      (p) =>
        p.id !== callerId &&
        (!preferredId || p.id === preferredId) &&
        p.hand.length === 1 &&
        !p.saidUno,
    );

  // Clicking a specific rival's CATCH +2 targets them directly, even when caller has <= 2 cards.
  const explicitIdx = targetId ? findUncaught(targetId) : -1;
  if (explicitIdx >= 0) {
    const res = drawFromPile(state.drawPile, state.discardPile, 2, rng);
    const nextPlayers = state.players.map((p, idx) =>
      idx === explicitIdx
        ? { ...p, hand: [...p.hand, ...res.drawn], saidUno: false }
        : p,
    );
    return {
      ...state,
      players: nextPlayers,
      drawPile: res.drawPile,
      discardPile: res.discardPile,
      lastAction: `Caught ${state.players[explicitIdx]!.name} forgetting UNO (+2 cards)!`,
      turnSeq: state.turnSeq + 1,
    };
  }

  // Otherwise protect self first if down to 1-2 cards and not yet safe.
  if (self && self.hand.length <= 2 && !self.saidUno) {
    const nextPlayers = state.players.map((p, idx) =>
      idx === selfIdx ? { ...p, saidUno: true } : p,
    );
    return {
      ...state,
      players: nextPlayers,
      lastAction: `${self.name} shouted UNO!`,
      turnSeq: state.turnSeq + 1,
    };
  }

  // Otherwise catch any opponent with 1 card who forgot to shout UNO.
  const uncaughtIdx = findUncaught();
  if (uncaughtIdx < 0) return state;
  const res = drawFromPile(state.drawPile, state.discardPile, 2, rng);
  const nextPlayers = state.players.map((p, idx) =>
    idx === uncaughtIdx
      ? { ...p, hand: [...p.hand, ...res.drawn], saidUno: false }
      : p,
  );
  return {
    ...state,
    players: nextPlayers,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    lastAction: `Caught ${state.players[uncaughtIdx]!.name} forgetting UNO (+2 cards)!`,
    turnSeq: state.turnSeq + 1,
  };
}

export function chooseBotUnoMove(
  state: UnoMatchState,
  opts?: { gentle?: boolean },
): { action: "play"; cardId: string; chosenColor: UnoColor } | { action: "draw" } {
  const bot = state.players[state.currentTurnIdx];
  const top = state.discardPile[state.discardPile.length - 1];
  if (!bot) return { action: "draw" };
  // In Practice Mode, bot never races to beat the learner & avoids harsh +2/+4/Skip attacks!
  if (opts?.gentle && bot.hand.length <= 2) return { action: "draw" };
  const playable = bot.hand.filter((c) => canPlayUnoCard(c, top, state.activeColor));
  if (playable.length === 0) return { action: "draw" };

  const preferred = opts?.gentle
    ? (playable.find((c) => c.color !== "wild" && !ACTION_VALUES.includes(c.value)) ??
        playable.find((c) => c.color !== "wild" && c.value !== "draw2") ??
        playable.find((c) => c.value !== "wild4") ??
        playable[0]!)
    : (playable.find((c) => c.color !== "wild" && ACTION_VALUES.includes(c.value)) ??
        playable.find((c) => c.color !== "wild") ??
        playable[0]!);

  const counts: Record<UnoColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
  for (const c of bot.hand) {
    if (c.color !== "wild") counts[c.color] += 1;
  }
  let bestColor: UnoColor = "red";
  let bestCount = -1;
  for (const col of UNO_COLORS) {
    if (counts[col] > bestCount) {
      bestCount = counts[col];
      bestColor = col;
    }
  }
  return { action: "play", cardId: preferred.id, chosenColor: bestColor };
}
