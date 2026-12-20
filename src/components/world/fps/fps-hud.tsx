"use client";

import { useCallback, useEffect, useState } from "react";
import { Crosshair, LogOut, Shield, SlidersHorizontal } from "lucide-react";
import { FpsBuyMenu } from "@/components/world/fps/fps-buy-menu";
import { FpsControlsSheet } from "@/components/world/fps/fps-controls-sheet";
import { FpsCrosshairOverlay } from "@/components/world/fps/fps-crosshair-overlay";
import {
  FpsBuyCrateIcon,
  FpsHeadshotIcon,
  FpsHealthIcon,
  FpsWeaponIcon,
} from "@/components/world/fps/fps-icons";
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

  useEffect(() => {
    if (showControls) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === controls.keybinds.loadout && !e.repeat) {
        e.preventDefault();
        setShowLoadout((prev) => {
          const next = !prev;
          if (next && typeof document !== "undefined" && document.pointerLockElement) {
            try { document.exitPointerLock(); } catch { /* ignore */ }
          } else if (!next && !isTouchDevice) {
            onRequestPointerLock();
          }
          return next;
        });
      } else if (e.code === "F1" && !e.repeat) {
        e.preventDefault();
        const seq = getFpsAutoBuySequence(frame.self);
        if (seq.length > 0) handleBuyBatch(seq);
      } else if (e.code === "F2" && !e.repeat && lastPurchased.length > 0) {
        e.preventDefault();
        handleBuyBatch(lastPurchased);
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
    frame.self,
    handleBuyBatch,
    isTouchDevice,
    lastPurchased,
    onRequestPointerLock,
    showControls,
  ]);

  const { self } = frame;
  const spec = getFpsWeaponSpec(self.weapon);
  const isAwpScoped = self.scoped && self.weapon === "awp" && self.alive;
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
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden select-none text-white">
      <FpsCrosshairOverlay
        frame={frame}
        controls={controls}
        dynamicGap={dynamicGap}
        reloadPct={reloadPct}
        isAwpScoped={isAwpScoped}
      />

      {/* Tactical Radar Minimap */}
      {self.alive && !isAwpScoped && frame.phase !== "finished" && (
        <FpsRadarMinimap frame={frame} />
      )}

      {/* Top Scorebug */}
      <div className="pointer-events-auto absolute left-1/2 top-2.5 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-zinc-950/85 px-3.5 py-1.5 font-mono text-xs shadow-lg">
        {frame.config.mode === "ffa" ? (
          <span className="font-bold text-amber-400">
            KILLS {self.kills}/{frame.config.targetScore}
          </span>
        ) : (
          <div className="flex items-center gap-2 font-bold">
            <span className="text-sky-400">A {frame.alphaScore}</span>
            <span className="text-zinc-500">–</span>
            <span className="text-rose-400">{frame.bravoScore} B</span>
          </div>
        )}
        <span className="text-zinc-600">|</span>
        <span className="tabular-nums text-zinc-200">{formatClock(frame.timeRemainingSec)}</span>
        {frame.config.ruleset === "elimination" && (
          <>
            <span className="text-zinc-600">|</span>
            <span className="text-amber-300">RD {frame.roundNumber}</span>
          </>
        )}
      </div>

      {/* Top-Left Utility Bar (Buy / Controls / Exit) */}
      <div className="pointer-events-auto absolute left-2.5 top-2.5 z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowLoadout((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-zinc-950/85 px-2.5 font-mono text-xs font-bold text-emerald-300 transition hover:bg-zinc-900"
        >
          <FpsBuyCrateIcon className="h-4 w-4 text-amber-400" />
          <span className="hidden sm:inline">Buy (B)</span>
          <span className="tabular-nums text-emerald-400 sm:hidden">${self.money}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowControls(true)}
          aria-label="FPS controls settings"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-zinc-950/85 text-zinc-200 transition hover:bg-zinc-900"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onExit}
          aria-label="Exit FPS arena"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-zinc-950/85 text-rose-300 transition hover:bg-rose-950/80"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      {/* Top-Right Killfeed with Crisp Weapon Silhouettes & Headshot Badge */}
      <div className="absolute right-2.5 top-2.5 z-30 flex flex-col items-end gap-1">
        {frame.killFeed.map((kf) => (
          <div
            key={kf.id}
            className="flex items-center gap-1.5 rounded-md border border-white/10 bg-zinc-950/80 px-2.5 py-1 font-mono text-[11px]"
          >
            <span className="font-semibold text-amber-300">{kf.killerName}</span>
            <FpsWeaponIcon weapon={kf.weapon} className="h-3.5 w-8 text-zinc-200" />
            {kf.headshot && <FpsHeadshotIcon className="h-3.5 w-3.5 text-rose-400" />}
            <span className="text-zinc-200">{kf.victimName}</span>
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
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 flex items-end justify-between max-[540px]:bottom-1.5">
        <div className="flex flex-col items-start gap-1">
          {self.spawnShieldTimer > 0 && self.alive && (
            <span className="inline-flex items-center gap-1 rounded border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
              <Shield className="h-3 w-3" />
              SHIELD {self.spawnShieldTimer.toFixed(1)}s
            </span>
          )}
          <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-zinc-950/85 px-3 py-1.5 font-mono text-xs">
            <div className="flex items-center gap-1.5">
              <FpsHealthIcon className={`h-3.5 w-3.5 ${self.hp <= 30 ? "text-rose-400" : "text-emerald-400"}`} />
              <div className="flex flex-col">
                <span className={`text-sm font-black leading-none tabular-nums ${self.hp <= 30 ? "text-rose-400" : "text-emerald-400"}`}>
                  {self.hp}
                </span>
                <div className="mt-0.5 h-1 w-10 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full ${self.hp <= 30 ? "bg-rose-400" : "bg-emerald-400"}`}
                    style={{ width: `${Math.max(0, Math.min(100, self.hp))}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="h-5 w-px bg-white/15" />
            <div className="flex items-center gap-1.5">
              <FpsWeaponIcon weapon="armor" className="h-3.5 w-3.5 text-sky-400" />
              <div className="flex flex-col">
                <span className="text-sm font-black leading-none tabular-nums text-sky-400">{self.armor}</span>
                <div className="mt-0.5 h-1 w-10 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-sky-400" style={{ width: `${Math.max(0, Math.min(100, self.armor))}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          {/* Classic CS Cash Counter + Floating Cash Earned Pop */}
          <div className="hidden items-center gap-1.5 font-mono sm:flex">
            {self.moneyDeltaText && (
              <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                {self.moneyDeltaText}
              </span>
            )}
            <span className="rounded-md border border-emerald-400/35 bg-zinc-950/85 px-2.5 py-0.5 text-xs font-black tabular-nums text-emerald-400">
              ${self.money.toLocaleString()}
            </span>
          </div>

          {frame.scavengerText && (
            <span className="rounded border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              {frame.scavengerText}
            </span>
          )}

          {/* Desktop 3-Slot Weapon Hotbar + Grenades with SVG Icons */}
          <div className="pointer-events-auto hidden items-center gap-1 font-mono text-[10px] sm:flex">
            {(
              [
                { slot: 1 as const, id: self.loadout.primary },
                { slot: 2 as const, id: self.loadout.secondary },
                { slot: 3 as const, id: "knife" as const },
              ]
            ).map((item) => {
              const active = self.weapon === item.id;
              return (
                <button
                  key={item.slot}
                  type="button"
                  onClick={() => onControlPatch({ switchSlot: item.slot })}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 transition ${
                    active
                      ? "border-amber-400 bg-amber-400/20 font-bold text-amber-200"
                      : "border-white/10 bg-zinc-950/75 text-zinc-400 hover:bg-zinc-900"
                  }`}
                >
                  <span className="text-[9px] opacity-70">{item.slot}</span>
                  <FpsWeaponIcon weapon={item.id} className="h-3 w-7" />
                </button>
              );
            })}
            <button
              type="button"
              disabled={self.heGrenades <= 0}
              onClick={() => onControlPatch({ throwHe: true })}
              className="inline-flex items-center gap-1 rounded-md border border-orange-400/40 bg-zinc-950/80 px-2 py-1 text-orange-300 hover:bg-orange-500/20 disabled:opacity-35"
            >
              <FpsWeaponIcon weapon="hegrenade" className="h-3.5 w-3.5" />
              <span>G:{self.heGrenades}</span>
            </button>
            <button
              type="button"
              disabled={self.flashbangs <= 0}
              onClick={() => onControlPatch({ throwFlash: true })}
              className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-zinc-950/80 px-2 py-1 text-sky-300 hover:bg-sky-500/20 disabled:opacity-35"
            >
              <FpsWeaponIcon weapon="flashbang" className="h-3.5 w-3.5" />
              <span>F:{self.flashbangs}</span>
            </button>
          </div>

          {/* Active Weapon + Ammo Bar */}
          <div className={`flex items-center gap-2.5 rounded-lg border bg-zinc-950/85 px-3 py-1.5 font-mono text-xs ${isLowAmmo ? "border-amber-400/60" : "border-white/15"}`}>
            <FpsWeaponIcon weapon={self.weapon} className="h-4 w-9 text-amber-300" />
            {!spec.isMelee ? (
              <div className="flex flex-col items-end">
                <span className={`text-sm font-black leading-none tabular-nums ${isLowAmmo ? "text-amber-400" : "text-white"}`}>
                  {self.reloadTimer > 0 ? `RELOAD ${Math.round(reloadPct * 100)}%` : `${self.ammoInMag} / ${self.ammoReserve}`}
                </span>
                <div className="mt-0.5 h-1 w-14 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full ${isLowAmmo ? "bg-amber-400" : "bg-zinc-200"}`}
                    style={{ width: `${self.reloadTimer > 0 ? reloadPct * 100 : magPct}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="font-bold text-amber-300">{spec.shortName}</span>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Pointer-Lock Prompt */}
      {!isTouchDevice && !frame.pointerLocked && frame.phase !== "finished" && !showLoadout && !showControls && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/45">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-white/15 bg-zinc-950/95 px-6 py-5 text-center shadow-2xl">
            <Crosshair className="h-7 w-7 text-amber-400" />
            <div>
              <p className="text-sm font-bold">Click to Lock Aim &amp; Play</p>
              <p className="mt-1 font-mono text-[11px] text-zinc-400">
                WASD Move · Shift Sprint · Ctrl/C Crouch · LMB Fire · RMB Scope · G/F Grenades · B Buy · F1 Auto-Buy · Tab Board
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

      {/* Mobile Dual-Thumb Controls with Proper Tactical Icons */}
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

      {/* Classic CS Numbered Buy Menu (B) */}
      <FpsBuyMenu
        open={showLoadout}
        self={self}
        lastPurchased={lastPurchased}
        onBuy={handleBuyTracked}
        onBuyBatch={handleBuyBatch}
        onClose={() => {
          setShowLoadout(false);
          if (!isTouchDevice) onRequestPointerLock();
        }}
      />

      {/* Tab Scoreboard */}
      {showScoreboard && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-zinc-950/95 p-4 font-mono text-xs shadow-2xl">
            <p className="mb-2 font-bold uppercase text-amber-400">Scoreboard · {frame.config.mode}</p>
            <div className="space-y-1">
              {sortedBoard.map((c) => (
                <div key={c.id} className={`flex items-center justify-between rounded px-2.5 py-1.5 ${c.isSelf ? "bg-amber-400/15 text-amber-200" : "bg-white/5"}`}>
                  <span className="truncate font-semibold">{c.name}</span>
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
        settings={controls}
        onUpdate={onUpdateControls}
        onUpdateKeybind={onUpdateKeybind}
        onReset={onResetControls}
        onEditMobileLayout={() => setEditingMobileLayout(true)}
      />
    </div>
  );
}
