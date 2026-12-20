"use client";

import { Plane } from "lucide-react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { DetectedGraphicsProfile } from "@/lib/world/graphics-profile";
import type {
  World3DEngineInstance,
  World3DEngineState,
  World3DHandle,
} from "@/lib/world/three-engine";
import type { WorldAvatarState, WorldMemberSnapshot } from "@/lib/world/types";

export type { World3DHandle as WorldCanvasHandle };

type ThreeWorldModules = readonly [
  typeof import("three"),
  typeof import("@/lib/world/three-engine"),
];
let prefetchedModules: Promise<ThreeWorldModules> | null = null;

function prefetchThreeWorldModules(): Promise<ThreeWorldModules> {
  if (!prefetchedModules) {
    prefetchedModules = Promise.all([
      import("three"),
      import("@/lib/world/three-engine"),
    ]).catch((err) => {
      prefetchedModules = null;
      throw err;
    });
  }
  return prefetchedModules;
}

interface WorldOfficeCanvasProps extends Omit<World3DEngineState, "onReady"> {
  currentUser: WorldMemberSnapshot;
  remoteAvatarsRef: React.RefObject<Map<string, WorldAvatarState>>;
  initialSpawn: { x: number; y: number };
  graphicsReady?: boolean;
  detectedGraphics?: DetectedGraphicsProfile | null;
  onRegisterHandle: (handle: World3DHandle | null) => void;
}

export const WorldOfficeCanvas = memo(function WorldOfficeCanvas({
  currentUser,
  remoteAvatarsRef,
  initialSpawn,
  graphicsReady = true,
  onRegisterHandle,
  members,
  desks,
  memberById,
  corkboardCount,
  unreadNotificationsCount,
  pendingReviewCount,
  isAdmin,
  isModalOpen,
  isBackgroundOccluded,
  isOnboarding,
  skyMood,
  soundscape,
  cameraMode,
  renderSettings,
  isDarkUi,
  selfStyle,
  selfActivity,
  onFpsSample,
  onPerfSample,
  onShopInteriorChange,
  onRequestExitShop,
  onRequestPeerSync,
  onStartGymMinigame,
  onStoreStationAction,
  onInteriorSeatChange,
  onBroadcastMove,
  onNearbyChange,
  onInteract,
  onSittingChange,
  onVehicleChange,
  onMotoMontageChange,
  onKartRaceChange,
  onFpsFrameChange,
  onFpsRealtimeSend,
  onPlayerPosChange,
  onToggleFirstPerson,
}: WorldOfficeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelsHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<World3DEngineInstance | null>(null);
  const arrivalTimersRef = useRef<number[]>([]);
  const [webglError, setWebglError] = useState(false);
  // "entering" -> "fading" -> "done" (unmounts overlay completely to null!)
  const [arrivalPhase, setArrivalPhase] = useState<"entering" | "fading" | "done">(
    "entering",
  );

  const handleEngineReady = useCallback(() => {
    // Engine already warmed shaders, shadows, VRAM & DOM labels behind the curtain — fade immediately on next rAF
    const rafId = window.requestAnimationFrame(() => {
      setArrivalPhase("fading");
      const t2 = window.setTimeout(() => setArrivalPhase("done"), 360);
      arrivalTimersRef.current.push(t2);
    });
    arrivalTimersRef.current.push(-rafId);
  }, []);

  useEffect(() => {
    // Start downloading & parsing Three.js + engine chunks immediately in parallel with graphics detection
    void prefetchThreeWorldModules().catch(() => {});
    const timers = arrivalTimersRef.current;
    return () => {
      for (const id of timers) {
        if (id < 0) window.cancelAnimationFrame(-id);
        else window.clearTimeout(id);
      }
      timers.length = 0;
    };
  }, []);

  const bootUserRef = useRef(currentUser);
  const bootSpawnRef = useRef(initialSpawn);
  const latestStateRef = useRef<World3DEngineState>({
    members,
    desks,
    memberById,
    corkboardCount,
    unreadNotificationsCount,
    pendingReviewCount,
    isAdmin,
    isModalOpen,
    isBackgroundOccluded,
    isOnboarding,
    skyMood,
    soundscape,
    cameraMode,
    renderSettings,
    isDarkUi,
    selfStyle,
    selfActivity,
    onFpsSample,
    onPerfSample,
    onReady: handleEngineReady,
    onShopInteriorChange,
    onRequestExitShop,
    onRequestPeerSync,
    onStartGymMinigame,
    onStoreStationAction,
    onInteriorSeatChange,
    onBroadcastMove,
    onNearbyChange,
    onInteract,
    onSittingChange,
    onVehicleChange,
    onMotoMontageChange,
    onKartRaceChange,
    onFpsFrameChange,
    onFpsRealtimeSend,
    onPlayerPosChange,
    onToggleFirstPerson,
  });

  useEffect(() => {
    const nextState: World3DEngineState = {
      members,
      desks,
      memberById,
      corkboardCount,
      unreadNotificationsCount,
      pendingReviewCount,
      isAdmin,
      isModalOpen,
      isBackgroundOccluded,
      isOnboarding,
      skyMood,
      soundscape,
      cameraMode,
      renderSettings,
      isDarkUi,
      selfStyle,
      selfActivity,
      onFpsSample,
      onPerfSample,
      onReady: handleEngineReady,
      onShopInteriorChange,
      onRequestExitShop,
      onRequestPeerSync,
      onStartGymMinigame,
      onStoreStationAction,
      onInteriorSeatChange,
      onBroadcastMove,
      onNearbyChange,
      onInteract,
      onSittingChange,
      onVehicleChange,
      onMotoMontageChange,
      onKartRaceChange,
      onFpsFrameChange,
      onFpsRealtimeSend,
      onPlayerPosChange,
      onToggleFirstPerson,
    };
    latestStateRef.current = nextState;
    engineRef.current?.updateState(nextState);
  }, [
    members,
    desks,
    memberById,
    corkboardCount,
    unreadNotificationsCount,
    pendingReviewCount,
    isAdmin,
    isModalOpen,
    isBackgroundOccluded,
    isOnboarding,
    skyMood,
    soundscape,
    cameraMode,
    renderSettings,
    isDarkUi,
    selfStyle,
    selfActivity,
    onFpsSample,
    onPerfSample,
    handleEngineReady,
    onShopInteriorChange,
    onRequestExitShop,
    onRequestPeerSync,
    onStartGymMinigame,
    onStoreStationAction,
    onInteriorSeatChange,
    onBroadcastMove,
    onNearbyChange,
    onInteract,
    onSittingChange,
    onVehicleChange,
    onMotoMontageChange,
    onKartRaceChange,
    onFpsFrameChange,
    onFpsRealtimeSend,
    onPlayerPosChange,
    onToggleFirstPerson,
  ]);

  useEffect(() => {
    if (!graphicsReady) return;
    const container = containerRef.current;
    const labelsHost = labelsHostRef.current;
    if (!container || !labelsHost) return;

    let cancelled = false;
    let bootRafId = 0;

    async function boot() {
      try {
        const [three, engineMod] = await prefetchThreeWorldModules();
        // Yield 1 animation frame so the arrival curtain paints smoothly before scene build begins
        await new Promise<void>((resolve) => {
          bootRafId = window.requestAnimationFrame(() => {
            bootRafId = 0;
            resolve();
          });
        });
        if (cancelled || !container || !labelsHost) return;

        const instance = await engineMod.startThreeOfficeEngineAsync(
          {
            three,
            container,
            labelsHost,
            currentUser: bootUserRef.current,
            initialSpawn: bootSpawnRef.current,
            remoteAvatarsRef,
            initialState: latestStateRef.current,
          },
          () => cancelled,
        );
        if (!instance || cancelled) {
          instance?.destroy();
          return;
        }
        engineRef.current = instance;
        onRegisterHandle(instance.handle);
      } catch (err) {
        console.error("Failed initializing 3D island:", err);
        if (!cancelled) {
          setWebglError(true);
          setArrivalPhase("done");
        }
      }
    }

    void boot();

    return () => {
      cancelled = true;
      if (bootRafId !== 0) window.cancelAnimationFrame(bootRafId);
      onRegisterHandle(null);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [currentUser.id, graphicsReady, remoteAvatarsRef, onRegisterHandle]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 text-center text-xs text-muted-foreground">
        WebGL 3D rendering is unavailable in this browser context.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div ref={containerRef} className="h-full w-full" />
      <div
        ref={labelsHostRef}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      />

      {/* Cute Animal Crossing Island Arrival Curtain (unmounts cleanly to null once arrived!) */}
      {arrivalPhase !== "done" ? (
        <div
          aria-busy={arrivalPhase === "entering"}
          className={`pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-canvas transition-opacity duration-350 ease-out will-change-[opacity] ${
            arrivalPhase === "fading"
              ? "opacity-0"
              : "opacity-100"
          }`}
        >
          <div className="relative flex h-40 w-40 items-center justify-center">
            <div className="world-plane-orbit absolute inset-0 rounded-full border border-dashed border-primary/35">
              <span className="absolute -top-2.5 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
                <Plane className="h-3 w-3 rotate-45" aria-hidden="true" />
              </span>
            </div>
            <div className="world-island-float h-32 w-32 overflow-hidden rounded-full border-2 border-border/80 bg-sky-100 shadow-[var(--shadow-popover)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/world-arrival-island.webp"
                alt="OJT Island"
                width={128}
                height={128}
                decoding="async"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 font-mono text-[11px] font-medium text-foreground shadow-sm">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              <span>
                {arrivalPhase === "fading"
                  ? "Welcome to OJT Island!"
                  : "Flying to OJT Island..."}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
});
