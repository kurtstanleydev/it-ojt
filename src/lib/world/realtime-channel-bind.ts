import {
  applyRemoteMovePayload,
  createRemoteAvatarFromMove,
  makeWorldActivityId,
  reconcilePresenceState,
  type WorldMovePayload,
  type WorldPresenceMeta,
} from "@/lib/world/realtime-helpers";
import type {
  WorldActivityEntry,
  WorldAvatarState,
  WorldAvatarStyle,
  WorldCorkboardPost,
  WorldEmoteId,
  WorldMemberSnapshot,
} from "@/lib/world/types";

export interface WorldShiftBroadcast {
  userId: string;
  authorName: string;
  timeIn: string | null;
  timeOut: string | null;
  breakMinutes: number;
  renderedHours: number;
  summary: string;
  actionLabel: string;
}

export type WorldSelfLiveSnapshot = Omit<WorldMovePayload, "userId"> & {
  style: WorldAvatarStyle;
};

export type WorldCustomEventHandler = (payload: Record<string, unknown>) => void;

export interface RealtimeChannelLike {
  on: (...args: never[]) => RealtimeChannelLike;
  subscribe: (cb: (status: string) => void) => RealtimeChannelLike;
  track: (payload: Record<string, unknown>) => Promise<unknown>;
  send: (payload: {
    type: "broadcast";
    event: string;
    payload: Record<string, unknown>;
  }) => Promise<unknown>;
  presenceState: <T = WorldPresenceMeta>() => Record<string, T[]>;
}

export interface WorldChannelCallbacks {
  getLocalSyncPayload: () => { coffeeCups: number };
  getSelfLiveSnapshot?: () => WorldSelfLiveSnapshot | null;
  onRemoteCorkPost: (post: WorldCorkboardPost) => void;
  onRemoteCorkDelete: (postId: string) => void;
  onRemoteShiftUpdate: (payload: WorldShiftBroadcast) => void;
  onRemoteCoffeeBrew: (byName: string) => void;
  onRemoteWish: (byName: string) => void;
  onSyncStateReceived: (payload: { coffeeCups: number }) => void;
  onActivity: (entry: WorldActivityEntry) => void;
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
}

export function quantizeMovePayload(
  userId: string,
  payload: Omit<WorldMovePayload, "userId">,
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    userId,
    x: Math.round(payload.x),
    y: Math.round(payload.y),
    facing: payload.facing,
    sittingAtDeskUserId: payload.sittingAtDeskUserId,
    sittingSpot: payload.sittingSpot,
  };
  if (typeof payload.yaw === "number") out.yaw = Math.round(payload.yaw * 100) / 100;
  if (typeof payload.vx === "number" && Math.abs(payload.vx) > 0.5) out.vx = Math.round(payload.vx);
  if (typeof payload.vy === "number" && Math.abs(payload.vy) > 0.5) out.vy = Math.round(payload.vy);
  if (payload.isSprinting) out.isSprinting = true;
  if (typeof payload.jumpSeq === "number" && payload.jumpSeq > 0) {
    out.jumpSeq = payload.jumpSeq;
    if (typeof payload.jumpVy === "number") out.jumpVy = Math.round(payload.jumpVy * 10) / 10;
  }
  if (payload.activeShopId) {
    out.activeShopId = payload.activeShopId;
    if (typeof payload.interiorX === "number") out.interiorX = Math.round(payload.interiorX * 100) / 100;
    if (typeof payload.interiorZ === "number") out.interiorZ = Math.round(payload.interiorZ * 100) / 100;
    if (payload.interiorSeated) out.interiorSeated = true;
  } else {
    out.activeShopId = null;
  }
  out.activeActivity = payload.activeActivity ?? null;
  if (payload.vehicleKind) {
    out.vehicleKind = payload.vehicleKind;
    if (payload.vehicleModel) out.vehicleModel = payload.vehicleModel;
    if (typeof payload.vehicleLean === "number") out.vehicleLean = Math.round(payload.vehicleLean * 100) / 100;
    if (typeof payload.vehicleSpeedNorm === "number") {
      out.vehicleSpeedNorm = Math.round(payload.vehicleSpeedNorm * 100) / 100;
    }
  } else {
    out.vehicleKind = null;
  }
  return out;
}

export function attachWorldChannelListeners(options: {
  channel: RealtimeChannelLike;
  currentUserId: string;
  remoteMap: Map<string, WorldAvatarState>;
  callbacksRef: { current: WorldChannelCallbacks };
  customListenersRef: { current: Map<string, Set<WorldCustomEventHandler>> };
  setOnlineUserIds: (ids: string[]) => void;
  onPeerRosterMutated?: () => void;
  schedulePeerStateReply: () => void;
}): void {
  const {
    channel,
    currentUserId,
    remoteMap,
    callbacksRef,
    customListenersRef,
    setOnlineUserIds,
    onPeerRosterMutated,
    schedulePeerStateReply,
  } = options;

  const on = channel.on.bind(channel) as unknown as (
    type: string,
    filter: Record<string, string>,
    cb: (msg: { payload?: unknown }) => void,
  ) => void;

  const syncOnlineFromMap = () => {
    setOnlineUserIds([currentUserId, ...Array.from(remoteMap.keys())]);
    onPeerRosterMutated?.();
  };

  on("presence", { event: "sync" }, () => {
    const { onlineIds, joinedIds, shopChanged } = reconcilePresenceState({
      state: channel.presenceState<WorldPresenceMeta>(),
      currentUserId,
      remoteMap,
      memberById: callbacksRef.current.memberById,
      onActivity: callbacksRef.current.onActivity,
    });
    setOnlineUserIds(onlineIds);
    if (shopChanged || joinedIds.length > 0) onPeerRosterMutated?.();
    if (joinedIds.length > 0) schedulePeerStateReply();
  });

  on("broadcast", { event: "move" }, ({ payload }) => {
    const p = payload as Partial<WorldMovePayload> | null;
    if (!p?.userId || p.userId === currentUserId) return;
    const nowMs = performance.now();
    let target = remoteMap.get(p.userId);
    if (!target) {
      target = createRemoteAvatarFromMove(p.userId, p, callbacksRef.current.memberById, nowMs);
      remoteMap.set(p.userId, target);
      syncOnlineFromMap();
      return;
    }
    const prevShop = target.activeShopId;
    applyRemoteMovePayload(target, p, nowMs);
    if (target.activeShopId !== prevShop) onPeerRosterMutated?.();
  });

  on("broadcast", { event: "peer_state" }, ({ payload }) => {
    const p = payload as (Partial<WorldMovePayload> & { style?: WorldAvatarStyle }) | null;
    if (!p?.userId || p.userId === currentUserId) return;
    const nowMs = performance.now();
    let target = remoteMap.get(p.userId);
    if (!target) {
      target = createRemoteAvatarFromMove(p.userId, p, callbacksRef.current.memberById, nowMs);
      remoteMap.set(p.userId, target);
      syncOnlineFromMap();
      return;
    }
    const prevShop = target.activeShopId;
    applyRemoteMovePayload(target, p, nowMs);
    if (p.style) target.style = p.style;
    if (target.activeShopId !== prevShop) onPeerRosterMutated?.();
  });

  on("broadcast", { event: "style" }, ({ payload }) => {
    const p = payload as { userId?: string; style?: WorldAvatarStyle } | null;
    if (!p?.userId || !p.style || p.userId === currentUserId) return;
    const target = remoteMap.get(p.userId);
    if (target) target.style = p.style;
  });

  on("broadcast", { event: "chat" }, ({ payload }) => {
    const p = payload as { userId?: string; text?: string } | null;
    if (!p?.userId || !p.text || p.userId === currentUserId) return;
    const target = remoteMap.get(p.userId);
    if (!target) return;
    const cleaned = p.text.slice(0, 120);
    target.chatText = cleaned;
    target.chatExpiresAt = Date.now() + 6500;
    callbacksRef.current.onActivity({
      id: makeWorldActivityId(),
      authorName: target.firstName,
      text: cleaned,
      kind: "chat",
      timestampMs: Date.now(),
    });
  });

  on("broadcast", { event: "emote" }, ({ payload }) => {
    const p = payload as { userId?: string; emote?: WorldEmoteId } | null;
    if (!p?.userId || !p.emote || p.userId === currentUserId) return;
    const target = remoteMap.get(p.userId);
    if (!target) return;
    target.emote = p.emote;
    target.emoteExpiresAt = Date.now() + 3600;
  });

  on("broadcast", { event: "cork_post" }, ({ payload }) => {
    const post = payload as Partial<WorldCorkboardPost> | null;
    if (!post?.id || !post.body || !post.authorId) return;
    const clean: WorldCorkboardPost = {
      id: post.id,
      authorId: post.authorId,
      authorName: post.authorName ?? "Intern",
      body: post.body.slice(0, 280),
      postedAt: post.postedAt ?? new Date().toISOString(),
    };
    callbacksRef.current.onRemoteCorkPost(clean);
    callbacksRef.current.onActivity({
      id: makeWorldActivityId(),
      authorName: clean.authorName,
      text: `posted "${clean.body.slice(0, 42)}"`,
      kind: "note",
      timestampMs: Date.now(),
    });
  });

  on("broadcast", { event: "cork_delete" }, ({ payload }) => {
    const data = payload as { id?: string } | null;
    if (data?.id) callbacksRef.current.onRemoteCorkDelete(data.id);
  });

  on("broadcast", { event: "shift_update" }, ({ payload }) => {
    const p = payload as Partial<WorldShiftBroadcast> | null;
    if (!p?.userId || p.userId === currentUserId) return;
    const clean: WorldShiftBroadcast = {
      userId: p.userId,
      authorName: p.authorName ?? "Teammate",
      timeIn: typeof p.timeIn === "string" ? p.timeIn : null,
      timeOut: typeof p.timeOut === "string" ? p.timeOut : null,
      breakMinutes: typeof p.breakMinutes === "number" ? p.breakMinutes : 60,
      renderedHours: typeof p.renderedHours === "number" ? p.renderedHours : 0,
      summary: typeof p.summary === "string" ? p.summary.slice(0, 500) : "",
      actionLabel: typeof p.actionLabel === "string" ? p.actionLabel.slice(0, 80) : "updated shift log",
    };
    callbacksRef.current.onRemoteShiftUpdate(clean);
    callbacksRef.current.onActivity({
      id: makeWorldActivityId(),
      authorName: clean.authorName,
      text: clean.actionLabel,
      kind: "note",
      timestampMs: Date.now(),
    });
  });

  on("broadcast", { event: "coffee" }, ({ payload }) => {
    const by = (payload as { byName?: string } | null)?.byName ?? "Teammate";
    callbacksRef.current.onRemoteCoffeeBrew(by);
    callbacksRef.current.onActivity({
      id: makeWorldActivityId(),
      authorName: by,
      text: "brewed a fresh espresso",
      kind: "coffee",
      timestampMs: Date.now(),
    });
  });

  on("broadcast", { event: "wish" }, ({ payload }) => {
    const by = (payload as { byName?: string } | null)?.byName ?? "Teammate";
    callbacksRef.current.onRemoteWish(by);
    callbacksRef.current.onActivity({
      id: makeWorldActivityId(),
      authorName: by,
      text: "tossed a coin in the wishing pond",
      kind: "wish",
      timestampMs: Date.now(),
    });
  });

  on("broadcast", { event: "shop" }, ({ payload }) => {
    const p = payload as { byName?: string; text?: string } | null;
    if (!p?.text) return;
    callbacksRef.current.onActivity({
      id: makeWorldActivityId(),
      authorName: p.byName ?? "Teammate",
      text: p.text.slice(0, 120),
      kind: "shop",
      timestampMs: Date.now(),
    });
  });

  on("broadcast", { event: "world_game" }, ({ payload }) => {
    const msg = payload as { topic?: string; data?: Record<string, unknown> } | null;
    if (!msg?.topic || !msg.data) return;
    const handlers = customListenersRef.current.get(msg.topic);
    if (!handlers || handlers.size === 0) return;
    for (const handler of handlers) handler(msg.data);
  });

  on("broadcast", { event: "sync_req" }, () => {
    const snap = callbacksRef.current.getLocalSyncPayload();
    if (snap.coffeeCups > 3) {
      void channel.send({
        type: "broadcast",
        event: "sync_res",
        payload: snap as unknown as Record<string, unknown>,
      });
    }
    schedulePeerStateReply();
  });

  on("broadcast", { event: "sync_res" }, ({ payload }) => {
    const data = payload as { coffeeCups?: number } | null;
    if (data && typeof data.coffeeCups === "number") {
      callbacksRef.current.onSyncStateReceived({ coffeeCups: data.coffeeCups });
    }
  });
}
