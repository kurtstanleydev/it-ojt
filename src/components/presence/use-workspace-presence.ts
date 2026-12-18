"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  derivePresenceAreaFromPathname,
  detectNewlyEnteredWorldPeers,
  getLocalWorldPresenceDetail,
  getWorkspacePresenceServerSnapshot,
  getWorkspacePresenceSnapshot,
  reconcileWorkspacePresence,
  resetWorkspacePresenceState,
  setWorkspacePresenceState,
  subscribeLocalWorldDetail,
  subscribeWorkspacePresence,
  type WorkspacePresenceMeta,
  type WorkspacePresencePeer,
  type WorkspacePresenceSnapshot,
} from "@/lib/presence/workspace-presence";
import { toast } from "@/lib/ui/toast";
import type { ProfileRole } from "@/types/database.types";

const CHANNEL_NAME = "ojt-workspace:presence-v1";
const CONNECT_SETTLE_MS = 800;
const HIDDEN_DISCONNECT_GRACE_MS = 45_000;
const RECONNECT_DELAYS_MS = [2_000, 5_000, 10_000, 20_000] as const;

interface PresenceChannelLike {
  on: (...args: never[]) => PresenceChannelLike;
  subscribe: (cb: (status: string) => void) => PresenceChannelLike;
  track: (payload: Record<string, unknown>) => Promise<unknown>;
  untrack: () => Promise<unknown>;
  presenceState: <T = WorkspacePresenceMeta>() => Record<string, T[]>;
}

export function useWorkspacePresenceSnapshot(): WorkspacePresenceSnapshot {
  return useSyncExternalStore(
    subscribeWorkspacePresence,
    getWorkspacePresenceSnapshot,
    getWorkspacePresenceServerSnapshot,
  );
}

export function useMemberPresence(
  userId: string | null | undefined,
): WorkspacePresencePeer | null {
  const snap = useWorkspacePresenceSnapshot();
  if (!userId) return null;
  return snap.onlineById.get(userId) ?? null;
}

interface WorkspacePresenceBridgeProps {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  role: ProfileRole;
}

export function WorkspacePresenceBridge({
  userId,
  fullName,
  avatarUrl,
  role,
}: WorkspacePresenceBridgeProps) {
  const pathname = usePathname();
  const router = useRouter();
  const area = derivePresenceAreaFromPathname(pathname);
  const worldDetail = useSyncExternalStore(
    subscribeLocalWorldDetail,
    getLocalWorldPresenceDetail,
    () => null,
  );

  const areaRef = useRef(area);
  const detailRef = useRef<string | null>(
    area === "world" ? worldDetail : null,
  );
  const userInfoRef = useRef({ fullName, avatarUrl, role });
  const channelRef = useRef<PresenceChannelLike | null>(null);
  const lastTrackedSigRef = useRef("");
  const prevPeersRef = useRef<WorkspacePresencePeer[]>([]);
  const hydratedRef = useRef(false);
  const notifiedWorldAtRef = useRef<Map<string, number>>(new Map());
  const joinedAtRef = useRef<number>(0);

  useEffect(() => {
    areaRef.current = area;
    detailRef.current = area === "world" ? worldDetail : null;
  }, [area, worldDetail]);

  useEffect(() => {
    userInfoRef.current = { fullName, avatarUrl, role };
  }, [fullName, avatarUrl, role]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (joinedAtRef.current === 0) {
      joinedAtRef.current = Date.now();
    }

    let cancelled = false;
    let activeGen = 0;
    let retryIndex = 0;
    let settleTimer: number | null = null;
    let reconnectTimer: number | null = null;
    let hiddenTimer: number | null = null;
    let cleanupChannel: (() => void) | null = null;

    function buildPayload(): Record<string, unknown> {
      const info = userInfoRef.current;
      return {
        userId,
        fullName: info.fullName,
        avatarUrl: info.avatarUrl,
        role: info.role,
        area: areaRef.current,
        detail: areaRef.current === "world" ? detailRef.current : null,
        joinedAt: joinedAtRef.current,
      };
    }

    function trackIfChanged(force = false) {
      const ch = channelRef.current;
      if (!ch) return;
      const payload = buildPayload();
      const sig = `${String(payload.area)}|${String(payload.detail ?? "")}|${String(payload.fullName)}|${String(payload.avatarUrl ?? "")}`;
      if (!force && sig === lastTrackedSigRef.current) return;
      lastTrackedSigRef.current = sig;
      void ch.track(payload).catch(() => {});
    }

    function clearTimers() {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (hiddenTimer !== null) {
        window.clearTimeout(hiddenTimer);
        hiddenTimer = null;
      }
    }

    function disconnect() {
      activeGen += 1;
      channelRef.current = null;
      lastTrackedSigRef.current = "";
      cleanupChannel?.();
      cleanupChannel = null;
    }

    async function connect() {
      if (cancelled || document.visibilityState === "hidden") return;
      disconnect();
      const gen = activeGen;

      try {
        const { createClient } = await import("@/lib/supabase/client");
        if (cancelled || gen !== activeGen) return;
        const supabase = createClient();
        const channel = supabase.channel(CHANNEL_NAME, {
          config: {
            presence: { key: userId },
          },
        });

        const chLike = channel as unknown as PresenceChannelLike;
        const on = chLike.on.bind(chLike) as unknown as (
          type: string,
          filter: Record<string, string>,
          cb: () => void,
        ) => void;

        on("presence", { event: "sync" }, () => {
          if (cancelled || gen !== activeGen) return;
          const nextPeers = reconcileWorkspacePresence(
            chLike.presenceState<WorkspacePresenceMeta>(),
            userId,
          );
          const prevPeers = prevPeersRef.current;
          prevPeersRef.current = nextPeers;
          setWorkspacePresenceState(nextPeers, true);

          if (!hydratedRef.current) {
            hydratedRef.current = true;
            return;
          }

          if (
            areaRef.current !== "world" &&
            document.visibilityState === "visible"
          ) {
            const newlyInWorld = detectNewlyEnteredWorldPeers({
              prevPeers,
              nextPeers,
              notifiedAtByUser: notifiedWorldAtRef.current,
              nowMs: Date.now(),
            });
            const first = newlyInWorld[0];
            if (first) {
              toast.info(`${first.firstName} entered OJT World`, {
                id: `world-join-${first.userId}`,
                description: first.detail ?? "Jump in to hang out live.",
                duration: 5500,
                action: {
                  label: "Join",
                  onClick: () => router.push("/world"),
                },
              });
            }
          }
        });

        channel.subscribe((status) => {
          if (cancelled || gen !== activeGen) return;
          if (status === "SUBSCRIBED") {
            retryIndex = 0;
            channelRef.current = chLike;
            trackIfChanged(true);
            return;
          }
          if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            channelRef.current = null;
            if (document.visibilityState === "hidden") return;
            const delay = RECONNECT_DELAYS_MS[retryIndex];
            if (delay !== undefined && reconnectTimer === null) {
              retryIndex += 1;
              reconnectTimer = window.setTimeout(() => {
                reconnectTimer = null;
                void connect();
              }, delay);
            }
          }
        });

        cleanupChannel = () => {
          void channel.untrack().catch(() => {});
          void supabase.removeChannel(channel);
        };
      } catch {
        // Non-blocking: workspace works normally if Realtime is unavailable.
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        // Mobile battery & ghost-session protection: release socket if backgrounded >45s
        if (hiddenTimer === null) {
          hiddenTimer = window.setTimeout(() => {
            hiddenTimer = null;
            if (document.visibilityState === "hidden") {
              disconnect();
            }
          }, HIDDEN_DISCONNECT_GRACE_MS);
        }
        return;
      }

      if (hiddenTimer !== null) {
        window.clearTimeout(hiddenTimer);
        hiddenTimer = null;
      }
      if (!channelRef.current) {
        retryIndex = 0;
        void connect();
      } else {
        trackIfChanged(true);
      }
    }

    function handleOnline() {
      if (!channelRef.current && document.visibilityState === "visible") {
        retryIndex = 0;
        void connect();
      }
    }

    function handlePageHide() {
      disconnect();
    }

    settleTimer = window.setTimeout(() => {
      settleTimer = null;
      void connect();
    }, CONNECT_SETTLE_MS);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      cancelled = true;
      clearTimers();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("pagehide", handlePageHide);
      disconnect();
      resetWorkspacePresenceState();
    };
  }, [userId, router]);

  // Re-track immediately whenever route area or World zone/activity changes
  useEffect(() => {
    const ch = channelRef.current;
    if (!ch) return;
    const detail = area === "world" ? worldDetail : null;
    const payload = {
      userId,
      fullName,
      avatarUrl,
      role,
      area,
      detail,
      joinedAt: joinedAtRef.current || Date.now(),
    };
    const sig = `${area}|${detail ?? ""}|${fullName}|${avatarUrl ?? ""}`;
    if (sig === lastTrackedSigRef.current) return;
    lastTrackedSigRef.current = sig;
    void ch.track(payload).catch(() => {});
  }, [userId, fullName, avatarUrl, role, area, worldDetail]);

  return null;
}
