"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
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

interface RealtimeChannelLike {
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

interface UseWorldRealtimeOptions {
  currentUser: WorldMemberSnapshot;
  initialPos: { x: number; y: number };
  selfStyle: WorldAvatarStyle;
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  getLocalSyncPayload: () => { coffeeCups: number };
  onRemoteCorkPost: (post: WorldCorkboardPost) => void;
  onRemoteCorkDelete: (postId: string) => void;
  onRemoteShiftUpdate: (payload: WorldShiftBroadcast) => void;
  onRemoteCoffeeBrew: (byName: string) => void;
  onRemoteWish: (byName: string) => void;
  onSyncStateReceived: (payload: { coffeeCups: number }) => void;
  onActivity: (entry: WorldActivityEntry) => void;
}

export interface WorldRealtimeApi {
  connectionState: "connecting" | "live" | "solo";
  onlineCount: number;
  onlineUserIds: string[];
  remoteAvatarsRef: React.RefObject<Map<string, WorldAvatarState>>;
  broadcastMove: (payload: Omit<WorldMovePayload, "userId">) => void;
  broadcastChat: (text: string) => void;
  broadcastEmote: (emote: WorldEmoteId) => void;
  broadcastStyle: (style: WorldAvatarStyle) => void;
  broadcastCorkPost: (post: WorldCorkboardPost) => void;
  broadcastCorkDelete: (postId: string) => void;
  broadcastShiftUpdate: (payload: WorldShiftBroadcast) => void;
  broadcastCoffeeBrew: () => void;
  broadcastWish: (fortune: string) => void;
  broadcastShopAction: (text: string) => void;
}

const CHANNEL_NAME = "ojt-world:acnh-island-v1";
const MOVE_THROTTLE_MS = 110;

export function useWorldRealtime({
  currentUser,
  initialPos,
  selfStyle,
  memberById,
  getLocalSyncPayload,
  onRemoteCorkPost,
  onRemoteCorkDelete,
  onRemoteShiftUpdate,
  onRemoteCoffeeBrew,
  onRemoteWish,
  onSyncStateReceived,
  onActivity,
}: UseWorldRealtimeOptions): WorldRealtimeApi {
  const [connectionState, setConnectionState] = useState<
    "connecting" | "live" | "solo"
  >("connecting");
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([currentUser.id]);

  const remoteAvatarsRef = useRef<Map<string, WorldAvatarState>>(new Map());
  const channelRef = useRef<RealtimeChannelLike | null>(null);
  const lastMoveSentRef = useRef(0);
  const lastMoveSigRef = useRef("");
  const styleRef = useRef(selfStyle);
  const callbacksRef = useRef({
    getLocalSyncPayload,
    onRemoteCorkPost,
    onRemoteCorkDelete,
    onRemoteShiftUpdate,
    onRemoteCoffeeBrew,
    onRemoteWish,
    onSyncStateReceived,
    onActivity,
    memberById,
  });

  useEffect(() => {
    styleRef.current = selfStyle;
  }, [selfStyle]);

  useEffect(() => {
    callbacksRef.current = {
      getLocalSyncPayload,
      onRemoteCorkPost,
      onRemoteCorkDelete,
      onRemoteShiftUpdate,
      onRemoteCoffeeBrew,
      onRemoteWish,
      onSyncStateReceived,
      onActivity,
      memberById,
    };
  }, [
    getLocalSyncPayload,
    onRemoteCorkPost,
    onRemoteCorkDelete,
    onRemoteShiftUpdate,
    onRemoteCoffeeBrew,
    onRemoteWish,
    onSyncStateReceived,
    onActivity,
    memberById,
  ]);

  useEffect(() => {
    let cancelled = false;
    let cleanupChannel: (() => void) | null = null;

    async function connect() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        if (cancelled) return;
        const supabase = createClient();
        const channel = supabase.channel(CHANNEL_NAME, {
          config: {
            presence: { key: currentUser.id },
            broadcast: { self: false },
          },
        });

        channel
          .on("presence", { event: "sync" }, () => {
            const ids = reconcilePresenceState({
              state: channel.presenceState<WorldPresenceMeta>(),
              currentUserId: currentUser.id,
              remoteMap: remoteAvatarsRef.current,
              memberById: callbacksRef.current.memberById,
              onActivity: callbacksRef.current.onActivity,
            });
            setOnlineUserIds(ids);
          })
          .on("broadcast", { event: "move" }, ({ payload }) => {
            const p = payload as Partial<WorldMovePayload> | null;
            if (!p?.userId || p.userId === currentUser.id) return;
            const target = remoteAvatarsRef.current.get(p.userId);
            if (!target) return;
            if (typeof p.x === "number") target.targetX = p.x;
            if (typeof p.y === "number") target.targetY = p.y;
            if (p.facing) target.facing = p.facing;
            target.sittingAtDeskUserId = p.sittingAtDeskUserId ?? null;
            target.sittingSpot = p.sittingSpot ?? null;
          })
          .on("broadcast", { event: "style" }, ({ payload }) => {
            const p = payload as { userId?: string; style?: WorldAvatarStyle } | null;
            if (!p?.userId || !p.style || p.userId === currentUser.id) return;
            const target = remoteAvatarsRef.current.get(p.userId);
            if (target) target.style = p.style;
          })
          .on("broadcast", { event: "chat" }, ({ payload }) => {
            const p = payload as { userId?: string; text?: string } | null;
            if (!p?.userId || !p.text || p.userId === currentUser.id) return;
            const target = remoteAvatarsRef.current.get(p.userId);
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
          })
          .on("broadcast", { event: "emote" }, ({ payload }) => {
            const p = payload as { userId?: string; emote?: WorldEmoteId } | null;
            if (!p?.userId || !p.emote || p.userId === currentUser.id) return;
            const target = remoteAvatarsRef.current.get(p.userId);
            if (!target) return;
            target.emote = p.emote;
            target.emoteExpiresAt = Date.now() + 3600;
          })
          .on("broadcast", { event: "cork_post" }, ({ payload }) => {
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
          })
          .on("broadcast", { event: "cork_delete" }, ({ payload }) => {
            const data = payload as { id?: string } | null;
            if (data?.id) callbacksRef.current.onRemoteCorkDelete(data.id);
          })
          .on("broadcast", { event: "shift_update" }, ({ payload }) => {
            const p = payload as Partial<WorldShiftBroadcast> | null;
            if (!p?.userId || p.userId === currentUser.id) return;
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
          })
          .on("broadcast", { event: "coffee" }, ({ payload }) => {
            const by = (payload as { byName?: string } | null)?.byName ?? "Teammate";
            callbacksRef.current.onRemoteCoffeeBrew(by);
            callbacksRef.current.onActivity({
              id: makeWorldActivityId(),
              authorName: by,
              text: "brewed a fresh espresso",
              kind: "coffee",
              timestampMs: Date.now(),
            });
          })
          .on("broadcast", { event: "wish" }, ({ payload }) => {
            const by = (payload as { byName?: string } | null)?.byName ?? "Teammate";
            callbacksRef.current.onRemoteWish(by);
            callbacksRef.current.onActivity({
              id: makeWorldActivityId(),
              authorName: by,
              text: "tossed a coin in the wishing pond",
              kind: "wish",
              timestampMs: Date.now(),
            });
          })
          .on("broadcast", { event: "shop" }, ({ payload }) => {
            const p = payload as { byName?: string; text?: string } | null;
            if (!p?.text) return;
            callbacksRef.current.onActivity({
              id: makeWorldActivityId(),
              authorName: p.byName ?? "Teammate",
              text: p.text.slice(0, 120),
              kind: "shop",
              timestampMs: Date.now(),
            });
          })
          .on("broadcast", { event: "sync_req" }, () => {
            const snap = callbacksRef.current.getLocalSyncPayload();
            if (snap.coffeeCups > 3) {
              void channel.send({
                type: "broadcast",
                event: "sync_res",
                payload: snap as unknown as Record<string, unknown>,
              });
            }
          })
          .on("broadcast", { event: "sync_res" }, ({ payload }) => {
            const data = payload as { coffeeCups?: number } | null;
            if (data && typeof data.coffeeCups === "number") {
              callbacksRef.current.onSyncStateReceived({
                coffeeCups: data.coffeeCups,
              });
            }
          })
          .subscribe((status) => {
            if (cancelled) return;
            if (status === "SUBSCRIBED") {
              setConnectionState("live");
              void channel.track({
                userId: currentUser.id,
                fullName: currentUser.fullName,
                firstName: currentUser.firstName,
                avatarUrl: currentUser.avatarUrl,
                x: initialPos.x,
                y: initialPos.y,
                facing: "down",
                sittingAtDeskUserId: null,
                sittingSpot: null,
                style: styleRef.current,
              });
              void channel.send({
                type: "broadcast",
                event: "sync_req",
                payload: { from: currentUser.id },
              });
            } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
              setConnectionState("solo");
            }
          });

        channelRef.current = channel as unknown as RealtimeChannelLike;
        cleanupChannel = () => {
          channelRef.current = null;
          void supabase.removeChannel(channel);
        };
      } catch {
        if (!cancelled) setConnectionState("solo");
      }
    }

    void connect();
    return () => {
      cancelled = true;
      cleanupChannel?.();
    };
  }, [
    currentUser.id,
    currentUser.fullName,
    currentUser.firstName,
    currentUser.avatarUrl,
    initialPos.x,
    initialPos.y,
  ]);

  const sendEvent = useCallback(
    (event: string, payload: Record<string, unknown>) => {
      const ch = channelRef.current;
      // Zero WebSocket egress when exploring solo (no remote peers subscribed)
      if (!ch || remoteAvatarsRef.current.size === 0) return;
      void ch.send({ type: "broadcast", event, payload });
    },
    [],
  );

  const broadcastMove = useCallback(
    (payload: Omit<WorldMovePayload, "userId">) => {
      if (remoteAvatarsRef.current.size === 0) return;
      const rx = Math.round(payload.x);
      const ry = Math.round(payload.y);
      const sig = `${rx},${ry},${payload.facing},${payload.sittingAtDeskUserId ?? ""},${payload.sittingSpot ?? ""}`;
      if (sig === lastMoveSigRef.current) return;
      const now = performance.now();
      if (now - lastMoveSentRef.current < MOVE_THROTTLE_MS) return;
      lastMoveSentRef.current = now;
      lastMoveSigRef.current = sig;
      sendEvent("move", { userId: currentUser.id, ...payload, x: rx, y: ry });
    },
    [currentUser.id, sendEvent],
  );

  return {
    connectionState,
    onlineCount: onlineUserIds.length,
    onlineUserIds,
    remoteAvatarsRef,
    broadcastMove,
    broadcastChat: useCallback(
      (text: string) => sendEvent("chat", { userId: currentUser.id, text }),
      [currentUser.id, sendEvent],
    ),
    broadcastEmote: useCallback(
      (emote: WorldEmoteId) =>
        sendEvent("emote", { userId: currentUser.id, emote }),
      [currentUser.id, sendEvent],
    ),
    broadcastStyle: useCallback(
      (style: WorldAvatarStyle) =>
        sendEvent("style", { userId: currentUser.id, style }),
      [currentUser.id, sendEvent],
    ),
    broadcastCorkPost: useCallback(
      (post: WorldCorkboardPost) =>
        sendEvent("cork_post", post as unknown as Record<string, unknown>),
      [sendEvent],
    ),
    broadcastCorkDelete: useCallback(
      (id: string) => sendEvent("cork_delete", { id }),
      [sendEvent],
    ),
    broadcastShiftUpdate: useCallback(
      (payload: WorldShiftBroadcast) =>
        sendEvent("shift_update", payload as unknown as Record<string, unknown>),
      [sendEvent],
    ),
    broadcastCoffeeBrew: useCallback(
      () => sendEvent("coffee", { byName: currentUser.firstName }),
      [currentUser.firstName, sendEvent],
    ),
    broadcastWish: useCallback(
      (fortune: string) =>
        sendEvent("wish", { byName: currentUser.firstName, fortune }),
      [currentUser.firstName, sendEvent],
    ),
    broadcastShopAction: useCallback(
      (text: string) =>
        sendEvent("shop", { byName: currentUser.firstName, text }),
      [currentUser.firstName, sendEvent],
    ),
  };
}
