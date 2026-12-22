"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, LogOut, Maximize2, SlidersHorizontal } from "lucide-react";
import { FpsBuyMenu } from "@/components/world/fps/fps-buy-menu";
import { FpsControlsSheet } from "@/components/world/fps/fps-controls-sheet";
import { FpsCrosshairOverlay } from "@/components/world/fps/fps-crosshair-overlay";
import { FpsHudBottomBar } from "@/components/world/fps/fps-hud-bottom-bar";
import {
  FpsBuyZoneCartIcon,
  FpsHeadshotIcon,
  FpsWeaponIcon,
} from "@/components/world/fps/fps-icons";
import { FpsPlayerFaceAvatar } from "@/components/world/fps/fps-leaderboard-panel";
import { FpsMobileControls } from "@/components/world/fps/fps-mobile-controls";
import { FpsPostMatchModal } from "@/components/world/fps/fps-post-match-modal";
import { FpsRadarMinimap } from "@/components/world/fps/fps-radar-minimap";
import { getFpsAutoBuySequence } from "@/lib/world/fps/fps-economy";
import type { FpsLeaderboardEntry } from "@/lib/world/fps/fps-leaderboard-types";
import type {
  FpsBuyItemId,
  FpsControlSettings,
  FpsKeybinds,
  FpsLiveFrame,
  FpsMobileSlotId,
  FpsWeaponSlot,
} from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsHudProps {
  frame: FpsLiveFrame;
  isTouchDevice: boolean;
  controls: FpsControlSettings;
  leaderboardEntries: readonly FpsLeaderboardEntry[];
  currentUserId: string;
  statsSaved: boolean;
  onUpdateControls: (patch: Partial<FpsControlSettings>) => void;
  onUpdateKeybind: (action: keyof FpsKeybinds, code: string) => void;
  onUpdateMobileSlotOffset: (slotId: FpsMobileSlotId, dxPct: number, dyPct: number) => void;
  onResetControls: () => void;
  onRequestPointerLock: () => void;
  onBuyItem: (itemId: FpsBuyItemId) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onControlPatch: (patch: {
    moveX?: number; moveZ?: number; fireHeld?: boolean; crouchHeld?: boolean; sprintHeld?: boolean;
    jump?: boolean; scope?: boolean; reload?: boolean; throwHe?: boolean; throwFlash?: boolean;
    switchSlot?: FpsWeaponSlot; quickSwitch?: boolean;
  }) => void;
  onRematch: () => void;
  onExit: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? "0" : ""}${rem}`;
}

export function FpsHud({
  frame,
  isTouchDevice,
  controls,
  leaderboardEntries,
  currentUserId,
  statsSaved,
  onUpdateControls,
  onUpdateKeybind,
  onUpdateMobileSlotOffset,
  onResetControls,
  onRequestPointerLock,
  onBuyItem,
  onLookDelta,
  onControlPatch,
  onRematch,
  onExit,
}: FpsHudProps) {
  const [showLoadout, setShowLoadout] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [editingMobileLayout, setEditingMobileLayout] = useState(false);
  const [lastPurchased, setLastPurchased] = useState<FpsBuyItemId[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      Boolean(document.fullscreenElement) ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.matchMedia("(display-mode: standalone)").matches
    );
  });
  const hudRootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(
        Boolean(document.fullscreenElement) ||
          window.matchMedia("(display-mode: fullscreen)").matches ||
          window.matchMedia("(display-mode: standalone)").matches,
      );
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreenLandscape = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        try { (screen.orientation as { unlock?: () => void })?.unlock?.(); } catch { /* ignore */ }
        return;
      }
      const target = (hudRootRef.current?.parentElement ?? document.documentElement) as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (typeof target.requestFullscreen === "function") {
        await target.requestFullscreen();
      } else if (typeof target.webkitRequestFullscreen === "function") {
        await target.webkitRequestFullscreen();
      }
      try {
        await (screen.orientation as { lock?: (mode: string) => Promise<void> })?.lock?.("landscape");
      } catch {
        // Orientation lock unsupported (e.g. iOS Safari or desktop)
      }
    } catch {
      // Fullscreen request declined
    }
  }, []);

  const selfRef = useRef(frame.self);
  const lastPurchasedRef = useRef(lastPurchased);
  useEffect(() => {
    selfRef.current = frame.self;
    lastPurchasedRef.current = lastPurchased;
  }, [frame.self, lastPurchased]);

  const handleBuyTracked = useCallback(
    (itemId: FpsBuyItemId) => {
      onBuyItem(itemId);
      setLastPurchased((prev) => [...prev.filter((id) => id !== itemId), itemId].slice(-5));
    },
    [onBuyItem],
  );

  const handleBuyBatch = useCallback(
    (items: readonly FpsBuyItemId[]) => {
      for (const itemId of items) onBuyItem(itemId);
      if (items.length > 0) setLastPurchased([...items].slice(-5));
    },
    [onBuyItem],
  );

  // Stable single keydown/keyup listener (fixes 30Hz re-subscription key-drop bug!)
  useEffect(() => {
    if (showControls) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const s = selfRef.current;
      if (e.code === controls.keybinds.loadout && !e.repeat) {
        e.preventDefault();
        if (!s.inBuyZone) {
          setShowLoadout(false);
          return;
        }
        setShowLoadout((prev) => {
          const next = !prev;
          if (next && typeof document !== "undefined" && document.pointerLockElement) {
            try { document.exitPointerLock(); } catch { /* ignore */ }
          } else if (!next && !isTouchDevice) {
            onRequestPointerLock();
          }
          return next;
        });
      } else if (e.code === "F1" && !e.repeat && s.inBuyZone) {
        e.preventDefault();
        const seq = getFpsAutoBuySequence(s);
        if (seq.length > 0) handleBuyBatch(seq);
      } else if (e.code === "F2" && !e.repeat && s.inBuyZone && lastPurchasedRef.current.length > 0) {
        e.preventDefault();
        handleBuyBatch(lastPurchasedRef.current);
      } else if (e.code === controls.keybinds.scoreboard) {
        e.preventDefault();
        setShowScoreboard(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === controls.keybinds.scoreboard) {
        setShowScoreboard(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    controls.keybinds.loadout,
    controls.keybinds.scoreboard,
    handleBuyBatch,
    isTouchDevice,
    onRequestPointerLock,
    showControls,
  ]);

  const avatarStyleByUserId = useMemo(() => {
    const map = new Map<string, FpsLeaderboardEntry["avatarStyle"]>();
    for (const e of leaderboardEntries) map.set(e.userId, e.avatarStyle);
    return map;
  }, [leaderboardEntries]);

  const { self } = frame;
  const spec = getFpsWeaponSpec(self.weapon);
  const isSniperScoped = self.scoped && spec.hasScope && self.alive;
  const buyMenuVisible = showLoadout && self.inBuyZone;
  const speed = Math.hypot(self.vx, self.vz);
  const dynamicGap = Math.round(
    controls.crosshairGap + self.spreadBloom * 220 + (speed > 1 ? Math.min(8, speed * 0.9) : 0),
  );
  const reloadPct =
    self.reloadTimer > 0 && spec.reloadSec > 0
      ? Math.max(0, Math.min(1, 1 - self.reloadTimer / spec.reloadSec))
      : 0;
  const magPct = !spec.isMelee && spec.magSize > 0 ? Math.max(0, Math.min(100, (self.ammoInMag / spec.magSize) * 100)) : 100;
  const isLowAmmo = !spec.isMelee && spec.magSize > 0 && self.ammoInMag <= Math.ceil(spec.magSize * 0.25);
  const sortedBoard = [...frame.combatants].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);

  return (
    <div ref={hudRootRef} className="pointer-events-none absolute inset-0 z-40 overflow-hidden select-none text-white">
      <FpsCrosshairOverlay
        frame={frame}
        controls={controls}
        dynamicGap={dynamicGap}
        reloadPct={reloadPct}
        isAwpScoped={isSniperScoped}
      />

      {/* Tactical Radar Minimap */}
      {self.alive && !isSniperScoped && frame.phase !== "finished" && (
        <FpsRadarMinimap frame={frame} compact={isTouchDevice} />
      )}

      {/* Classic CS Buy Zone Indicator: top-center below scorebug on touch (zero left-edge collision), left-edge on desktop */}
      {self.inBuyZone && frame.phase !== "finished" && !isSniperScoped && (
        <button
          type="button"
          onClick={() => setShowLoadout((v) => !v)}
          className={`pointer-events-auto absolute z-30 flex items-center gap-1.5 rounded border border-emerald-400/55 bg-[#0B0D10]/80 px-2.5 py-1 font-mono text-emerald-300 transition hover:bg-emerald-950/90 active:scale-95 ${
            isTouchDevice
              ? "left-1/2 top-10 -translate-x-1/2"
              : "left-3 top-1/2 -translate-y-1/2 flex-col px-2.5 py-2"
          }`}
          title="Inside Buy Zone — Press B to open Classic CS Buy Menu"
        >
          <FpsBuyZoneCartIcon className="h-3.5 w-3.5 text-emerald-400 sm:h-4 sm:w-4" />
          <span className="text-[10px] font-bold tracking-wider">BUY</span>
        </button>
      )}

      {/* Top Scorebug (tap on mobile to toggle Scoreboard) */}
      <button
        type="button"
        onClick={() => {
          if (isTouchDevice) setShowScoreboard((v) => !v);
        }}
        title={isTouchDevice ? "Tap for Scoreboard" : undefined}
        className={`pointer-events-auto absolute left-1/2 top-1.5 z-30 flex -translate-x-1/2 items-center gap-2 rounded border border-white/12 bg-[#0B0D10]/75 px-3 py-1 font-mono text-[11px] sm:top-2.5 sm:px-3.5 sm:py-1.5 sm:text-xs ${
          isTouchDevice ? "active:scale-95" : "cursor-default"
        }`}
      >
        {frame.config.mode === "ffa" ? (
          <span className="font-bold tracking-tight text-amber-400">
            {self.kills} / {frame.config.targetScore}
          </span>
        ) : (
          <div className="flex items-center gap-2 font-bold">
            <span className="text-sky-400">A {frame.alphaScore}</span>
            <span className="text-white/25">–</span>
            <span className="text-rose-400">{frame.bravoScore} B</span>
          </div>
        )}
        <span className="h-3 w-px bg-white/15" />
        <span className="tabular-nums text-zinc-100">{formatClock(frame.timeRemainingSec)}</span>
        {frame.config.ruleset === "elimination" && (
          <>
            <span className="h-3 w-px bg-white/15" />
            <span className="text-amber-300">R{frame.roundNumber}</span>
          </>
        )}
      </button>

      {/* Top-Left Utility Bar (safe-area aware, Fullscreen hidden when already fullscreen) */}
      <div className="pointer-events-auto absolute left-[max(0.5rem,env(safe-area-inset-left))] top-1.5 z-30 flex items-center gap-1 sm:left-3 sm:top-2.5">
        {!isFullscreen && (
          <button
            type="button"
            onClick={() => void toggleFullscreenLandscape()}
            aria-label="Fullscreen landscape"
            title="Fullscreen & Landscape"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/12 bg-[#0B0D10]/70 text-amber-300 transition hover:bg-white/10 active:scale-95 sm:h-8 sm:w-8"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowControls(true)}
          aria-label="FPS controls settings"
          className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/12 bg-[#0B0D10]/70 text-zinc-200 transition hover:bg-white/10 active:scale-95 sm:h-8 sm:w-8"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onExit}
          aria-label="Exit FPS arena"
          className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/12 bg-[#0B0D10]/70 text-rose-300 transition hover:bg-rose-950/70 active:scale-95 sm:h-8 sm:w-8"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Top-Right Killfeed (clean borderless CS2 rows, max 2 on mobile, 4 on desktop) */}
      <div className="absolute right-[max(0.5rem,env(safe-area-inset-right))] top-1.5 z-30 flex flex-col items-end gap-0.5 sm:right-3 sm:top-2.5 sm:gap-1">
        {frame.killFeed.slice(0, isTouchDevice ? 2 : 4).map((kf) => (
          <div
            key={kf.id}
            className="flex items-center gap-1.5 rounded-sm bg-[#0B0D10]/65 px-2 py-0.5 font-mono text-[10px] sm:px-2.5 sm:py-1 sm:text-[11px]"
          >
            <span className="max-w-[64px] truncate font-semibold text-amber-300 sm:max-w-none">{kf.killerName}</span>
            <FpsWeaponIcon weapon={kf.weapon} className="h-3 w-6 text-zinc-200 sm:h-3.5 sm:w-8" />
            {kf.headshot && <FpsHeadshotIcon className="h-3 w-3 text-rose-400 sm:h-3.5 sm:w-3.5" />}
            <span className="max-w-[64px] truncate text-zinc-200 sm:max-w-none">{kf.victimName}</span>
          </div>
        ))}
      </div>

      {/* Center Kill / Countdown / Respawn Banners */}
      {frame.phase === "countdown" && (
        <div className="absolute left-1/2 top-24 z-30 -translate-x-1/2 rounded-xl border border-amber-400/40 bg-zinc-950/90 px-5 py-2 text-center font-mono">
          <p className="text-[10px] uppercase tracking-widest text-amber-400">Get Ready</p>
          <p className="text-2xl font-black tabular-nums">{Math.max(1, Math.ceil(frame.countdownSec))}</p>
        </div>
      )}
      {frame.killBannerText && (
        <div className="absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-full border border-amber-400/50 bg-zinc-950/90 px-4 py-1 font-mono text-xs font-bold text-amber-300 shadow">
          {frame.killBannerText}
        </div>
      )}
      {!self.alive && frame.phase === "playing" && (
        <div className="absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-rose-500/40 bg-zinc-950/90 px-5 py-3 text-center">
          <p className="text-sm font-bold text-rose-400">Eliminated</p>
          <p className="mt-0.5 font-mono text-xs text-zinc-300">
            {frame.config.ruleset === "elimination"
              ? "Waiting for next round..."
              : `Respawning in ${Math.max(0.1, self.respawnTimer).toFixed(1)}s`}
          </p>
        </div>
      )}

      {/* Bottom Vitals + Weapon Hotbar + Ammo Bar */}
      <FpsHudBottomBar
        frame={frame}
        isTouchDevice={isTouchDevice}
        reloadPct={reloadPct}
        magPct={magPct}
        isLowAmmo={isLowAmmo}
        onControlPatch={onControlPatch}
      />

      {/* Desktop Pointer-Lock Prompt */}
      {!isTouchDevice && !frame.pointerLocked && frame.phase !== "finished" && !buyMenuVisible && !showControls && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/45">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-white/15 bg-zinc-950/95 px-6 py-5 text-center shadow-2xl">
            <Crosshair className="h-7 w-7 text-amber-400" />
            <div>
              <p className="text-sm font-bold">Click to Lock Aim &amp; Play</p>
              <p className="mt-1 font-mono text-[11px] text-zinc-400">
                WASD Move · Shift Sprint · Ctrl/C Crouch · LMB Fire · RMB Scope · G/F Grenades · B Buy (in Buy Zone) · Tab Board
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRequestPointerLock}
                className="h-10 rounded-lg bg-amber-500 px-5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
              >
                Resume Aim
              </button>
              <button
                type="button"
                onClick={() => setShowControls(true)}
                className="h-10 rounded-lg border border-white/15 px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
              >
                Controls
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Dual-Thumb Controls */}
      {(isTouchDevice || editingMobileLayout) && frame.phase !== "finished" && (
        <FpsMobileControls
          settings={controls}
          editingLayout={editingMobileLayout}
          onFinishEditLayout={() => setEditingMobileLayout(false)}
          onUpdateSlotOffset={onUpdateMobileSlotOffset}
          onLookDelta={onLookDelta}
          onControlPatch={onControlPatch}
          crouching={self.crouching}
          sprinting={self.sprinting}
          scoped={self.scoped}
          weaponId={self.weapon}
          weaponShortName={spec.shortName}
          heGrenades={self.heGrenades}
          flashbangs={self.flashbangs}
        />
      )}

      {/* Classic CS Buy Menu (auto-closes if you leave Buy Zone or take damage!) */}
      <FpsBuyMenu
        open={buyMenuVisible}
        self={self}
        lastPurchased={lastPurchased}
        onBuy={handleBuyTracked}
        onBuyBatch={handleBuyBatch}
        onClose={() => {
          setShowLoadout(false);
          if (!isTouchDevice) onRequestPointerLock();
        }}
      />

      {/* Tab / Tap Scoreboard with Player Avatars */}
      {showScoreboard && (
        <div
          onClick={() => setShowScoreboard(false)}
          className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-lg border border-white/12 bg-[#0B0D10]/95 p-4 font-mono text-xs shadow-2xl"
          >
            <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
              <p className="font-bold uppercase tracking-wider text-amber-400">
                Scoreboard · {frame.config.mode}
              </p>
              {isTouchDevice && (
                <button
                  type="button"
                  onClick={() => setShowScoreboard(false)}
                  className="text-[10px] text-zinc-400 hover:text-white"
                >
                  Tap to close
                </button>
              )}
            </div>
            <div className="divide-y divide-white/5">
              {sortedBoard.map((c) => (
                <div key={c.id} className={`flex items-center justify-between px-2 py-1.5 ${c.isSelf ? "bg-amber-400/10 text-amber-200" : "text-zinc-200"}`}>
                  <div className="flex min-w-0 items-center gap-2">
                    <FpsPlayerFaceAvatar name={c.name} avatarStyle={avatarStyleByUserId.get(c.id) ?? null} size="sm" />
                    <span className="truncate font-sans font-semibold">{c.name}</span>
                  </div>
                  <span className="tabular-nums">{c.kills}K / {c.deaths}D ({c.headshots} HS)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Post-Match Victory Screen + Player Leaderboard */}
      {frame.phase === "finished" && (
        <FpsPostMatchModal
          frame={frame}
          sortedBoard={sortedBoard}
          leaderboardEntries={leaderboardEntries}
          currentUserId={currentUserId}
          statsSaved={statsSaved}
          onRematch={onRematch}
          onExit={onExit}
        />
      )}

      {/* Customizable Controls Sheet */}
      <FpsControlsSheet
        open={showControls}
        onClose={() => setShowControls(false)}
        isTouchDevice={isTouchDevice}
        settings={controls}
        onUpdate={onUpdateControls}
        onUpdateKeybind={onUpdateKeybind}
        onReset={onResetControls}
        onEditMobileLayout={() => setEditingMobileLayout(true)}
      />
    </div>
  );
}
