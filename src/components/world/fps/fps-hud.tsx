"use client";

import { useEffect, useState } from "react";
import { Crosshair, LogOut, Shield, SlidersHorizontal, Swords } from "lucide-react";
import { FpsControlsSheet } from "@/components/world/fps/fps-controls-sheet";
import { FpsMobileControls } from "@/components/world/fps/fps-mobile-controls";
import { FpsPostMatchModal } from "@/components/world/fps/fps-post-match-modal";
import { FpsRadarMinimap } from "@/components/world/fps/fps-radar-minimap";
import type { FpsLeaderboardEntry } from "@/lib/world/fps/fps-leaderboard-types";
import type {
  FpsControlSettings,
  FpsKeybinds,
  FpsLiveFrame,
  FpsMobileSlotId,
  FpsPrimaryWeaponId,
  FpsWeaponSlot,
} from "@/lib/world/fps/fps-types";
import { FPS_PRIMARY_WEAPON_IDS, getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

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
  onSelectPrimary: (weapon: FpsPrimaryWeaponId) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onControlPatch: (patch: {
    moveX?: number; moveZ?: number; fireHeld?: boolean; crouchHeld?: boolean;
    jump?: boolean; scope?: boolean; reload?: boolean; switchSlot?: FpsWeaponSlot; quickSwitch?: boolean;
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
  onSelectPrimary,
  onLookDelta,
  onControlPatch,
  onRematch,
  onExit,
}: FpsHudProps) {
  const [showLoadout, setShowLoadout] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [editingMobileLayout, setEditingMobileLayout] = useState(false);

  useEffect(() => {
    if (showControls) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === controls.keybinds.loadout) {
        setShowLoadout((prev) => !prev);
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
  }, [controls.keybinds.loadout, controls.keybinds.scoreboard, showControls]);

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
  const isLowAmmo = !spec.isMelee && spec.magSize > 0 && self.ammoInMag <= Math.ceil(spec.magSize * 0.25);
  const sortedBoard = [...frame.combatants].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);

  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden select-none text-white">
      {/* AWP Sniper Scope Overlay (crystal-clear center lens, black outer mask!) */}
      {isAwpScoped && (
        <div className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden">
          <div className="relative h-[min(76vw,76vh)] w-[min(76vw,76vh)] rounded-full border-2 border-zinc-700 shadow-[0_0_0_9999px_rgba(0,0,0,0.96)]">
            <div className="absolute inset-x-0 top-1/2 h-px bg-black/85" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-black/85" />
            <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500" />
          </div>
        </div>
      )}

      {/* Damage Vignette + Directional Damage Arc */}
      {self.hurtIndicatorTimer > 0 && (
        <>
          <div
            className="absolute inset-0 z-10 border-[10px] border-rose-500/45 transition-opacity"
            style={{ opacity: Math.min(1, self.hurtIndicatorTimer * 1.5) }}
          />
          <div
            className="absolute left-1/2 top-1/2 z-20 h-32 w-32 -translate-x-1/2 -translate-y-1/2"
            style={{
              opacity: Math.min(1, self.hurtIndicatorTimer * 1.6),
              transform: `translate(-50%, -50%) rotate(${-self.hurtAngleRad}rad)`,
            }}
          >
            <div className="mx-auto h-2 w-12 rounded-full bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.9)]" />
          </div>
        </>
      )}

      {/* Dynamic Crosshair + 3-State Hitmarker + Reload Progress Ring */}
      {self.alive && !isAwpScoped && (
        <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(-50%, calc(-100% - ${dynamicGap}px))` }} className="absolute left-1/2 top-0 h-2.5 w-[2px]" />
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(-50%, ${dynamicGap}px)` }} className="absolute left-1/2 top-0 h-2.5 w-[2px]" />
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(calc(-100% - ${dynamicGap}px), -50%)` }} className="absolute left-0 top-1/2 h-[2px] w-2.5" />
          <div style={{ backgroundColor: controls.crosshairColor, transform: `translate(${dynamicGap}px, -50%)` }} className="absolute left-0 top-1/2 h-[2px] w-2.5" />

          {self.reloadTimer > 0 && (
            <svg className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeDasharray="94.25"
                strokeDashoffset={94.25 * (1 - reloadPct)}
              />
            </svg>
          )}

          {frame.hitMarkerTimer > 0 && (
            <div
              className="relative h-7 w-7"
              style={{
                transform: `scale(${frame.hitMarkerKill ? 1.25 : frame.hitMarkerHeadshot ? 1.12 : 1})`,
              }}
            >
              <span
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 ${
                  frame.hitMarkerKill
                    ? "h-5 w-[2.5px] bg-rose-500"
                    : frame.hitMarkerHeadshot
                      ? "h-5 w-[2.5px] bg-amber-400"
                      : "h-4 w-[2px] bg-white"
                }`}
              />
              <span
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 ${
                  frame.hitMarkerKill
                    ? "h-5 w-[2.5px] bg-rose-500"
                    : frame.hitMarkerHeadshot
                      ? "h-5 w-[2.5px] bg-amber-400"
                      : "h-4 w-[2px] bg-white"
                }`}
              />
              {frame.lastHitDamage > 0 && (
                <span
                  className={`absolute left-7 top-1/2 -translate-y-1/2 whitespace-nowrap font-mono text-[11px] font-black drop-shadow ${
                    frame.hitMarkerKill
                      ? "text-rose-400"
                      : frame.hitMarkerHeadshot
                        ? "text-amber-300"
                        : "text-white"
                  }`}
                >
                  -{frame.lastHitDamage}{frame.hitMarkerHeadshot ? " HS" : ""}
                </span>
              )}
            </div>
          )}
        </div>
      )}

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

      {/* Top-Left Utility Buttons (Loadout / Controls / Exit) */}
      <div className="pointer-events-auto absolute left-2.5 top-2.5 z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowLoadout((v) => !v)}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-zinc-950/85 px-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-900"
        >
          <Swords className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Loadout</span>
        </button>
        <button
          type="button"
          onClick={() => setShowControls(true)}
          aria-label="FPS controls settings"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-zinc-950/85 text-zinc-200 hover:bg-zinc-900"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onExit}
          aria-label="Exit FPS arena"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-zinc-950/85 text-rose-300 hover:bg-rose-950/80"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      {/* Top-Right Killfeed */}
      <div className="absolute right-2.5 top-2.5 z-30 flex flex-col items-end gap-1">
        {frame.killFeed.map((kf) => (
          <div
            key={kf.id}
            className="flex items-center gap-1.5 rounded bg-zinc-950/80 px-2.5 py-1 font-mono text-[11px] border border-white/10"
          >
            <span className="font-semibold text-amber-300">{kf.killerName}</span>
            <span className="rounded bg-white/10 px-1 text-[9px] uppercase text-zinc-300">
              {getFpsWeaponSpec(kf.weapon).shortName}{kf.headshot ? " ★" : ""}
            </span>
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

      {/* Bottom Vitals + Weapon Hotbar + Ammo Bar (compact in short mobile landscape!) */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 flex items-end justify-between max-[540px]:bottom-1.5">
        <div className="flex flex-col items-start gap-1">
          {self.spawnShieldTimer > 0 && self.alive && (
            <span className="inline-flex items-center gap-1 rounded border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
              <Shield className="h-3 w-3" />
              SHIELD {self.spawnShieldTimer.toFixed(1)}s
            </span>
          )}
          <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-zinc-950/85 px-3 py-1.5 font-mono text-xs">
            <div>
              <span className="text-[10px] text-zinc-400">HP </span>
              <span className={`text-sm font-bold tabular-nums ${self.hp <= 30 ? "text-rose-400" : "text-emerald-400"}`}>
                {self.hp}
              </span>
            </div>
            <div className="h-3.5 w-px bg-white/15" />
            <div>
              <span className="text-[10px] text-zinc-400">ARM </span>
              <span className="text-sm font-bold tabular-nums text-sky-400">{self.armor}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          {frame.scavengerText && (
            <span className="rounded bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              {frame.scavengerText}
            </span>
          )}
          {/* 3-Slot Weapon Hotbar */}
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
                  className={`rounded border px-2 py-0.5 transition ${
                    active
                      ? "border-amber-400 bg-amber-400/20 font-bold text-amber-200"
                      : "border-white/10 bg-zinc-950/75 text-zinc-400 hover:bg-zinc-900"
                  }`}
                >
                  {item.slot} {getFpsWeaponSpec(item.id).shortName}
                </button>
              );
            })}
          </div>
          <div className={`flex items-center gap-2.5 rounded-lg border bg-zinc-950/85 px-3 py-1.5 font-mono text-xs ${isLowAmmo ? "border-amber-400/60" : "border-white/15"}`}>
            <span className="font-bold text-amber-300">{spec.shortName}</span>
            {!spec.isMelee && (
              <span className={`tabular-nums text-sm font-bold ${isLowAmmo ? "text-amber-400" : "text-white"}`}>
                {self.reloadTimer > 0 ? `RELOAD ${Math.round(reloadPct * 100)}%` : `${self.ammoInMag} / ${self.ammoReserve}`}
              </span>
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
                WASD Move · LMB Fire · RMB Scope · 1-3/Q Weapons · R Reload · B Loadout · Tab Board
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
          scoped={self.scoped}
          weaponShortName={spec.shortName}
        />
      )}

      {/* Quick Loadout Drawer (B) */}
      {showLoadout && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setShowLoadout(false)}>
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-zinc-950 p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="font-mono text-xs uppercase tracking-wider text-amber-400">Switch Primary Weapon</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FPS_PRIMARY_WEAPON_IDS.map((wid) => {
                const ws = getFpsWeaponSpec(wid);
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => { onSelectPrimary(wid); setShowLoadout(false); }}
                    className={`rounded-lg border p-2.5 text-left ${
                      self.loadout.primary === wid
                        ? "border-amber-400 bg-amber-400/15"
                        : "border-white/10 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <p className="font-mono text-xs font-bold">{ws.shortName}</p>
                    <p className="mt-0.5 text-[10px] text-zinc-400">DMG {ws.damage} · MAG {ws.magSize}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab Scoreboard */}
      {showScoreboard && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-zinc-950/95 p-4 font-mono text-xs shadow-2xl">
            <p className="mb-2 text-amber-400 font-bold uppercase">Scoreboard · {frame.config.mode}</p>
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
