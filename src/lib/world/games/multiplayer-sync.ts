import type { FullCourtInput } from "@/lib/world/basketball/fullcourt-types";

export interface ComparableLobbyMeta {
  readonly matchId: string;
  readonly hostId: string;
  readonly status: "lobby" | "playing" | "finished" | "round_over" | "match_over";
  readonly seq: number;
  readonly humanCount: number;
}

/**
 * Deterministic lobby reconciliation preventing split-brain when multiple players
 * open an online mini-game simultaneously.
 * Priority: active game > same matchId higher seq > larger human count > lowest hostId.
 */
export function shouldAdoptRemoteLobby(
  local: ComparableLobbyMeta,
  remote: ComparableLobbyMeta,
): boolean {
  if (local.matchId === remote.matchId) {
    return remote.seq > local.seq;
  }
  const localActive = local.status === "playing" || local.status === "round_over";
  const remoteActive = remote.status === "playing" || remote.status === "round_over";
  if (remoteActive && !localActive) return true;
  if (localActive && !remoteActive) return false;
  if (remote.humanCount !== local.humanCount) {
    return remote.humanCount > local.humanCount;
  }
  if (remote.seq !== local.seq) {
    return remote.seq > local.seq;
  }
  return remote.hostId < local.hostId;
}

/**
 * Merges an incoming remote basketball input with any unconsumed edge-triggered
 * button presses so rapid 15Hz movement packets never drop Pass / Steal / Block clicks.
 */
export function latchFullCourtInput(
  prev: FullCourtInput | undefined,
  incoming: FullCourtInput,
): FullCourtInput {
  if (!prev) return { ...incoming };
  return {
    moveX: incoming.moveX,
    moveZ: incoming.moveZ,
    drive: incoming.drive,
    shootHeld: incoming.shootHeld,
    passPressed: prev.passPressed || incoming.passPressed,
    stealPressed: prev.stealPressed || incoming.stealPressed,
    blockPressed: prev.blockPressed || incoming.blockPressed,
    switchPressed: prev.switchPressed || incoming.switchPressed,
  };
}

/**
 * Clears latched one-shot flags on remote inputs immediately after a simulation tick
 * consumes them, ensuring every button press fires exactly once.
 */
export function consumeFullCourtLatchedInputs(
  inputsByPlayerId: Record<string, FullCourtInput>,
): void {
  for (const key of Object.keys(inputsByPlayerId)) {
    const inp = inputsByPlayerId[key];
    if (!inp) continue;
    if (inp.passPressed || inp.stealPressed || inp.blockPressed || inp.switchPressed) {
      inputsByPlayerId[key] = {
        ...inp,
        passPressed: false,
        stealPressed: false,
        blockPressed: false,
        switchPressed: false,
      };
    }
  }
}

/**
 * Picks the deterministic next host when the current host disconnects or closes a table.
 */
export function pickNextHumanHost(
  participants: ReadonlyArray<{ id: string; isBot?: boolean }>,
  leavingUserId: string,
): string | null {
  const remaining = participants
    .filter((p) => !p.isBot && p.id !== leavingUserId)
    .map((p) => p.id)
    .sort();
  return remaining[0] ?? null;
}

/** Generates a collision-resistant match identifier across peers opening tables in the same ms. */
export function createMatchId(prefix: string): string {
  const rand = Math.floor(Math.random() * 0x199999)
    .toString(36)
    .padStart(4, "0");
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
