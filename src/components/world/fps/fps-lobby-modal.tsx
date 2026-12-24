"use client";

import { useState } from "react";
import {
  ChevronRight,
  Crosshair,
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tactical Arena Lobby"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-[#070B14]/72 p-2.5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.6rem,env(safe-area-inset-right))] sm:p-5 [@media(max-height:520px)]:p-1.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl [@media(max-height:520px)]:max-h-[96dvh]"
      >
      {/* Top Command Bar — flat hairlines, underline active tabs, compact in landscape */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0B0F18] px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <div className="flex shrink-0 items-center gap-2 py-2.5 [@media(max-height:520px)]:py-1.5">
            <Crosshair className="h-4 w-4 text-amber-400" />
            <span className="hidden text-xs font-bold uppercase tracking-[0.14em] text-white sm:inline">
              Tactical Arena
            </span>
          </div>

          <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto font-mono text-[11px] [scrollbar-width:none] sm:gap-2">
            {(
              [
                { id: "play", label: "Play", icon: Crosshair },
                { id: "loadout", label: "Armory", icon: Swords },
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
                  className={`inline-flex h-10 shrink-0 touch-manipulation items-center gap-1.5 border-b-2 px-2 font-semibold uppercase tracking-wider transition [@media(max-height:520px)]:h-8 sm:px-3 ${
                    active
                      ? "border-amber-400 text-white"
                      : "border-transparent text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-200"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-amber-400" : "text-zinc-500"}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {selfEntry && (
            <button
              type="button"
              onClick={() => {
                setActiveTab("leaderboard");
                onRefreshLeaderboard();
              }}
              className="hidden items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] py-1 pl-1.5 pr-2.5 font-mono text-[10px] transition hover:border-white/25 md:flex"
            >
              <FpsPlayerFaceAvatar
                name={selfEntry.name}
                avatarStyle={selfEntry.avatarStyle}
                size="sm"
                ringClass="ring-white/20"
              />
              <div className="text-left leading-tight">
                <p className="font-semibold text-white">{selfEntry.rankTier}</p>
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
            className="inline-flex h-9 touch-manipulation items-center gap-1.5 rounded-md border border-white/10 px-2.5 text-xs font-medium text-zinc-300 transition [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/8 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Controls</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close FPS lobby"
            className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-md border border-white/10 text-zinc-300 transition [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] [@media(max-height:520px)]:py-2 sm:px-6 sm:py-5">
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
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr] lg:gap-8 [@media(max-height:520px)]:grid-cols-[1.2fr_1fr] [@media(max-height:520px)]:gap-4">
              {/* Left: Map Selection & Live Rooms (flat sections, zero nested card walls) */}
              <div className="min-w-0 space-y-5 [@media(max-height:520px)]:space-y-3">
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                      Arena
                    </p>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {selectedMap.code}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {FPS_MAP_LIST.map((m) => {
                      const active = mapId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMapId(m.id)}
                          className={`flex flex-col gap-2 rounded-lg border p-2 text-left transition ${
                            active
                              ? "border-amber-400/80 bg-amber-400/[0.07] text-white"
                              : "border-white/10 bg-white/[0.02] text-zinc-300 hover:border-white/25 hover:bg-white/[0.04]"
                          }`}
                        >
                          <FpsMapBlueprint mapId={m.id} active={active} />
                          <div className="px-0.5">
                            <p className="text-xs font-semibold text-white">{m.name}</p>
                            <p className="mt-0.5 line-clamp-1 text-[10px] text-zinc-400">{m.subtitle}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Live Teammate Rooms */}
                <section className="space-y-2 border-t border-white/10 pt-4 [@media(max-height:520px)]:pt-2.5">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                      <span className={`h-1.5 w-1.5 rounded-full ${liveRooms.length > 0 ? "bg-emerald-400" : "bg-zinc-600"}`} />
                      Live Rooms
                    </p>
                    <span className="font-mono text-[10px] tabular-nums text-zinc-500">
                      {liveRooms.length} active
                    </span>
                  </div>
                  {liveRooms.length === 0 ? (
                    <p className="py-1.5 text-xs text-zinc-500">
                      No open teammate matches. Use <span className="text-zinc-300">Host Live</span> below to start one.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/10 rounded-lg border border-white/10 bg-white/[0.02]">
                      {liveRooms.map((room) => (
                        <div
                          key={room.roomId}
                          className="flex items-center justify-between px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">{room.hostName}&apos;s Match</p>
                            <p className="font-mono text-[10px] uppercase text-zinc-400">
                              {room.mapId ?? "cs_deathmap"} · {room.mode} · {room.playerIds.length} online
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onJoinRoom(room, primary, secondary)}
                            className="h-7 shrink-0 rounded bg-emerald-500 px-3 text-[11px] font-bold text-zinc-950 transition hover:bg-emerald-400"
                          >
                            Join
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right: Match Configuration (clean hairline dividers, no nested box walls) */}
              <div className="min-w-0 space-y-4 border-t border-white/10 pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 [@media(max-height:520px)]:space-y-3 [@media(max-height:520px)]:border-l [@media(max-height:520px)]:border-t-0 [@media(max-height:520px)]:pl-4 [@media(max-height:520px)]:pt-0">
                {/* Starting Loadout Row */}
                <button
                  type="button"
                  onClick={() => setActiveTab("loadout")}
                  className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2.5 text-left transition hover:border-amber-400/50 hover:bg-white/[0.05]"
                >
                  <div className="flex items-center gap-3">
                    <FpsWeaponIcon weapon={primary} className="h-6 w-14 text-zinc-100" />
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-zinc-500">
                        Loadout
                      </p>
                      <p className="font-mono text-xs font-semibold text-white">
                        {primarySpec.shortName}{" "}
                        <span className="text-zinc-600">/</span>{" "}
                        <span className="text-zinc-300">{secondarySpec.shortName}</span>
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-500" />
                </button>

                {/* Match Mode */}
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    Mode
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "1v1", label: "1v1 Duel", sub: "FT10" },
                        { id: "ffa", label: "FFA", sub: "20 Kills" },
                        { id: "tdm", label: "Team DM", sub: "4v4" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={`flex flex-col items-start rounded-md border px-2.5 py-2 text-left transition ${
                          mode === m.id
                            ? "border-amber-400 bg-amber-400/12 text-white"
                            : "border-white/10 bg-transparent text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                        }`}
                      >
                        <span className="text-xs font-semibold">{m.label}</span>
                        <span className="font-mono text-[10px] text-zinc-500">{m.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1v1 Ruleset Toggle */}
                {mode === "1v1" && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRuleset("deathmatch")}
                      className={`flex h-8 items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition ${
                        ruleset === "deathmatch"
                          ? "border-amber-400 bg-amber-400/12 text-white"
                          : "border-white/10 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5" />
                      Deathmatch
                    </button>
                    <button
                      type="button"
                      onClick={() => setRuleset("elimination")}
                      className={`flex h-8 items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition ${
                        ruleset === "elimination"
                          ? "border-amber-400 bg-amber-400/12 text-white"
                          : "border-white/10 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <Shield className="h-3.5 w-3.5" />
                      1-Life (FT7)
                    </button>
                  </div>
                )}

                {/* Bot Skill Tier */}
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    Bot Skill
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["rookie", "veteran", "global"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficulty(d)}
                        className={`h-8 rounded-md border font-mono text-[11px] font-semibold capitalize transition ${
                          difficulty === d
                            ? "border-amber-400 bg-amber-400/12 text-white"
                            : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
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
                      <span className="uppercase tracking-[0.14em] text-zinc-400">Bots</span>
                      <span className="font-semibold tabular-nums text-zinc-200">{botCount}</span>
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

      {/* Pinned Bottom Deploy Bar (safe-area aware, compact in landscape) */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#08090C]/95 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] [@media(max-height:520px)]:py-1.5 sm:px-6">
        <div className="hidden items-center gap-2 font-mono text-[11px] text-zinc-400 sm:flex">
          <span className="font-semibold text-white">{selectedMap.name}</span>
          <span className="text-zinc-600">/</span>
          <span className="uppercase text-amber-400">{mode}</span>
          <span className="text-zinc-600">/</span>
          <span>
            {primarySpec.shortName} + {secondarySpec.shortName}
          </span>
        </div>
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => onHostRoom(buildConfig(true))}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-white/15 bg-white/[0.04] px-4 text-xs font-semibold text-zinc-100 transition hover:bg-white/10 active:scale-95 sm:flex-none"
          >
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            Host Live
          </button>
          <button
            type="button"
            onClick={() => onDeploy(buildConfig(false))}
            className="inline-flex h-9 flex-[1.3] items-center justify-center gap-1.5 rounded-md bg-amber-500 px-5 text-xs font-bold uppercase tracking-wider text-zinc-950 transition hover:bg-amber-400 active:scale-95 sm:flex-none"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Deploy
          </button>
        </div>
      </footer>
      </div>
    </div>
  );
}
