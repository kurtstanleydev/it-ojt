"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { reportLocalWorldPresence } from "@/lib/presence/workspace-presence";
import {
  attachWorldChannelListeners,
  quantizeMovePayload,
  type RealtimeChannelLike,
  type WorldChannelCallbacks,
  type WorldCustomEventHandler,
  type WorldSelfLiveSnapshot,
  type WorldShiftBroadcast,
} from "@/lib/world/realtime-channel-bind";
import type { WorldMovePayload } from "@/lib/world/realtime-helpers";
import type {
  WorldActivityEntry,
  WorldAvatarState,
  WorldAvatarStyle,
  WorldCorkboardPost,
  WorldEmoteId,
  WorldMemberSnapshot,
} from "@/lib/world/types";

export type { WorldCustomEventHandler, WorldSelfLiveSnapshot, WorldShiftBroadcast };

interface UseWorldRealtimeOptions {
  currentUser: WorldMemberSnapshot;
  initialPos: { x: number; y: number };
  selfStyle: WorldAvatarStyle;
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  getLocalSyncPayload: () => { coffeeCups: number };
  getSelfLiveSnapshot?: () => WorldSelfLiveSnapshot | null;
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
  shopPeersVersion: number;
  remoteAvatarsRef: React.RefObject<Map<string, WorldAvatarState>>;
  requestPeerSync: () => void;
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
  sendWorldEvent: (event: string, payload: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (event: string, handler: WorldCustomEventHandler) => () => void;
}

const CHANNEL_NAME = "ojt-world:acnh-island-v1";
const MOVE_THROTTLE_MS = 65;
const TRACK_REFRESH_MIN_MS = 3_500;
const PRESENCE_HEARTBEAT_MS = 20_000;
const RECONNECT_DELAYS_MS = [1800, 3500, 7000, 12_000, 20_000] as const;

export function useWorldRealtime({
  currentUser,
  initialPos,
  selfStyle,
  memberById,
  getLocalSyncPayload,
  getSelfLiveSnapshot,
  onRemoteCorkPost,
  onRemoteCorkDelete,
  onRemoteShiftUpdate,
  onRemoteCoffeeBrew,
  onRemoteWish,
  onSyncStateReceived,
  onActivity,
}: UseWorldRealtimeOptions): WorldRealtimeApi {
  const [connectionState, setConnectionState] = useState<"connecting" | "live" | "solo">("connecting");
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([currentUser.id]);
  const [shopPeersVersion, setShopPeersVersion] = useState(0);

  const remoteAvatarsRef = useRef<Map<string, WorldAvatarState>>(new Map());
  const channelRef = useRef<RealtimeChannelLike | null>(null);
  const lastMoveSentRef = useRef(0);
  const lastMoveSigRef = useRef("");
  const lastTrackMsRef = useRef(0);
  const lastTrackedShopRef = useRef<string | null>(null);
  const lastTrackedActRef = useRef<string | null>(null);
  const initialPosRef = useRef(initialPos);
  const styleRef = useRef(selfStyle);
  const userInfoRef = useRef({
    fullName: currentUser.fullName,
    firstName: currentUser.firstName,
    avatarUrl: currentUser.avatarUrl,
  });
  const customListenersRef = useRef<Map<string, Set<WorldCustomEventHandler>>>(new Map());
  const callbacksRef = useRef<WorldChannelCallbacks>({
    getLocalSyncPayload,
    getSelfLiveSnapshot,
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
    userInfoRef.current = {
      fullName: currentUser.fullName,
      firstName: currentUser.firstName,
      avatarUrl: currentUser.avatarUrl,
    };
  }, [currentUser.fullName, currentUser.firstName, currentUser.avatarUrl]);

  useEffect(() => {
    callbacksRef.current = {
      getLocalSyncPayload,
      getSelfLiveSnapshot,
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
    getSelfLiveSnapshot,
    onRemoteCorkPost,
    onRemoteCorkDelete,
    onRemoteShiftUpdate,
    onRemoteCoffeeBrew,
    onRemoteWish,
    onSyncStateReceived,
    onActivity,
    memberById,
  ]);

  const buildTrackPayload = useCallback((): Record<string, unknown> => {
    const live = callbacksRef.current.getSelfLiveSnapshot?.();
    const info = userInfoRef.current;
    return {
      userId: currentUser.id,
      fullName: info.fullName,
      firstName: info.firstName,
      avatarUrl: info.avatarUrl,
      x: Math.round(live?.x ?? initialPosRef.current.x),
      y: Math.round(live?.y ?? initialPosRef.current.y),
      facing: live?.facing ?? "down",
      yaw: typeof live?.yaw === "number" ? Math.round(live.yaw * 100) / 100 : 0,
      sittingAtDeskUserId: live?.sittingAtDeskUserId ?? null,
      sittingSpot: live?.sittingSpot ?? null,
      activeShopId: live?.activeShopId ?? null,
      interiorX: live?.interiorX ?? 0,
      interiorZ: live?.interiorZ ?? 4.85,
      interiorSeated: Boolean(live?.interiorSeated),
      activeActivity: live?.activeActivity ?? null,
      vehicleKind: live?.vehicleKind ?? null,
      vehicleModel: live?.vehicleModel ?? null,
      style: live?.style ?? styleRef.current,
    };
  }, [currentUser.id]);

  useEffect(() => {
    let cancelled = false;
    let cleanupChannel: (() => void) | null = null;
    let reconnectTimer: number | null = null;
    let syncReplyTimer: number | null = null;
    let attempt = 0;
    let activeGen = 0;
    let lastVisibilitySyncMs = 0;

    function clearTimers() {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (syncReplyTimer !== null) {
        window.clearTimeout(syncReplyTimer);
        syncReplyTimer = null;
      }
    }

    async function connect() {
      const gen = ++activeGen;
      clearTimers();
      cleanupChannel?.();
      cleanupChannel = null;

      try {
        const { createClient } = await import("@/lib/supabase/client");
        if (cancelled || gen !== activeGen) return;
        const supabase = createClient();
        const channel = supabase.channel(CHANNEL_NAME, {
          config: {
            presence: { key: currentUser.id },
            broadcast: { self: false },
          },
        });

        const schedulePeerStateReply = () => {
          if (syncReplyTimer !== null) return;
          const jitter = 50 + Math.floor(Math.random() * 200);
          syncReplyTimer = window.setTimeout(() => {
            syncReplyTimer = null;
            if (cancelled || gen !== activeGen) return;
            const live = callbacksRef.current.getSelfLiveSnapshot?.();
            if (!live) return;
            void channel.send({
              type: "broadcast",
              event: "peer_state",
              payload: {
                ...quantizeMovePayload(currentUser.id, live),
                style: live.style,
              },
            });
          }, jitter);
        };

        attachWorldChannelListeners({
          channel: channel as unknown as RealtimeChannelLike,
          currentUserId: currentUser.id,
          remoteMap: remoteAvatarsRef.current,
          callbacksRef,
          customListenersRef,
          setOnlineUserIds,
          onPeerRosterMutated: () => setShopPeersVersion((v) => v + 1),
          schedulePeerStateReply,
        });

        channel.subscribe((status) => {
          if (cancelled || gen !== activeGen) return;
          if (status === "SUBSCRIBED") {
            attempt = 0;
            setConnectionState("live");
            lastTrackMsRef.current = performance.now();
            void channel.track(buildTrackPayload());
            void channel.send({
              type: "broadcast",
              event: "sync_req",
              payload: { from: currentUser.id },
            });
          } else if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            setConnectionState("solo");
            const delay = RECONNECT_DELAYS_MS[attempt];
            if (delay !== undefined && reconnectTimer === null) {
              attempt += 1;
              reconnectTimer = window.setTimeout(() => {
                reconnectTimer = null;
                if (!cancelled && gen === activeGen) void connect();
              }, delay);
            } else if (delay === undefined) {
              // Retries exhausted: release dead channel so the window "online" event can reconnect cleanly.
              cleanupChannel?.();
              cleanupChannel = null;
            }
          }
        });

        channelRef.current = channel as unknown as RealtimeChannelLike;
        cleanupChannel = () => {
          if (channelRef.current === (channel as unknown as RealtimeChannelLike)) {
            channelRef.current = null;
          }
          void supabase.removeChannel(channel);
        };
      } catch {
        if (!cancelled && gen === activeGen) setConnectionState("solo");
      }
    }

    const handleOnline = () => {
      if (!cancelled && !channelRef.current) {
        attempt = 0;
        void connect();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && channelRef.current) {
        const now = performance.now();
        if (now - lastVisibilitySyncMs < 5_000) return;
        lastVisibilitySyncMs = now;
        void channelRef.current.track(buildTrackPayload());
        void channelRef.current.send({
          type: "broadcast",
          event: "sync_req",
          payload: { from: currentUser.id },
        });
      }
    };

    const heartbeatId = window.setInterval(() => {
      if (document.visibilityState === "visible" && channelRef.current) {
        lastTrackMsRef.current = performance.now();
        void channelRef.current.track(buildTrackPayload());
      }
    }, PRESENCE_HEARTBEAT_MS);

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibility);
    void connect();

    return () => {
      cancelled = true;
      window.clearInterval(heartbeatId);
      clearTimers();
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibility);
      reportLocalWorldPresence(null);
      cleanupChannel?.();
    };
  }, [currentUser.id, buildTrackPayload]);

  const sendEvent = useCallback(
    (event: string, payload: Record<string, unknown>, allowSolo = false) => {
      const ch = channelRef.current;
      if (!ch) return;
      if (!allowSolo && remoteAvatarsRef.current.size === 0) return;
      void ch.send({ type: "broadcast", event, payload });
    },
    [],
  );

  const broadcastMove = useCallback(
    (payload: Omit<WorldMovePayload, "userId">) => {
      const now = performance.now();
      const shopKey = payload.activeShopId ?? "";
      const actKey = payload.activeActivity ?? "";
      reportLocalWorldPresence({
        shopId: payload.activeShopId,
        activity: payload.activeActivity,
        vehicleKind: payload.vehicleKind,
      });
      if (
        channelRef.current &&
        (shopKey !== lastTrackedShopRef.current ||
          actKey !== lastTrackedActRef.current ||
          (payload.immediate && now - lastTrackMsRef.current > TRACK_REFRESH_MIN_MS))
      ) {
        lastTrackedShopRef.current = shopKey;
        lastTrackedActRef.current = actKey;
        lastTrackMsRef.current = now;
        void channelRef.current.track(buildTrackPayload());
      }

      if (!payload.immediate && remoteAvatarsRef.current.size === 0) return;

      const rx = Math.round(payload.x);
      const ry = Math.round(payload.y);
      const ix = payload.activeShopId ? Math.round((payload.interiorX ?? 0) * 20) : 0;
      const iz = payload.activeShopId ? Math.round((payload.interiorZ ?? 0) * 20) : 0;
      const yw = Math.round((payload.yaw ?? 0) * 20);
      const sig = `${rx},${ry},${ix},${iz},${yw},${payload.jumpSeq ?? 0},${payload.isSprinting ? 1 : 0},${payload.sittingAtDeskUserId ?? ""},${payload.sittingSpot ?? ""},${shopKey},${payload.interiorSeated ? 1 : 0},${actKey},${payload.vehicleKind ?? ""},${payload.vehicleModel ?? ""}`;
      if (!payload.immediate && sig === lastMoveSigRef.current) return;
      if (!payload.immediate && now - lastMoveSentRef.current < MOVE_THROTTLE_MS) return;
      lastMoveSentRef.current = now;
      lastMoveSigRef.current = sig;
      sendEvent("move", quantizeMovePayload(currentUser.id, payload), Boolean(payload.immediate));
    },
    [currentUser.id, sendEvent, buildTrackPayload],
  );

  const requestPeerSync = useCallback(() => {
    const ch = channelRef.current;
    if (!ch) return;
    lastTrackMsRef.current = performance.now();
    void ch.track(buildTrackPayload());
    void ch.send({
      type: "broadcast",
      event: "sync_req",
      payload: { from: currentUser.id },
    });
  }, [buildTrackPayload, currentUser.id]);

  const broadcastStyle = useCallback(
    (style: WorldAvatarStyle) => {
      styleRef.current = style;
      if (channelRef.current) {
        lastTrackMsRef.current = performance.now();
        void channelRef.current.track(buildTrackPayload());
      }
      sendEvent("style", { userId: currentUser.id, style });
    },
    [currentUser.id, sendEvent, buildTrackPayload],
  );

  const sendWorldEvent = useCallback(
    (topic: string, data: Record<string, unknown>, allowSolo = true) => {
      sendEvent("world_game", { topic, data }, allowSolo);
    },
    [sendEvent],
  );

  const subscribeWorldEvent = useCallback(
    (topic: string, handler: WorldCustomEventHandler) => {
      let set = customListenersRef.current.get(topic);
      if (!set) {
        set = new Set();
        customListenersRef.current.set(topic, set);
      }
      set.add(handler);
      return () => {
        const cur = customListenersRef.current.get(topic);
        if (!cur) return;
        cur.delete(handler);
        if (cur.size === 0) customListenersRef.current.delete(topic);
      };
    },
    [],
  );

  return {
    connectionState,
    onlineCount: onlineUserIds.length,
    onlineUserIds,
    shopPeersVersion,
    remoteAvatarsRef,
    requestPeerSync,
    broadcastMove,
    broadcastChat: useCallback(
      (text: string) => sendEvent("chat", { userId: currentUser.id, text }),
      [currentUser.id, sendEvent],
    ),
    broadcastEmote: useCallback(
      (emote: WorldEmoteId) => sendEvent("emote", { userId: currentUser.id, emote }),
      [currentUser.id, sendEvent],
    ),
    broadcastStyle,
    broadcastCorkPost: useCallback(
      (post: WorldCorkboardPost) => sendEvent("cork_post", post as unknown as Record<string, unknown>),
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
      (fortune: string) => sendEvent("wish", { byName: currentUser.firstName, fortune }),
      [currentUser.firstName, sendEvent],
    ),
    broadcastShopAction: useCallback(
      (text: string) => sendEvent("shop", { byName: currentUser.firstName, text }),
      [currentUser.firstName, sendEvent],
    ),
    sendWorldEvent,
    subscribeWorldEvent,
  };
}
