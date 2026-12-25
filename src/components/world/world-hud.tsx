"use client";

import {
  Activity, Armchair, Clock, CloudRain, Coffee, Eye, Flame, Hand, HelpCircle,
  Map as MapIcon, Maximize2, Menu, MessageCircle, Minimize2, Moon, Music, Music2,
  PartyPopper, RotateCcw, RotateCw, SlidersHorizontal, Smile, Sparkles,
  Sun, Sunrise, Sunset, Timer, Video, VolumeX, X, Zap,
} from "lucide-react";
import { memo, useEffect, useState } from "react";
import { WorldAudioVolumeSliders, useWorldAudioSettings } from "@/components/world/world-audio-controls";
import { WorldGrindWalletButton } from "@/components/world/world-grind-modal";
import type { WorldCameraMode, WorldEmoteId, WorldSkyMood, WorldSoundscape } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const SKY_LABELS: Record<WorldSkyMood, string> = { live: "Live", dawn: "Dawn", day: "Day", uwian: "Sunset", night: "Night" };
const CAMERA_LABELS: Record<WorldCameraMode, string> = { orbit: "Orbit", follow: "Follow", close: "Close", "first-person": "1st" };
const SOUNDSCAPE_LABELS: Record<WorldSoundscape, string> = { off: "Off", rain: "Rain", campfire: "Fire", lofi: "Island" };
const SOUNDSCAPE_MODES: readonly WorldSoundscape[] = ["lofi", "rain", "campfire", "off"];

export const WORLD_EMOTES: ReadonlyArray<{
  id: WorldEmoteId;
  label: string;
  keyNum: string;
  icon: typeof Hand;
}> = [
  { id: "wave", label: "Wave", keyNum: "1", icon: Hand },
  { id: "cheer", label: "Cheer", keyNum: "2", icon: PartyPopper },
  { id: "coffee", label: "Coffee", keyNum: "3", icon: Coffee },
  { id: "focus", label: "Focus", keyNum: "4", icon: Zap },
  { id: "help", label: "Help", keyNum: "5", icon: HelpCircle },
  { id: "uwian", label: "Uwian", keyNum: "6", icon: Sparkles },
  { id: "dance", label: "Dance", keyNum: "7", icon: Music },
  { id: "stretch", label: "Stretch", keyNum: "8", icon: Activity },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface WorldFloatingTopHudProps {
  onlineCount: number;
  fpsReadout: string | number | null;
  skyMood: WorldSkyMood;
  cameraMode: WorldCameraMode;
  soundscape: WorldSoundscape;
  focusSecondsLeft: number | null;
  drawerOpen: boolean;
  isInShop?: boolean;
  hasUnreadActivity: boolean;
  isFullView: boolean;
  isLandscapeMode: boolean;
  isCompactLandscape?: boolean;
  onCycleSkyMood: () => void;
  onCycleCamera: () => void;
  onResetCamera?: () => void;
  onCycleSoundscape: () => void;
  onSelectSoundscape?: (mode: WorldSoundscape) => void;
  onToggleFocusTimer: () => void;
  onToggleFullView: () => void;
  onToggleLandscapeView: () => void;
  onOpenMap?: () => void;
  onOpenTeam: () => void;
  onToggleDrawer: () => void;
  grindSummary?: { pesos: number; level: number; winStreak: number; readyCount: number };
  onOpenGrind?: () => void;
}

const SKY_ICONS: Record<WorldSkyMood, typeof Clock> = { dawn: Sunrise, day: Sun, uwian: Sunset, night: Moon, live: Clock };

export const WorldFloatingTopHud = memo(function WorldFloatingTopHud({
  onlineCount,
  fpsReadout,
  skyMood,
  cameraMode,
  soundscape,
  focusSecondsLeft,
  drawerOpen,
  isInShop = false,
  hasUnreadActivity,
  isFullView,
  isLandscapeMode,
  isCompactLandscape = false,
  onCycleSkyMood,
  onCycleCamera,
  onResetCamera,
  onCycleSoundscape,
  onSelectSoundscape,
  onToggleFocusTimer,
  onToggleFullView,
  onToggleLandscapeView,
  onOpenMap,
  onOpenTeam,
  onToggleDrawer,
  grindSummary,
  onOpenGrind,
}: WorldFloatingTopHudProps) {
  const [openMenu, setOpenMenu] = useState<"view" | "audio" | null>(null);
  const viewOpen = openMenu === "view";
  const audioOpen = openMenu === "audio";
  const audioVol = useWorldAudioSettings();
  const isEffectivelyMuted = soundscape === "off" || audioVol.muted || audioVol.master <= 0.001;

  useEffect(() => {
    if (!openMenu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenMenu(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenu]);
  const SkyIcon = SKY_ICONS[skyMood];

  return (
    <>
      {openMenu ? (
        <div
          aria-hidden="true"
          onClick={() => setOpenMenu(null)}
          className="pointer-events-auto fixed inset-0 z-20"
        />
      ) : null}
      <div
        className={cn(
          "pointer-events-none absolute right-2.5 left-2.5 z-30 flex items-center justify-between gap-2",
          isCompactLandscape
            ? "top-1.5 right-[max(0.5rem,env(safe-area-inset-right))] left-[max(0.5rem,env(safe-area-inset-left))]"
            : "top-2.5",
        )}
      >
      {/* Top-Left Quiet Status & Grind Bar */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <div className="flex items-center gap-0.5 rounded-lg border border-border/80 bg-surface/94 p-0.5 shadow-[var(--shadow-popover)]">
          <button
            type="button"
            onClick={onOpenTeam}
            title="Team on island"
            aria-label={`${onlineCount} online on island — open team list`}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 font-mono text-[11px] font-medium text-foreground transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="tabular-nums">{onlineCount}</span>
          </button>

          {!isInShop && onOpenMap ? (
            <>
              <span
                aria-hidden="true"
                className={cn("h-3.5 w-px bg-border/70", isCompactLandscape ? "" : "md:hidden")}
              />
              <button
                type="button"
                onClick={onOpenMap}
                title="Open city map"
                aria-label="Open city map"
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isCompactLandscape ? "" : "md:hidden",
                )}
              >
                <MapIcon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden min-[420px]:inline">Map</span>
              </button>
            </>
          ) : null}

          {fpsReadout !== null ? (
            <>
              <span aria-hidden="true" className="h-3.5 w-px bg-border/70" />
              <span className="inline-flex h-7 items-center px-2 font-mono text-[10.5px] text-muted-foreground tabular-nums">
                {typeof fpsReadout === "number" ? `${fpsReadout} FPS` : fpsReadout}
              </span>
            </>
          ) : null}

          {focusSecondsLeft !== null ? (
            <>
              <span aria-hidden="true" className="h-3.5 w-px bg-border/70" />
              <button
                type="button"
                onClick={onToggleFocusTimer}
                title="Stop Focus Sprint"
                className="inline-flex h-7 items-center gap-1 rounded-md px-2 font-mono text-[11px] font-medium text-emerald-600 tabular-nums transition-colors duration-120 hover:bg-subtle dark:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Timer className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                {formatTimer(focusSecondsLeft)}
              </button>
            </>
          ) : null}
        </div>

        {grindSummary && onOpenGrind ? (
          <WorldGrindWalletButton {...grindSummary} onClick={onOpenGrind} />
        ) : null}
      </div>

      {/* Top-Right Compact Toolbar (View · Sound · Menu) */}
      <div className="pointer-events-auto relative flex items-center gap-0.5 rounded-lg border border-border/80 bg-surface/94 p-0.5 shadow-[var(--shadow-popover)]">
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === "view" ? null : "view"))}
          aria-expanded={viewOpen}
          aria-label="Quick view controls"
          title={`View · ${SKY_LABELS[skyMood]} · ${CAMERA_LABELS[cameraMode]}`}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            viewOpen || cameraMode === "first-person" || isFullView
              ? "bg-subtle text-foreground"
              : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          {cameraMode === "first-person" ? (
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{cameraMode === "first-person" ? "1st Person" : "View"}</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === "audio" ? null : "audio"))}
          aria-expanded={audioOpen}
          title={`Sound: ${SOUNDSCAPE_LABELS[soundscape]}`}
          aria-label={`Sound & volume (${SOUNDSCAPE_LABELS[soundscape]})`}
          className={cn(
            "inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            audioOpen
              ? "bg-subtle text-foreground"
              : !isEffectivelyMuted
                ? "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle"
                : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          {isEffectivelyMuted ? (
            <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          ) : soundscape === "rain" ? (
            <CloudRain className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          ) : soundscape === "campfire" ? (
            <Flame className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Music2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>

        <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-border/75" />

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            onToggleDrawer();
          }}
          aria-pressed={drawerOpen}
          aria-label={drawerOpen ? "Close island menu" : "Open island menu"}
          title="Island menu (M)"
          className={cn(
            "relative inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            drawerOpen
              ? "bg-foreground text-surface"
              : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
          )}
        >
          {drawerOpen ? (
            <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Menu className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Menu</span>
          {hasUnreadActivity && !drawerOpen ? (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary"
            />
          ) : null}
        </button>

        {viewOpen ? (
          <div className="absolute top-9 right-0 z-40 w-48 rounded-lg border border-border bg-surface p-1 shadow-[var(--shadow-popover)]">
            <button
              type="button"
              onClick={onCycleSkyMood}
              className="flex h-8 w-full items-center justify-between rounded-md px-2 text-xs text-foreground transition-colors hover:bg-subtle"
            >
              <span className="inline-flex items-center gap-2">
                <SkyIcon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                Sky
              </span>
              <span className="font-mono text-[10.5px] text-muted-foreground">{SKY_LABELS[skyMood]}</span>
            </button>
            <button
              type="button"
              onClick={onCycleCamera}
              className="flex h-8 w-full items-center justify-between rounded-md px-2 text-xs text-foreground transition-colors hover:bg-subtle"
            >
              <span className="inline-flex items-center gap-2">
                {cameraMode === "first-person" ? (
                  <Eye className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Video className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                )}
                Camera
              </span>
              <span className="font-mono text-[10.5px] text-muted-foreground">{CAMERA_LABELS[cameraMode]}</span>
            </button>
            {onResetCamera ? (
              <button
                type="button"
                onClick={() => {
                  onResetCamera();
                  setOpenMenu(null);
                }}
                className="flex h-8 w-full items-center justify-between rounded-md px-2 text-xs text-foreground transition-colors hover:bg-subtle"
              >
                <span className="inline-flex items-center gap-2">
                  <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                  Reset View
                </span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                onToggleFullView();
                setOpenMenu(null);
              }}
              className="flex h-8 w-full items-center justify-between rounded-md px-2 text-xs text-foreground transition-colors hover:bg-subtle"
            >
              <span className="inline-flex items-center gap-2">
                {isFullView ? (
                  <Minimize2 className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                )}
                {isFullView ? "Exit Full" : "Full View"}
              </span>
              <kbd className="font-mono text-[9.5px] text-muted-foreground">F</kbd>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleLandscapeView();
                setOpenMenu(null);
              }}
              className="flex h-8 w-full items-center justify-between rounded-md px-2 text-xs text-foreground transition-colors hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hidden"
            >
              <span className="inline-flex items-center gap-2">
                <RotateCw className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                {isLandscapeMode ? "Exit Wide" : "Wide View"}
              </span>
            </button>
          </div>
        ) : null}

        {audioOpen ? (
          <div className="absolute top-9 right-0 z-40 w-60 rounded-lg border border-border bg-surface p-2 shadow-[var(--shadow-popover)]">
            <div className="mb-2 grid grid-cols-4 gap-1 rounded-lg bg-subtle/85 p-0.5">
              {SOUNDSCAPE_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={soundscape === m}
                  onClick={() => (onSelectSoundscape ? onSelectSoundscape(m) : onCycleSoundscape())}
                  className={cn(
                    "h-7 rounded-md text-[11px] transition-colors",
                    soundscape === m
                      ? "seg-active font-semibold text-foreground"
                      : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  {SOUNDSCAPE_LABELS[m]}
                </button>
              ))}
            </div>
            <WorldAudioVolumeSliders variant="compact" />
          </div>
        ) : null}
      </div>
    </div>
    </>
  );
});

interface WorldFloatingBottomHudProps {
  isSitting: boolean;
  mobileChatOpen?: boolean;
  unreadChatCount?: number;
  onToggleMobileChat?: () => void;
  onEmote: (emote: WorldEmoteId) => void;
  onToggleSit: () => void;
}

export const WorldFloatingBottomHud = memo(function WorldFloatingBottomHud({
  isSitting,
  mobileChatOpen = false,
  unreadChatCount = 0,
  onToggleMobileChat,
  onEmote,
  onToggleSit,
}: WorldFloatingBottomHudProps) {
  const [emotesOpen, setEmotesOpen] = useState(false);

  return (
    <div className="pointer-events-none absolute right-2.5 bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-2.5 z-20 flex flex-col items-center gap-1.5">
      {/* Pop-up Emote Tray */}
      {emotesOpen ? (
        <div className="pointer-events-auto relative z-40 mb-1 flex max-w-[min(22rem,calc(100vw-1.5rem))] flex-wrap items-center justify-center gap-0.5 rounded-lg border border-border/85 bg-surface/96 p-1 shadow-[var(--shadow-popover)] [@media(hover:hover)_and_(pointer:fine)]:mb-0">
          {WORLD_EMOTES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onEmote(id);
                setEmotesOpen(false);
              }}
              aria-label={label}
              title={label}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}

      {/* Minimal Bottom-Center Action Bar */}
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-border/80 bg-surface/94 p-0.5 shadow-[var(--shadow-popover)]">
        {/* Unified Mobile Chat Button */}
        {onToggleMobileChat ? (
          <button
            type="button"
            onClick={() => {
              setEmotesOpen(false);
              onToggleMobileChat();
            }}
            aria-expanded={mobileChatOpen}
            aria-label={mobileChatOpen ? "Close team chat" : "Open team chat"}
            className={cn(
              "relative inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hidden",
              mobileChatOpen
                ? "bg-foreground text-surface"
                : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
            )}
          >
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            {unreadChatCount > 0 && !mobileChatOpen ? (
              <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-4 items-center justify-center rounded-md bg-foreground px-1 font-mono text-[9px] font-semibold text-surface tabular-nums">
                {unreadChatCount > 9 ? "9+" : unreadChatCount}
              </span>
            ) : null}
          </button>
        ) : null}

        {/* Emotes Toggle */}
        <button
          type="button"
          onClick={() => {
            if (mobileChatOpen) onToggleMobileChat?.();
            setEmotesOpen((prev) => !prev);
          }}
          aria-expanded={emotesOpen}
          aria-label="Reactions"
          title="Reactions (1–8)"
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-120 md:h-7 md:w-7",
            emotesOpen
              ? "bg-subtle text-foreground"
              : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          <Smile className="h-4 w-4 md:h-3.5 md:w-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>

        {/* Sit at My Desk / Stand */}
        <button
          type="button"
          onClick={onToggleSit}
          aria-label={isSitting ? "Stand up" : "Sit at my desk"}
          title={isSitting ? "Stand up" : "Sit at my desk"}
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:h-7 [@media(hover:hover)_and_(pointer:fine)]:w-auto [@media(hover:hover)_and_(pointer:fine)]:px-2.5",
            isSitting
              ? "bg-subtle text-foreground"
              : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
          )}
        >
          <Armchair className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
            {isSitting ? "Stand" : "Desk"}
          </span>
        </button>
      </div>
    </div>
  );
});
