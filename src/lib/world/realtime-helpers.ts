import { getMemberAccentColor } from "@/lib/world/layout";
import type {
  WorldActivityEntry,
  WorldAvatarState,
  WorldAvatarStyle,
  WorldMemberSnapshot,
} from "@/lib/world/types";

export interface WorldMovePayload {
  userId: string;
  x: number;
  y: number;
  facing: WorldAvatarState["facing"];
  sittingAtDeskUserId: string | null;
  sittingSpot: "lounge" | "campfire" | null;
}

export interface WorldPresenceMeta {
  userId?: string;
  fullName?: string;
  firstName?: string;
  avatarUrl?: string | null;
  x?: number;
  y?: number;
  facing?: WorldAvatarState["facing"];
  sittingAtDeskUserId?: string | null;
  sittingSpot?: "lounge" | "campfire" | null;
  style?: Partial<WorldAvatarStyle>;
}

export function makeWorldActivityId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeAvatarStyle(
  userId: string,
  raw: Partial<WorldAvatarStyle> | undefined,
  graduated: boolean,
): WorldAvatarStyle {
  return {
    shirtColor: raw?.shirtColor ?? getMemberAccentColor(userId),
    skinColor: raw?.skinColor ?? "#F5D0B5",
    accessory: raw?.accessory ?? (graduated ? "crown" : "none"),
  };
}

export function reconcilePresenceState(options: {
  state: Record<string, WorldPresenceMeta[]>;
  currentUserId: string;
  remoteMap: Map<string, WorldAvatarState>;
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  onActivity: (entry: WorldActivityEntry) => void;
}): string[] {
  const { state, currentUserId, remoteMap, memberById, onActivity } = options;
  const activeIds = new Set<string>([currentUserId]);

  for (const [key, metas] of Object.entries(state)) {
    activeIds.add(key);
    if (key === currentUserId) continue;
    const meta = metas[0];
    if (!meta) continue;
    const known = memberById.get(key);
    const existing = remoteMap.get(key);
    const px = typeof meta.x === "number" ? meta.x : 540;
    const py = typeof meta.y === "number" ? meta.y : 290;
    const style = normalizeAvatarStyle(
      key,
      meta.style,
      Boolean(known && known.percentComplete >= 100),
    );

    if (!existing) {
      const firstName = known?.firstName ?? meta.firstName ?? "Intern";
      remoteMap.set(key, {
        userId: key,
        fullName: known?.fullName ?? meta.fullName ?? "Intern",
        firstName,
        avatarUrl: known?.avatarUrl ?? meta.avatarUrl ?? null,
        x: px,
        y: py,
        targetX: px,
        targetY: py,
        facing: meta.facing ?? "down",
        yaw: 0,
        jumpY: 0,
        jumpVy: 0,
        sittingAtDeskUserId: meta.sittingAtDeskUserId ?? null,
        sittingSpot: meta.sittingSpot ?? null,
        chatText: null,
        chatExpiresAt: 0,
        emote: null,
        emoteExpiresAt: 0,
        isMoving: false,
        isSprinting: false,
        walkPhase: 0,
        style,
      });
      onActivity({
        id: makeWorldActivityId(),
        authorName: firstName,
        text: "arrived on the island",
        kind: "join",
        timestampMs: Date.now(),
      });
    } else if (meta.style) {
      existing.style = style;
    }
  }

  for (const id of Array.from(remoteMap.keys())) {
    if (!activeIds.has(id)) remoteMap.delete(id);
  }
  return Array.from(activeIds);
}
