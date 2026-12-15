import { getMemberAccentColor } from "@/lib/world/layout";
import type {
  WorldActivityEntry,
  WorldAvatarActivity,
  WorldAvatarState,
  WorldAvatarStyle,
  WorldMemberSnapshot,
  WorldMotorcycleModelId,
  WorldShopZoneId,
  WorldVehicleRideKind,
} from "@/lib/world/types";

export interface WorldMovePayload {
  userId: string;
  x: number;
  y: number;
  facing: WorldAvatarState["facing"];
  yaw?: number;
  vx?: number;
  vy?: number;
  jumpSeq?: number;
  jumpVy?: number;
  isSprinting?: boolean;
  sittingAtDeskUserId: string | null;
  sittingSpot: "lounge" | "campfire" | null;
  activeShopId?: WorldShopZoneId | null;
  interiorX?: number;
  interiorZ?: number;
  interiorSeated?: boolean;
  activeActivity?: WorldAvatarActivity | null;
  vehicleKind?: WorldVehicleRideKind | null;
  vehicleModel?: WorldMotorcycleModelId | null;
  vehicleLean?: number;
  vehicleSpeedNorm?: number;
  immediate?: boolean;
}

export interface WorldPresenceMeta {
  userId?: string;
  fullName?: string;
  firstName?: string;
  avatarUrl?: string | null;
  x?: number;
  y?: number;
  facing?: WorldAvatarState["facing"];
  yaw?: number;
  sittingAtDeskUserId?: string | null;
  sittingSpot?: "lounge" | "campfire" | null;
  activeShopId?: WorldShopZoneId | null;
  interiorX?: number;
  interiorZ?: number;
  interiorSeated?: boolean;
  activeActivity?: WorldAvatarActivity | null;
  vehicleKind?: WorldVehicleRideKind | null;
  vehicleModel?: WorldMotorcycleModelId | null;
  style?: Partial<WorldAvatarStyle>;
}

const VALID_SHOPS = new Set<string>(["gym", "starsbak", "jabili", "seven-evelyn"]);
const VALID_ACTIVITIES = new Set<string>(["uno", "ttt", "basketball", "boxing", "workout", "kiosk", "badminton", "pickleball", "karting"]);
const VALID_VEHICLES = new Set<string>([
  "motorcycle-scooter",
  "motorcycle-sport",
  "jeepney-passenger",
]);
const VALID_MOTO_MODELS = new Set<string>([
  "pcx",
  "aerox",
  "click160",
  "nmax",
  "sportsbike",
  "tricycle",
]);

function parseShopId(val: unknown): WorldShopZoneId | null {
  return typeof val === "string" && VALID_SHOPS.has(val)
    ? (val as WorldShopZoneId)
    : null;
}

function parseActivity(val: unknown): WorldAvatarActivity | null {
  return typeof val === "string" && VALID_ACTIVITIES.has(val)
    ? (val as WorldAvatarActivity)
    : null;
}

/** Deterministic lateral doorway offset so teammates entering the same shop stand side-by-side. */
export function computeShopSpawnOffset(userId: string): number {
  let h = 0;
  for (let i = 0; i < userId.length; i += 1) {
    h = (h * 31 + userId.charCodeAt(i)) | 0;
  }
  const slots = [-0.92, -0.46, 0, 0.46, 0.92] as const;
  return slots[Math.abs(h) % slots.length] ?? 0;
}

function parseVehicleKind(val: unknown): WorldVehicleRideKind | null {
  return typeof val === "string" && VALID_VEHICLES.has(val)
    ? (val as WorldVehicleRideKind)
    : null;
}

function parseMotoModel(val: unknown): WorldMotorcycleModelId | null {
  return typeof val === "string" && VALID_MOTO_MODELS.has(val)
    ? (val as WorldMotorcycleModelId)
    : null;
}

function facingToYaw(facing: WorldAvatarState["facing"] | undefined): number {
  if (facing === "up") return Math.PI;
  if (facing === "left") return -Math.PI * 0.5;
  if (facing === "right") return Math.PI * 0.5;
  return 0;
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
    ...raw,
    shirtColor: raw?.shirtColor ?? getMemberAccentColor(userId),
    skinColor: raw?.skinColor ?? "#F5D0B5",
    accessory: raw?.accessory ?? (graduated ? "crown" : "none"),
  };
}

export function applyRemoteMovePayload(
  target: WorldAvatarState,
  payload: Partial<WorldMovePayload>,
  nowMs: number,
): { triggeredJump: boolean; snapped: boolean } {
  const prevShop = target.activeShopId;
  const nextShop =
    payload.activeShopId !== undefined ? parseShopId(payload.activeShopId) : prevShop;
  const shopChanged = nextShop !== prevShop;
  target.activeShopId = nextShop;

  let snapped = false;
  if (typeof payload.x === "number" && Number.isFinite(payload.x)) {
    const dist = Math.hypot(payload.x - target.x, (payload.y ?? target.y) - target.y);
    target.targetX = payload.x;
    if (dist > 280 || shopChanged) {
      target.x = payload.x;
      snapped = true;
    }
  }
  if (typeof payload.y === "number" && Number.isFinite(payload.y)) {
    target.targetY = payload.y;
    if (snapped) {
      target.y = payload.y;
    }
  }

  if (typeof payload.interiorX === "number" && Number.isFinite(payload.interiorX)) {
    const iDist = Math.hypot(
      payload.interiorX - target.interiorX,
      (payload.interiorZ ?? target.interiorZ) - target.interiorZ,
    );
    target.targetInteriorX = payload.interiorX;
    if (shopChanged || iDist > 5.0) {
      target.interiorX = payload.interiorX;
    }
  } else if (shopChanged && nextShop) {
    const off = computeShopSpawnOffset(target.userId);
    target.interiorX = off;
    target.targetInteriorX = off;
  }
  if (typeof payload.interiorZ === "number" && Number.isFinite(payload.interiorZ)) {
    target.targetInteriorZ = payload.interiorZ;
    if (shopChanged || Math.abs(payload.interiorZ - target.interiorZ) > 5.0) {
      target.interiorZ = payload.interiorZ;
    }
  } else if (shopChanged && nextShop) {
    target.interiorZ = 4.85;
    target.targetInteriorZ = 4.85;
  }
  if (typeof payload.interiorSeated === "boolean") {
    target.interiorSeated = payload.interiorSeated;
  } else if (shopChanged) {
    target.interiorSeated = false;
  }
  if (payload.activeActivity !== undefined) {
    target.activeActivity = parseActivity(payload.activeActivity);
  }

  if (payload.facing) target.facing = payload.facing;
  if (typeof payload.yaw === "number" && Number.isFinite(payload.yaw)) {
    target.targetYaw = payload.yaw;
    if (shopChanged || snapped) target.yaw = payload.yaw;
  } else if (payload.facing) {
    target.targetYaw = facingToYaw(payload.facing);
  }

  target.vx = typeof payload.vx === "number" && Number.isFinite(payload.vx) ? payload.vx : 0;
  target.vy = typeof payload.vy === "number" && Number.isFinite(payload.vy) ? payload.vy : 0;
  target.isSprinting = Boolean(payload.isSprinting);
  target.sittingAtDeskUserId = payload.sittingAtDeskUserId ?? null;
  target.sittingSpot = payload.sittingSpot ?? null;

  if (payload.vehicleKind !== undefined) {
    target.vehicleKind = parseVehicleKind(payload.vehicleKind);
  }
  if (payload.vehicleModel !== undefined) {
    target.vehicleModel = parseMotoModel(payload.vehicleModel);
  }
  if (typeof payload.vehicleLean === "number" && Number.isFinite(payload.vehicleLean)) {
    target.vehicleLean = Math.max(-0.55, Math.min(0.55, payload.vehicleLean));
  } else if (!target.vehicleKind) {
    target.vehicleLean = 0;
  }
  if (
    typeof payload.vehicleSpeedNorm === "number" &&
    Number.isFinite(payload.vehicleSpeedNorm)
  ) {
    target.vehicleSpeedNorm = Math.max(0, Math.min(1, payload.vehicleSpeedNorm));
  } else if (!target.vehicleKind) {
    target.vehicleSpeedNorm = 0;
  }

  let triggeredJump = false;
  if (
    typeof payload.jumpSeq === "number" &&
    Number.isFinite(payload.jumpSeq) &&
    payload.jumpSeq > target.jumpSeq
  ) {
    target.jumpSeq = payload.jumpSeq;
    const impulse =
      typeof payload.jumpVy === "number" && Number.isFinite(payload.jumpVy)
        ? Math.max(2.0, Math.min(8.5, payload.jumpVy))
        : 5.6;
    target.jumpVy = impulse;
    if (target.jumpY < 0.02) target.jumpY = 0.02;
    triggeredJump = true;
  }

  target.lastNetMs = nowMs;
  return { triggeredJump, snapped };
}

/**
 * Bootstraps a missing remote peer when a broadcast `move` / `peer_state` arrives before `presence:sync`
 * so teammates entering a shop or joining mid-session never get dropped.
 */
export function createRemoteAvatarFromMove(
  userId: string,
  payload: Partial<WorldMovePayload> & { style?: Partial<WorldAvatarStyle> },
  memberById: ReadonlyMap<string, WorldMemberSnapshot>,
  nowMs: number,
): WorldAvatarState {
  const known = memberById.get(userId);
  const px = typeof payload.x === "number" && Number.isFinite(payload.x) ? payload.x : 1576;
  const py = typeof payload.y === "number" && Number.isFinite(payload.y) ? payload.y : 532;
  const ix =
    typeof payload.interiorX === "number" && Number.isFinite(payload.interiorX)
      ? payload.interiorX
      : computeShopSpawnOffset(userId);
  const iz =
    typeof payload.interiorZ === "number" && Number.isFinite(payload.interiorZ)
      ? payload.interiorZ
      : 4.85;
  const yaw =
    typeof payload.yaw === "number" && Number.isFinite(payload.yaw)
      ? payload.yaw
      : facingToYaw(payload.facing);
  const style = normalizeAvatarStyle(
    userId,
    payload.style ?? known?.worldStyle ?? undefined,
    Boolean(known && known.percentComplete >= 100),
  );
  const avatar: WorldAvatarState = {
    userId,
    fullName: known?.fullName ?? "Intern",
    firstName: known?.firstName ?? "Intern",
    avatarUrl: known?.avatarUrl ?? null,
    x: px,
    y: py,
    targetX: px,
    targetY: py,
    vx: 0,
    vy: 0,
    lastNetMs: nowMs,
    facing: payload.facing ?? "down",
    yaw,
    targetYaw: yaw,
    jumpY: 0,
    jumpVy: 0,
    jumpSeq: 0,
    landingSquash: 0,
    sittingAtDeskUserId: payload.sittingAtDeskUserId ?? null,
    sittingSpot: payload.sittingSpot ?? null,
    activeShopId: parseShopId(payload.activeShopId),
    interiorX: ix,
    interiorZ: iz,
    targetInteriorX: ix,
    targetInteriorZ: iz,
    interiorSeated: Boolean(payload.interiorSeated),
    activeActivity: parseActivity(payload.activeActivity),
    vehicleKind: parseVehicleKind(payload.vehicleKind),
    vehicleModel: parseMotoModel(payload.vehicleModel),
    vehicleLean: 0,
    vehicleSpeedNorm: 0,
    chatText: null,
    chatExpiresAt: 0,
    emote: null,
    emoteExpiresAt: 0,
    isMoving: false,
    isSprinting: Boolean(payload.isSprinting),
    walkPhase: 0,
    style,
  };
  applyRemoteMovePayload(avatar, payload, nowMs);
  return avatar;
}

export function reconcilePresenceState(options: {
  state: Record<string, WorldPresenceMeta[]>;
  currentUserId: string;
  remoteMap: Map<string, WorldAvatarState>;
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  onActivity: (entry: WorldActivityEntry) => void;
  nowMs?: number;
}): { onlineIds: string[]; joinedIds: string[]; shopChanged: boolean } {
  const { state, currentUserId, remoteMap, memberById, onActivity } = options;
  const nowMs = options.nowMs ?? (typeof performance !== "undefined" ? performance.now() : 0);
  const activeIds = new Set<string>([currentUserId]);
  const joinedIds: string[] = [];
  let shopChanged = false;

  for (const [key, metas] of Object.entries(state)) {
    activeIds.add(key);
    if (key === currentUserId) continue;
    // Prefer the freshest presence entry if a user has multiple tabs open.
    const meta = metas[metas.length - 1] ?? metas[0];
    if (!meta) continue;
    const known = memberById.get(key);
    const existing = remoteMap.get(key);
    const px = typeof meta.x === "number" ? meta.x : 1576;
    const py = typeof meta.y === "number" ? meta.y : 532;
    const style = normalizeAvatarStyle(
      key,
      meta.style,
      Boolean(known && known.percentComplete >= 100),
    );
    const initYaw =
      typeof meta.yaw === "number" ? meta.yaw : facingToYaw(meta.facing);
    const metaShop = parseShopId(meta.activeShopId);

    if (!existing) {
      const firstName = known?.firstName ?? meta.firstName ?? "Intern";
      const ix =
        typeof meta.interiorX === "number"
          ? meta.interiorX
          : computeShopSpawnOffset(key);
      const iz = typeof meta.interiorZ === "number" ? meta.interiorZ : 4.85;
      remoteMap.set(key, {
        userId: key,
        fullName: known?.fullName ?? meta.fullName ?? "Intern",
        firstName,
        avatarUrl: known?.avatarUrl ?? meta.avatarUrl ?? null,
        x: px,
        y: py,
        targetX: px,
        targetY: py,
        vx: 0,
        vy: 0,
        lastNetMs: 0,
        facing: meta.facing ?? "down",
        yaw: initYaw,
        targetYaw: initYaw,
        jumpY: 0,
        jumpVy: 0,
        jumpSeq: 0,
        landingSquash: 0,
        sittingAtDeskUserId: meta.sittingAtDeskUserId ?? null,
        sittingSpot: meta.sittingSpot ?? null,
        activeShopId: metaShop,
        interiorX: ix,
        interiorZ: iz,
        targetInteriorX: ix,
        targetInteriorZ: iz,
        interiorSeated: Boolean(meta.interiorSeated),
        activeActivity: parseActivity(meta.activeActivity),
        vehicleKind: parseVehicleKind(meta.vehicleKind),
        vehicleModel: parseMotoModel(meta.vehicleModel),
        vehicleLean: 0,
        vehicleSpeedNorm: 0,
        chatText: null,
        chatExpiresAt: 0,
        emote: null,
        emoteExpiresAt: 0,
        isMoving: false,
        isSprinting: false,
        walkPhase: 0,
        style,
      });
      joinedIds.push(key);
      if (metaShop) shopChanged = true;
      onActivity({
        id: makeWorldActivityId(),
        authorName: firstName,
        text: "arrived on the island",
        kind: "join",
        timestampMs: Date.now(),
      });
    } else {
      if (meta.style) existing.style = style;
      // Reconcile shop realm & coordinates from Presence when no fresher broadcast move arrived
      const netAgeMs = existing.lastNetMs > 0 ? Math.max(0, nowMs - existing.lastNetMs) : 99999;
      if (meta.activeShopId !== undefined && metaShop !== existing.activeShopId && netAgeMs > 450) {
        existing.activeShopId = metaShop;
        shopChanged = true;
        if (metaShop) {
          const ix = typeof meta.interiorX === "number" ? meta.interiorX : computeShopSpawnOffset(key);
          const iz = typeof meta.interiorZ === "number" ? meta.interiorZ : 4.85;
          existing.interiorX = ix;
          existing.targetInteriorX = ix;
          existing.interiorZ = iz;
          existing.targetInteriorZ = iz;
          existing.interiorSeated = Boolean(meta.interiorSeated);
        } else {
          existing.x = px;
          existing.targetX = px;
          existing.y = py;
          existing.targetY = py;
          existing.interiorSeated = false;
        }
        if (meta.activeActivity !== undefined) {
          existing.activeActivity = parseActivity(meta.activeActivity);
        }
        existing.yaw = initYaw;
        existing.targetYaw = initYaw;
      } else if (netAgeMs > 2500) {
        if (metaShop && typeof meta.interiorX === "number" && typeof meta.interiorZ === "number") {
          existing.targetInteriorX = meta.interiorX;
          existing.targetInteriorZ = meta.interiorZ;
          existing.interiorSeated = Boolean(meta.interiorSeated);
        }
        if (meta.activeActivity !== undefined) {
          existing.activeActivity = parseActivity(meta.activeActivity);
        }
      }
    }
  }

  for (const id of Array.from(remoteMap.keys())) {
    if (!activeIds.has(id)) {
      if (remoteMap.get(id)?.activeShopId) shopChanged = true;
      remoteMap.delete(id);
    }
  }
  return { onlineIds: Array.from(activeIds), joinedIds, shopChanged };
}
