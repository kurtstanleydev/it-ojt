"use client";

import {
  Activity,
  Armchair,
  Clock,
  CloudRain,
  Coffee,
  Eye,
  Flame,
  Hand,
  HelpCircle,
  Map as MapIcon,
  Maximize2,
  Menu,
  MessageCircle,
  Minimize2,
  Moon,
  Music,
  Music2,
  PartyPopper,
  Radio,
  RotateCw,
  Send,
  Smile,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Timer,
  Video,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { memo, useState, type FormEvent } from "react";
import type {
  WorldCameraMode,
  WorldEmoteId,
  WorldSkyMood,
  WorldSoundscape,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

const SKY_LABELS: Record<WorldSkyMood, string> = {
  live: "Live",
  dawn: "Dawn",
  day: "Day",
  uwian: "Sunset",
  night: "Night",
};

const CAMERA_LABELS: Record<WorldCameraMode, string> = {
  orbit: "Orbit",
  follow: "Follow",
  close: "Close",
  "first-person": "1st",
};

const SOUNDSCAPE_LABELS: Record<WorldSoundscape, string> = {
  off: "Muted",
  rain: "Rain",
  campfire: "Fire",
  lofi: "Lo-Fi",
};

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
  onCycleSoundscape: () => void;
  onToggleFocusTimer: () => void;
  onToggleFullView: () => void;
  onToggleLandscapeView: () => void;
  onOpenMap?: () => void;
  onOpenTeam: () => void;
  onToggleDrawer: () => void;
}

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
  onCycleSoundscape,
  onToggleFocusTimer,
  onToggleFullView,
  onToggleLandscapeView,
  onOpenMap,
  onOpenTeam,
  onToggleDrawer,
}: WorldFloatingTopHudProps) {
  const SkyIcon =
    skyMood === "dawn"
      ? Sunrise
      : skyMood === "day"
        ? Sun
        : skyMood === "uwian"
          ? Sunset
          : skyMood === "night"
            ? Moon
            : Clock;

  return (
    <div
      className={cn(
        "pointer-events-none absolute right-2.5 left-2.5 z-20 flex items-center justify-between gap-2",
        isCompactLandscape
          ? "top-1.5 right-[max(0.5rem,env(safe-area-inset-right))] left-[max(0.5rem,env(safe-area-inset-left))]"
          : "top-2.5",
      )}
    >
      {/* Top-Left Minimal Status Chip */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenTeam}
          title="View team on island"
          aria-label={`${onlineCount} online on island — open team list`}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/90 bg-surface/95 px-2.5 font-mono text-[11px] font-semibold text-foreground shadow-[var(--shadow-popover)] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Radio className="h-3 w-3 text-emerald-500" aria-hidden="true" />
          <span className="tabular-nums">{onlineCount}</span>
        </button>

        {!isInShop && onOpenMap ? (
          <button
            type="button"
            onClick={onOpenMap}
            title="Open city map"
            aria-label="Open city map"
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-full border border-border/90 bg-surface/95 px-2.5 font-mono text-[10.5px] font-semibold text-foreground shadow-[var(--shadow-popover)] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isCompactLandscape ? "" : "md:hidden",
            )}
          >
            <MapIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Map</span>
          </button>
        ) : null}

        {fpsReadout !== null ? (
          <span className="inline-flex h-8 items-center rounded-full border border-border/90 bg-surface/95 px-2.5 font-mono text-[10.5px] font-semibold text-muted-foreground tabular-nums shadow-[var(--shadow-popover)]">
            {typeof fpsReadout === "number" ? `${fpsReadout} FPS` : fpsReadout}
          </span>
        ) : null}

        {focusSecondsLeft !== null ? (
          <button
            type="button"
            onClick={onToggleFocusTimer}
            title="Stop Focus Sprint"
            className="inline-flex h-8 items-center gap-1 rounded-full border border-emerald-500/40 bg-surface/95 px-2.5 font-mono text-[11px] font-semibold text-emerald-600 tabular-nums shadow-[var(--shadow-popover)] transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 dark:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Timer className="h-3 w-3" aria-hidden="true" />
            {formatTimer(focusSecondsLeft)}
          </button>
        ) : null}
      </div>

      {/* Top-Right Compact Action Pill */}
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border/90 bg-surface/95 p-0.5 shadow-[var(--shadow-popover)]">
        <button
          type="button"
          onClick={onCycleSkyMood}
          title={`Sky: ${SKY_LABELS[skyMood]}`}
          aria-label={`Sky mode: ${SKY_LABELS[skyMood]}`}
          className="hidden h-7 items-center gap-1 rounded-full px-2 font-mono text-[10.5px] font-medium text-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 sm:inline-flex [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <SkyIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>{SKY_LABELS[skyMood]}</span>
        </button>

        <button
          type="button"
          onClick={onCycleCamera}
          title={`Camera: ${CAMERA_LABELS[cameraMode]} (V for 1st person)`}
          aria-label={`Camera mode: ${CAMERA_LABELS[cameraMode]}`}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-full px-2 font-mono text-[10.5px] font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            cameraMode === "first-person"
              ? "bg-primary/15 text-primary"
              : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
          )}
        >
          {cameraMode === "first-person" ? (
            <Eye className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <Video className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{CAMERA_LABELS[cameraMode]}</span>
        </button>

        <button
          type="button"
          onClick={onCycleSoundscape}
          title={`Sound: ${SOUNDSCAPE_LABELS[soundscape]}`}
          aria-label={`Soundscape: ${SOUNDSCAPE_LABELS[soundscape]}`}
          className={cn(
            "hidden h-7 w-7 items-center justify-center rounded-full transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] motion-reduce:active:scale-100 sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            soundscape !== "off"
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          {soundscape === "rain" ? (
            <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
          ) : soundscape === "campfire" ? (
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          ) : soundscape === "lofi" ? (
            <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleLandscapeView}
          aria-pressed={isLandscapeMode}
          title={isLandscapeMode ? "Exit landscape view" : "Landscape wide view"}
          aria-label={isLandscapeMode ? "Exit landscape view" : "Switch to landscape wide view"}
          className={cn(
            "inline-flex h-7 w-7 items-center justify-center rounded-full transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isLandscapeMode
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleFullView}
          aria-pressed={isFullView}
          title={isFullView ? "Exit full view (F)" : "Full view (F)"}
          aria-label={isFullView ? "Exit full view" : "Enter full view"}
          className={cn(
            "inline-flex h-7 w-7 items-center justify-center rounded-full transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            isFullView
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
          )}
        >
          {isFullView ? (
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-border/80" />

        <button
          type="button"
          onClick={onToggleDrawer}
          aria-pressed={drawerOpen}
          aria-label={drawerOpen ? "Close island menu" : "Open island menu"}
          title="Island menu (M)"
          className={cn(
            "relative inline-flex h-7 items-center gap-1 rounded-full px-2.5 font-mono text-[10.5px] font-medium transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            drawerOpen
              ? "bg-primary text-primary-foreground"
              : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
          )}
        >
          {drawerOpen ? (
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Menu className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Menu</span>
          {hasUnreadActivity && !drawerOpen ? (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary"
            />
          ) : null}
        </button>
      </div>
    </div>
  );
});

interface WorldFloatingBottomHudProps {
  chatInputRef: React.RefObject<HTMLInputElement | null>;
  isSitting: boolean;
  onSendChat: (text: string) => void;
  onEmote: (emote: WorldEmoteId) => void;
  onToggleSit: () => void;
}

export const WorldFloatingBottomHud = memo(function WorldFloatingBottomHud({
  chatInputRef,
  isSitting,
  onSendChat,
  onEmote,
  onToggleSit,
}: WorldFloatingBottomHudProps) {
  const [chatDraft, setChatDraft] = useState("");
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = chatDraft.trim();
    if (!cleaned) return;
    onSendChat(cleaned);
    setChatDraft("");
    setMobileChatOpen(false);
  }

  return (
    <div className="pointer-events-none absolute right-2.5 bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-2.5 z-20 flex flex-col items-center gap-1.5">
      {/* Pop-up Emote Tray (null when closed; wraps cleanly on narrow 320-375px screens) */}
      {emotesOpen ? (
        <div className="pointer-events-auto relative z-30 mb-1 flex max-w-[min(22rem,calc(100vw-1.5rem))] flex-wrap items-center justify-center gap-1 rounded-2xl border border-border/90 bg-surface/96 p-1 shadow-[var(--shadow-popover)] sm:rounded-full [@media(hover:hover)_and_(pointer:fine)]:mb-0">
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-subtle hover:text-primary"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}

      {/* Mobile On-Demand Chat Input (null unless tapped; stays cleanly above bottom pill) */}
      {mobileChatOpen ? (
        <form
          onSubmit={handleSubmit}
          className="pointer-events-auto relative z-30 mb-1 flex w-full max-w-[min(20rem,calc(100vw-1.5rem))] items-center gap-1 rounded-full border border-border bg-surface/96 p-1 shadow-[var(--shadow-popover)] [@media(hover:hover)_and_(pointer:fine)]:hidden"
        >
          <input
            autoFocus
            type="text"
            maxLength={120}
            value={chatDraft}
            onChange={(e) => setChatDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setMobileChatOpen(false);
            }}
            placeholder="Say something…"
            className="h-7 min-w-0 flex-1 bg-transparent px-2.5 text-xs text-foreground placeholder:text-muted-foreground/75 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!chatDraft.trim()}
            aria-label="Send message"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMobileChatOpen(false)}
            aria-label="Close chat"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
      ) : null}

      {/* Compact Main Floating Pill */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-border/90 bg-surface/95 p-1 shadow-[var(--shadow-popover)]">
        {/* Desktop inline compact chat input */}
        <form onSubmit={handleSubmit} className="hidden items-center gap-1 [@media(hover:hover)_and_(pointer:fine)]:flex">
          <input
            ref={chatInputRef}
            type="text"
            maxLength={120}
            value={chatDraft}
            onChange={(e) => setChatDraft(e.target.value)}
            placeholder="Say something…"
            className="h-7 w-48 bg-transparent px-2.5 text-xs text-foreground placeholder:text-muted-foreground/75 focus:w-64 focus:outline-none lg:w-56"
          />
          <button
            type="submit"
            disabled={!chatDraft.trim()}
            aria-label="Send message"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>

        {/* Mobile Chat Toggle Button */}
        <button
          type="button"
          onClick={() => {
            setEmotesOpen(false);
            setMobileChatOpen((prev) => !prev);
          }}
          aria-label="Chat"
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors [@media(hover:hover)_and_(pointer:fine)]:hidden",
            mobileChatOpen
              ? "bg-primary text-primary-foreground"
              : "text-foreground hover:bg-subtle",
          )}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Emotes Toggle */}
        <button
          type="button"
          onClick={() => {
            setMobileChatOpen(false);
            setEmotesOpen((prev) => !prev);
          }}
          aria-label="Reactions"
          title="Reactions (1–6)"
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors md:h-7 md:w-7",
            emotesOpen
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground hover:bg-subtle hover:text-foreground",
          )}
        >
          <Smile className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
        </button>

        {/* Sit at My Desk / Stand */}
        <button
          type="button"
          onClick={onToggleSit}
          aria-label={isSitting ? "Stand up" : "Sit at my desk"}
          title={isSitting ? "Stand up" : "Sit at my desk"}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-full px-2.5 font-mono text-[11px] font-medium transition-colors md:h-7",
            isSitting
              ? "bg-primary/15 text-primary"
              : "text-foreground hover:bg-subtle",
          )}
        >
          <Armchair className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isSitting ? "Stand" : "Desk"}
          </span>
        </button>
      </div>
    </div>
  );
});
