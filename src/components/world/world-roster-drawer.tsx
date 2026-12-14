"use client";

import {
  Compass,
  MessageSquare,
  Monitor,
  Palette,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { WorldMenuLogTab, WorldMenuPrefsTab } from "@/components/world/world-menu-log-prefs-tabs";
import { WorldMenuMapTab } from "@/components/world/world-menu-map-tab";
import { WorldMenuStyleTab } from "@/components/world/world-menu-style-tab";
import { WorldMenuTeamTab } from "@/components/world/world-menu-team-tab";
import type {
  WorldActivePanel,
  WorldActivityEntry,
  WorldAvatarStyle,
  WorldCameraMode,
  WorldMemberSnapshot,
  WorldRenderSettings,
  WorldSkyMood,
  WorldSoundscape,
  WorldZoneId,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

export type WorldMenuTab = "map" | "team" | "style" | "log" | "prefs";

const MENU_TABS: ReadonlyArray<{
  id: WorldMenuTab;
  label: string;
  icon: typeof Compass;
}> = [
  { id: "map", label: "Map", icon: Compass },
  { id: "team", label: "Team", icon: Users },
  { id: "style", label: "Style", icon: Palette },
  { id: "log", label: "Log", icon: MessageSquare },
  { id: "prefs", label: "Prefs", icon: SlidersHorizontal },
];

export interface WorldRosterDrawerProps {
  activeTab: WorldMenuTab;
  onChangeTab: (tab: WorldMenuTab) => void;
  members: readonly WorldMemberSnapshot[];
  onlineUserIds: readonly string[];
  currentUserId: string;
  isAdmin: boolean;
  unreadNotificationsCount: number;
  pendingReviewCount: number;
  hasUnreadActivity: boolean;
  clockText: string;
  focusSecondsLeft: number | null;
  skyMood: WorldSkyMood;
  cameraMode: WorldCameraMode;
  soundscape: WorldSoundscape;
  selfStyle: WorldAvatarStyle;
  renderSettings: WorldRenderSettings;
  activity: readonly WorldActivityEntry[];
  onSelectSkyMood: (next: WorldSkyMood) => void;
  onSelectCamera: (next: WorldCameraMode) => void;
  onSelectSoundscape: (next: WorldSoundscape) => void;
  onChangeStyle: (next: WorldAvatarStyle) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onOpenPanel: (panel: WorldActivePanel) => void;
  onToggleFocusTimer: () => void;
  onSnapPostcard: () => void;
  onOpenOnboarding?: () => void;
  onClose: () => void;
}

export function WorldRosterDrawer({
  activeTab,
  onChangeTab,
  members,
  onlineUserIds,
  currentUserId,
  isAdmin,
  unreadNotificationsCount,
  pendingReviewCount,
  hasUnreadActivity,
  clockText,
  focusSecondsLeft,
  skyMood,
  cameraMode,
  soundscape,
  selfStyle,
  renderSettings,
  activity,
  onSelectSkyMood,
  onSelectCamera,
  onSelectSoundscape,
  onChangeStyle,
  onChangeRenderSettings,
  onWalkToDesk,
  onWalkToZone,
  onOpenPanel,
  onToggleFocusTimer,
  onSnapPostcard,
  onOpenOnboarding,
  onClose,
}: WorldRosterDrawerProps) {
  const onlineCount = onlineUserIds.length;
  const mapAlertCount =
    unreadNotificationsCount + (isAdmin ? pendingReviewCount : 0);

  return (
    <>
      {/* Mobile tap-outside scrim (desktop stays unobstructed so 3D canvas stays live) */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="mobile-sheet-backdrop absolute inset-0 z-30 bg-black/28 sm:hidden"
      />

      <aside
        aria-label="OJT Island menu"
        className="world-menu-panel absolute inset-x-0 bottom-0 z-40 flex max-h-[82%] flex-col overflow-hidden rounded-t-2xl border-t border-border bg-surface text-foreground shadow-[var(--shadow-popover)] sm:top-12 sm:right-2.5 sm:bottom-3 sm:left-auto sm:max-h-none sm:w-[348px] sm:rounded-xl sm:border"
      >
        {/* Mobile Sheet Grab Indicator */}
        <div
          aria-hidden="true"
          className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-border sm:hidden"
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-2">
          <div className="min-w-0">
            <h2 className="truncate text-[13px] font-semibold leading-tight tracking-[-0.015em] text-foreground">
              OJT Island
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground tabular-nums">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {onlineCount} online
              </span>
              <span aria-hidden="true" className="text-border">
                /
              </span>
              <span suppressHydrationWarning>{clockText}</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onOpenOnboarding ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOnboarding();
                }}
                title="Change desk or open avatar setup"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2 font-mono text-[10.5px] font-semibold text-foreground hover:bg-subtle"
              >
                <Monitor className="h-3 w-3 text-primary" aria-hidden="true" />
                <span>Desk</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close island menu"
              title="Close (Esc)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 5-Tab Swiss Segmented Rail */}
        <div className="border-b border-border px-3 pb-2.5">
          <div
            role="tablist"
            aria-label="Island menu sections"
            className="grid grid-cols-5 gap-1 rounded-lg bg-subtle/80 p-1"
          >
            {MENU_TABS.map(({ id, label, icon: Icon }) => {
              const selected = activeTab === id;
              const showAlertDot =
                (id === "map" && mapAlertCount > 0 && !selected) ||
                (id === "log" && hasUnreadActivity && !selected);
              const alertTone =
                id === "map" ? "bg-amber-500" : "bg-primary";

              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onChangeTab(id)}
                  className={cn(
                    "relative flex h-11 flex-col items-center justify-center gap-0.5 rounded-md text-[10.5px] leading-none transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "seg-active font-semibold text-foreground"
                      : "font-medium text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      selected ? "text-primary" : "",
                    )}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                  {showAlertDot ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full",
                        alertTone,
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tab Body */}
        <div
          role="tabpanel"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-4"
        >
          {activeTab === "map" ? (
            <WorldMenuMapTab
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              unreadNotificationsCount={unreadNotificationsCount}
              pendingReviewCount={pendingReviewCount}
              focusSecondsLeft={focusSecondsLeft}
              onWalkToDesk={onWalkToDesk}
              onWalkToZone={onWalkToZone}
              onOpenPanel={onOpenPanel}
              onToggleFocusTimer={onToggleFocusTimer}
              onSnapPostcard={onSnapPostcard}
              onClose={onClose}
            />
          ) : null}

          {activeTab === "team" ? (
            <WorldMenuTeamTab
              members={members}
              onlineUserIds={onlineUserIds}
              currentUserId={currentUserId}
              onWalkToDesk={onWalkToDesk}
              onClose={onClose}
            />
          ) : null}

          {activeTab === "style" ? (
            <WorldMenuStyleTab
              selfStyle={selfStyle}
              onChangeStyle={onChangeStyle}
            />
          ) : null}

          {activeTab === "log" ? (
            <WorldMenuLogTab activity={activity} />
          ) : null}

          {activeTab === "prefs" ? (
            <WorldMenuPrefsTab
              skyMood={skyMood}
              cameraMode={cameraMode}
              soundscape={soundscape}
              renderSettings={renderSettings}
              onSelectSkyMood={onSelectSkyMood}
              onSelectCamera={onSelectCamera}
              onSelectSoundscape={onSelectSoundscape}
              onChangeRenderSettings={onChangeRenderSettings}
            />
          ) : null}
        </div>
      </aside>
    </>
  );
}
