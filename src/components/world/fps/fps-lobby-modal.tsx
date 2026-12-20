"use client";

import { useState } from "react";
import {
  ChevronRight,
  Crosshair,
  Map as MapIcon,
  Shield,
  SlidersHorizontal,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { FpsWeaponIcon } from "@/components/world/fps/fps-icons";
import {
  FpsLeaderboardPanel,
  FpsPlayerFaceAvatar,
} from "@/components/world/fps/fps-leaderboard-panel";
import { FpsLobbyLoadoutTab } from "@/components/world/fps/fps-lobby-loadout-tab";
import { FpsMapBlueprint } from "@/components/world/fps/fps-map-blueprint";
import type { FpsLeaderboardEntry } from "@/lib/world/fps/fps-leaderboard-types";
import { FPS_MAP_LIST, FPS_MAPS } from "@/lib/world/fps/fps-maps";
import type {
  FpsBotDifficulty,
  FpsGameMode,
  FpsMapId,
  FpsMatchConfig,
  FpsPrimaryWeaponId,
  FpsRealtimeLobbyEvent,
  FpsRuleset,
  FpsSecondaryWeaponId,
} from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";

interface FpsLobbyModalProps {
  open: boolean;
  onClose: () => void;
  onDeploy: (config: FpsMatchConfig) => void;
  onOpenControls: () => void;
  liveRooms: readonly FpsRealtimeLobbyEvent[];
  onJoinRoom: (
    room: FpsRealtimeLobbyEvent,
    primary: FpsPrimaryWeaponId,
    secondary?: FpsSecondaryWeaponId,
  ) => void;
  onHostRoom: (config: FpsMatchConfig) => void;
  leaderboardEntries: readonly FpsLeaderboardEntry[];
  leaderboardLoading: boolean;
  currentUserId: string;
  onRefreshLeaderboard: () => void;
}

type LobbyTabId = "play" | "loadout" | "leaderboard";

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
  const [activeTab, setActiveTab] = useState<LobbyTabId>("play");
  const [mapId, setMapId] = useState<FpsMapId>("cs_canyon");
  const [mode, setMode] = useState<FpsGameMode>("ffa");
  const [ruleset, setRuleset] = useState<FpsRuleset>("deathmatch");
  const [difficulty, setDifficulty] = useState<FpsBotDifficulty>("veteran");
  const [botCount, setBotCount] = useState(5);
  const [primary, setPrimary] = useState<FpsPrimaryWeaponId>("ak47");
  const [secondary, setSecondary] = useState<FpsSecondaryWeaponId>("deagle");

  if (!open) return null;

  const selectedMap = FPS_MAPS[mapId];
  const primarySpec = getFpsWeaponSpec(primary);
  const secondarySpec = getFpsWeaponSpec(secondary);
  const selfEntry = leaderboardEntries.find((e) => e.userId === currentUserId) ?? null;

  const effectiveRuleset: FpsRuleset = mode === "1v1" ? ruleset : "deathmatch";
  const buildConfig = (isMultiplayer: boolean): FpsMatchConfig => ({
    mode,
    ruleset: effectiveRuleset,
    mapId,
    difficulty,
    botCount: mode === "1v1" ? 1 : botCount,
    targetScore:
      mode === "1v1"
        ? effectiveRuleset === "elimination"
          ? 7
          : 10
        : mode === "tdm"
          ? 30
          : 20,
    timeLimitSec: mode === "1v1" ? 180 : mode === "tdm" ? 300 : 240,
    loadout: { primary, secondary },
    isMultiplayer,
    isHost: isMultiplayer,
    roomId: isMultiplayer ? `fps-${Date.now().toString(36)}` : undefined,
  });

  return (
    <div className="pointer-events-auto absolute inset-0 z-[60] flex flex-col overflow-hidden bg-zinc-950/95 text-zinc-100 backdrop-blur-md">
      {/* Top Command Navigation Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black/50 px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-400">
              <Crosshair className="h-4 w-4" />
            </div>
            <div className="hidden sm:block">
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                OJT Tactical Arena
              </h2>
              <p className="font-mono text-[10px] text-zinc-400">
                {selectedMap.code} · {mode.toUpperCase()}
              </p>
            </div>
          </div>

          {/* Primary Nav Tabs */}
          <nav className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-0.5 font-mono text-[11px]">
            {(
              [
                { id: "play", label: "Play", icon: Crosshair },
                { id: "loadout", label: "Loadout", icon: Swords },
                { id: "leaderboard", label: "Ranks", icon: Trophy },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === "leaderboard") onRefreshLeaderboard();
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 font-bold transition sm:px-3 ${
                    active
                      ? "bg-amber-500 text-zinc-950"
                      : "text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === "leaderboard" && leaderboardEntries.length > 0 && (
                    <span className="hidden rounded bg-black/25 px-1 text-[9px] tabular-nums sm:inline">
                      {leaderboardEntries.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Operator Rank Pill + Controls + Close */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {selfEntry && (
            <button
              type="button"
              onClick={() => {
                setActiveTab("leaderboard");
                onRefreshLeaderboard();
              }}
              className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] py-1 pl-1 pr-3 font-mono text-[10px] transition hover:border-amber-400/50 md:flex"
            >
              <FpsPlayerFaceAvatar
                name={selfEntry.name}
                avatarStyle={selfEntry.avatarStyle}
                size="sm"
                ringClass="ring-amber-400/70"
              />
              <div className="text-left leading-tight">
                <p className="font-bold text-amber-300">{selfEntry.rankTier}</p>
                <p className="text-zinc-400 tabular-nums">
                  {selfEntry.kd.toFixed(2)} K/D · {selfEntry.wins}W
                </p>
              </div>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenControls}
            aria-label="FPS controls settings"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Controls</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close FPS lobby"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] text-zinc-200 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
        <div className="mx-auto max-w-5xl">
          {activeTab === "leaderboard" ? (
            <FpsLeaderboardPanel
              entries={leaderboardEntries}
              currentUserId={currentUserId}
              loading={leaderboardLoading}
              onRefresh={onRefreshLeaderboard}
            />
          ) : activeTab === "loadout" ? (
            <FpsLobbyLoadoutTab
              primary={primary}
              secondary={secondary}
              onSelectPrimary={setPrimary}
              onSelectSecondary={setSecondary}
            />
          ) : (
            /* Play Tab: 2-Column Command Split */
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
              {/* Left Column: Visual Tactical Map Cards + Live Teammate Rooms */}
              <div className="space-y-4">
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      <MapIcon className="h-3.5 w-3.5 text-amber-400" />
                      Select Combat Arena
                    </p>
                    <span className="font-mono text-[10px] text-emerald-400">
                      Classic CS Buy Zones Active
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {FPS_MAP_LIST.map((m) => {
                      const active = mapId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMapId(m.id)}
                          className={`flex flex-col gap-2 rounded-xl border p-2.5 text-left transition ${
                            active
                              ? "border-amber-400 bg-amber-400/10 text-white"
                              : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:bg-white/[0.06]"
                          }`}
                        >
                          <FpsMapBlueprint mapId={m.id} active={active} />
                          <div className="px-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold">{m.name}</span>
                              {active && (
                                <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-300">
                                  Selected
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[10px] text-zinc-400">{m.subtitle}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Live Teammate Rooms */}
                <section className="space-y-2">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    <Users className="h-3.5 w-3.5" />
                    Live Teammate Rooms
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[10px] tabular-nums">
                      {liveRooms.length}
                    </span>
                  </p>
                  {liveRooms.length === 0 ? (
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-xs text-zinc-400">
                      <span>No open teammate rooms right now. Host one to play live!</span>
                      <button
                        type="button"
                        onClick={() => onHostRoom(buildConfig(true))}
                        className="shrink-0 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Host Room
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {liveRooms.map((room) => (
                        <div
                          key={room.roomId}
                          className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{room.hostName}&apos;s Room</p>
                            <p className="font-mono text-[10px] uppercase text-emerald-300">
                              {room.mapId ?? "cs_deathmap"} · {room.mode} · {room.ruleset} · {room.playerIds.length} online
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onJoinRoom(room, primary, secondary)}
                            className="h-8 rounded-lg bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                          >
                            Join
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right Column: Match Config & Loadout Quick-Card */}
              <div className="space-y-4 rounded-xl border border-white/10 bg-black/40 p-3.5 sm:p-4">
                {/* Active Loadout Quick-Jump Card */}
                <button
                  type="button"
                  onClick={() => setActiveTab("loadout")}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-amber-400/60 hover:bg-amber-400/10"
                >
                  <div className="flex items-center gap-3">
                    <FpsWeaponIcon weapon={primary} className="h-7 w-16 text-amber-200" />
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                        Starting Loadout
                      </p>
                      <p className="font-mono text-xs font-bold text-white">
                        {primarySpec.shortName}{" "}
                        <span className="text-zinc-500">+</span>{" "}
                        <span className="text-sky-300">{secondarySpec.shortName}</span>
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-amber-300">
                    Change
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>

                {/* Match Mode */}
                <div className="space-y-2">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Match Mode
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "1v1", label: "1v1 Duel", sub: "FT10 / FT7" },
                        { id: "ffa", label: "Free-For-All", sub: "20 Kills" },
                        { id: "tdm", label: "Team DM", sub: "4v4 · 30" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                          mode === m.id
                            ? "border-amber-400 bg-amber-400/15 text-white"
                            : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/10"
                        }`}
                      >
                        <span className="text-xs font-bold">{m.label}</span>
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
                      className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${
                        ruleset === "deathmatch"
                          ? "border-amber-400 bg-amber-400/15 text-amber-200"
                          : "border-white/10 bg-white/[0.03] text-zinc-300"
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Deathmatch
                    </button>
                    <button
                      type="button"
                      onClick={() => setRuleset("elimination")}
                      className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${
                        ruleset === "elimination"
                          ? "border-amber-400 bg-amber-400/15 text-amber-200"
                          : "border-white/10 bg-white/[0.03] text-zinc-300"
                      }`}
                    >
                      <Shield className="h-3.5 w-3.5" />
                      1-Life (FT7)
                    </button>
                  </div>
                )}

                {/* Bot Skill Tier */}
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Bot Skill Tier
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["rookie", "veteran", "global"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficulty(d)}
                        className={`h-9 rounded-lg border font-mono text-[11px] font-bold capitalize transition ${
                          difficulty === d
                            ? "border-amber-400 bg-amber-400/15 text-amber-200"
                            : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/10"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bot Backfill */}
                {mode !== "1v1" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="uppercase tracking-wider text-zinc-400">Bot Backfill</span>
                      <span className="font-bold text-amber-300">{botCount} bots</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={7}
                      step={1}
                      value={botCount}
                      onChange={(e) => setBotCount(Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Pinned Adaptive Bottom Deploy Bar (Thumb-Friendly on Mobile & Clean on Desktop) */}
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-black/65 px-3 py-2.5 sm:px-5">
        <div className="hidden items-center gap-2 font-mono text-[11px] text-zinc-300 sm:flex">
          <span className="font-bold text-white">{selectedMap.name}</span>
          <span className="text-zinc-600">·</span>
          <span className="uppercase text-amber-300">{mode}</span>
          <span className="text-zinc-600">·</span>
          <span>
            {primarySpec.shortName} + {secondarySpec.shortName}
          </span>
        </div>
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => onHostRoom(buildConfig(true))}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-95 sm:flex-none"
          >
            <Users className="h-4 w-4" />
            Host Live
          </button>
          <button
            type="button"
            onClick={() => onDeploy(buildConfig(false))}
            className="inline-flex h-10 flex-[1.3] items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-5 text-xs font-black uppercase tracking-wider text-zinc-950 transition hover:bg-amber-400 active:scale-95 sm:flex-none"
          >
            <Crosshair className="h-4 w-4" />
            Deploy
          </button>
        </div>
      </footer>
    </div>
  );
}
