"use client";

import { useState } from "react";
import { Crosshair, Map as MapIcon, Shield, SlidersHorizontal, Swords, Trophy, Users, X } from "lucide-react";
import { FpsLeaderboardPanel } from "@/components/world/fps/fps-leaderboard-panel";
import type { FpsLeaderboardEntry } from "@/lib/world/fps/fps-leaderboard-types";
import { FPS_MAP_LIST } from "@/lib/world/fps/fps-maps";
import type {
  FpsBotDifficulty,
  FpsGameMode,
  FpsMapId,
  FpsMatchConfig,
  FpsPrimaryWeaponId,
  FpsRealtimeLobbyEvent,
  FpsRuleset,
} from "@/lib/world/fps/fps-types";
import { FPS_PRIMARY_WEAPON_IDS, getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsLobbyModalProps {
  open: boolean;
  onClose: () => void;
  onDeploy: (config: FpsMatchConfig) => void;
  onOpenControls: () => void;
  liveRooms: readonly FpsRealtimeLobbyEvent[];
  onJoinRoom: (room: FpsRealtimeLobbyEvent, primary: FpsPrimaryWeaponId) => void;
  onHostRoom: (config: FpsMatchConfig) => void;
  leaderboardEntries: readonly FpsLeaderboardEntry[];
  leaderboardLoading: boolean;
  currentUserId: string;
  onRefreshLeaderboard: () => void;
}

export function FpsLobbyModal({
  open,
  onClose,
  onDeploy,
  onOpenControls,
  liveRooms,
  onJoinRoom,
  onHostRoom,
  leaderboardEntries,
  leaderboardLoading,
  currentUserId,
  onRefreshLeaderboard,
}: FpsLobbyModalProps) {
  const [activeTab, setActiveTab] = useState<"play" | "leaderboard">("play");
  const [mapId, setMapId] = useState<FpsMapId>("cs_canyon");
  const [mode, setMode] = useState<FpsGameMode>("ffa");
  const [ruleset, setRuleset] = useState<FpsRuleset>("deathmatch");
  const [difficulty, setDifficulty] = useState<FpsBotDifficulty>("veteran");
  const [botCount, setBotCount] = useState(5);
  const [primary, setPrimary] = useState<FpsPrimaryWeaponId>("ak47");

  if (!open) return null;

  const effectiveRuleset: FpsRuleset = mode === "1v1" ? ruleset : "deathmatch";
  const buildConfig = (isMultiplayer: boolean): FpsMatchConfig => ({
    mode,
    ruleset: effectiveRuleset,
    mapId,
    difficulty,
    botCount: mode === "1v1" ? 1 : botCount,
    targetScore:
      mode === "1v1"
        ? effectiveRuleset === "elimination" ? 7 : 10
        : mode === "tdm" ? 30 : 20,
    timeLimitSec: mode === "1v1" ? 180 : mode === "tdm" ? 300 : 240,
    loadout: { primary, secondary: "deagle" },
    isMultiplayer,
    isHost: isMultiplayer,
    roomId: isMultiplayer ? `fps-${Date.now().toString(36)}` : undefined,
  });

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-white/15 bg-zinc-950 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              <Crosshair className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">OJT Deathmap Arena</h2>
              <p className="font-mono text-[11px] text-zinc-400">
                90m × 90m CS_DEATHMAP · DESERT COMPOUND
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenControls}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
              Controls
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close FPS lobby"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Strip: Deploy vs Player Leaderboard */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-black/30 px-4 py-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("play")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-semibold transition ${
              activeTab === "play"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            Deploy
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("leaderboard");
              onRefreshLeaderboard();
            }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-semibold transition ${
              activeTab === "leaderboard"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Leaderboard
            {leaderboardEntries.length > 0 && (
              <span className="rounded bg-black/25 px-1.5 py-0.2 text-[10px] tabular-nums">
                {leaderboardEntries.length}
              </span>
            )}
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-4 text-xs">
          {activeTab === "leaderboard" ? (
            <FpsLeaderboardPanel
              entries={leaderboardEntries}
              currentUserId={currentUserId}
              loading={leaderboardLoading}
              onRefresh={onRefreshLeaderboard}
            />
          ) : (
            <>
          {/* Arena Map Selector */}
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              <MapIcon className="h-3.5 w-3.5 text-amber-400" />
              Arena Map
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FPS_MAP_LIST.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMapId(m.id)}
                  className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                    mapId === m.id
                      ? "border-amber-400 bg-amber-400/15 text-white"
                      : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{m.name}</span>
                    <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                      {m.code}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[10px] text-zinc-400">{m.subtitle}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Match Mode
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "1v1", label: "1v1 Duel", sub: "First to 10 / 7 Rds" },
                  { id: "ffa", label: "Free-For-All", sub: "First to 20 Kills" },
                  { id: "tdm", label: "Team DM", sub: "4v4 · First to 30" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                    mode === m.id
                      ? "border-amber-400 bg-amber-400/15 text-white"
                      : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  <span className="text-xs font-semibold">{m.label}</span>
                  <span className="mt-0.5 font-mono text-[10px] text-zinc-400">{m.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 1v1 Ruleset Toggle */}
          {mode === "1v1" && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRuleset("deathmatch")}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border font-medium ${
                  ruleset === "deathmatch"
                    ? "border-amber-400 bg-amber-400/15 text-amber-200"
                    : "border-white/10 bg-white/5 text-zinc-300"
                }`}
              >
                <Swords className="h-3.5 w-3.5" />
                Deathmatch (Respawn)
              </button>
              <button
                type="button"
                onClick={() => setRuleset("elimination")}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border font-medium ${
                  ruleset === "elimination"
                    ? "border-amber-400 bg-amber-400/15 text-amber-200"
                    : "border-white/10 bg-white/5 text-zinc-300"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                1-Life Elimination (FT7)
              </button>
            </div>
          )}

          {/* Starting Weapon Loadout */}
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Starting Primary (+ Deagle &amp; Knife)
            </p>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {FPS_PRIMARY_WEAPON_IDS.map((wid) => {
                const spec = getFpsWeaponSpec(wid);
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => setPrimary(wid)}
                    className={`flex flex-col items-center rounded-lg border px-2 py-2 text-center transition ${
                      primary === wid
                        ? "border-amber-400 bg-amber-400/15 text-white"
                        : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    <span className="font-mono text-[11px] font-bold">{spec.shortName}</span>
                    <span className="mt-0.5 text-[10px] text-zinc-400">
                      DMG {spec.damage}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bot Difficulty & Count */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Bot Skill Tier
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(["rookie", "veteran", "global"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`h-9 rounded-lg border text-[11px] font-semibold capitalize ${
                      difficulty === d
                        ? "border-amber-400 bg-amber-400/15 text-amber-200"
                        : "border-white/10 bg-white/5 text-zinc-300"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {mode !== "1v1" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    Bot Backfill
                  </p>
                  <span className="font-mono text-amber-300">{botCount} bots</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={7}
                  step={1}
                  value={botCount}
                  onChange={(e) => setBotCount(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-400"
                />
              </div>
            )}
          </div>

          {/* Live Multiplayer Rooms */}
          {liveRooms.length > 0 && (
            <div className="space-y-1.5 border-t border-white/10 pt-3">
              <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                <Users className="h-3.5 w-3.5" />
                Live Teammate Rooms
              </p>
              <div className="space-y-1.5">
                {liveRooms.map((room) => (
                  <div
                    key={room.roomId}
                    className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold text-white">{room.hostName}&apos;s Match</p>
                      <p className="font-mono text-[10px] uppercase text-emerald-300">
                        {room.mode} · {room.ruleset} · {room.playerIds.length} online
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinRoom(room, primary)}
                      className="h-8 rounded-md bg-emerald-500 px-3 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Footer CTAs */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 bg-black/40 px-4 py-3">
          <button
            type="button"
            onClick={() => onHostRoom(buildConfig(true))}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Users className="h-4 w-4" />
            Host Live Room
          </button>
          <button
            type="button"
            onClick={() => onDeploy(buildConfig(false))}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-amber-500 px-5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
          >
            <Crosshair className="h-4 w-4" />
            Deploy Solo vs Bots
          </button>
        </div>
      </div>
    </div>
  );
}
