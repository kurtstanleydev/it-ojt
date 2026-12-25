import type { DeskUpgradeId, MotoUnderglowId } from "@/lib/world/progression/world-shop-catalog";
import type { SpeedTrapTriggerResult } from "@/lib/world/progression/world-speed-traps";

export interface DeliveryWaypointVisual {
  readonly wx: number;
  readonly wy: number;
  readonly phase: "pickup" | "dropoff";
  readonly label: string;
}

export interface AvatarGrindBadgeVisual {
  readonly level: number;
  readonly title: string | null;
  readonly winStreak: number;
  readonly hasCrown: boolean;
}

export interface DeskGrindUpgradesVisual {
  readonly upgrades: ReadonlySet<DeskUpgradeId>;
  readonly hasCrown: boolean;
}

export interface WorldGrindVisualState {
  deliveryWaypoint: DeliveryWaypointVisual | null;
  equippedUnderglow: MotoUnderglowId;
  badgesByUserId: Map<string, AvatarGrindBadgeVisual>;
  deskUpgradesByUserId: Map<string, DeskGrindUpgradesVisual>;
  deskUpgradesVersion: number;
  speedTrapFlashTrapId: string | null;
  speedTrapFlashUntilMs: number;
}

const state: WorldGrindVisualState = {
  deliveryWaypoint: null,
  equippedUnderglow: "none",
  badgesByUserId: new Map(),
  deskUpgradesByUserId: new Map(),
  deskUpgradesVersion: 0,
  speedTrapFlashTrapId: null,
  speedTrapFlashUntilMs: 0,
};

const waypointListeners = new Set<() => void>();
let speedTrapCallback: ((result: SpeedTrapTriggerResult) => void) | null = null;

export function getWorldGrindVisualState(): WorldGrindVisualState {
  return state;
}

export function setDeliveryWaypointVisual(next: DeliveryWaypointVisual | null): void {
  const prev = state.deliveryWaypoint;
  if (
    prev?.wx === next?.wx &&
    prev?.wy === next?.wy &&
    prev?.phase === next?.phase &&
    prev?.label === next?.label
  ) {
    return;
  }
  state.deliveryWaypoint = next;
  for (const fn of waypointListeners) fn();
}

export function subscribeDeliveryWaypointVisual(listener: () => void): () => void {
  waypointListeners.add(listener);
  return () => {
    waypointListeners.delete(listener);
  };
}

export function setEquippedMotoUnderglowVisual(glow: MotoUnderglowId): void {
  state.equippedUnderglow = glow;
}

export function syncWorldGrindBadgesAndDesks(entries: readonly {
  readonly userId: string;
  readonly level: number;
  readonly title: string | null;
  readonly winStreak: number;
  readonly hasCrown: boolean;
  readonly deskUpgrades: readonly DeskUpgradeId[];
}[]): void {
  state.badgesByUserId.clear();
  state.deskUpgradesByUserId.clear();
  for (const e of entries) {
    state.badgesByUserId.set(e.userId, {
      level: e.level,
      title: e.title,
      winStreak: e.winStreak,
      hasCrown: e.hasCrown,
    });
    state.deskUpgradesByUserId.set(e.userId, {
      upgrades: new Set(e.deskUpgrades),
      hasCrown: e.hasCrown,
    });
  }
  state.deskUpgradesVersion += 1;
}

export function setSpeedTrapTriggerHandler(
  handler: ((result: SpeedTrapTriggerResult) => void) | null,
): void {
  speedTrapCallback = handler;
}

export function emitSpeedTrapTrigger(result: SpeedTrapTriggerResult, nowMs: number): void {
  state.speedTrapFlashTrapId = result.trap.id;
  state.speedTrapFlashUntilMs = nowMs + 340;
  speedTrapCallback?.(result);
}

export type BridgeChallengeGameId = "badminton" | "kart" | "boxing" | "basketball";
let challengeDispatchCallback:
  | ((targetUserId: string, targetName: string, game: BridgeChallengeGameId) => void)
  | null = null;

export function setTeammateChallengeHandler(
  handler: ((targetUserId: string, targetName: string, game: BridgeChallengeGameId) => void) | null,
): void {
  challengeDispatchCallback = handler;
}

export function triggerTeammateChallenge(
  targetUserId: string,
  targetName: string,
  game: BridgeChallengeGameId,
): void {
  challengeDispatchCallback?.(targetUserId, targetName, game);
}
