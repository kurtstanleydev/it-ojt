"use client";

import {
  Compass,
  Cpu,
  MessageSquare,
  Palette,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import {
  WorldMenuLogTab,
  WorldMenuPrefsTab,
} from "@/components/world/world-menu-log-prefs-tabs";
import { WorldMenuMapTab } from "@/components/world/world-menu-map-tab";
import { WorldMenuStyleTab } from "@/components/world/world-menu-style-tab";
import { WorldMenuTeamTab } from "@/components/world/world-menu-team-tab";
import {
  isLowQuality,
  WORLD_QUALITY_TIERS,
  type DetectedGraphicsProfile,
} from "@/lib/world/graphics-profile";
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
  { id: "map", label: "Explore", icon: Compass },
  { id: "team", label: "Team", icon: Users },
  { id: "style", label: "Avatar", icon: Palette },
  { id: "log", label: "Log", icon: MessageSquare },
  { id: "prefs", label: "Settings", icon: SlidersHorizontal },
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
  hasUnsavedRenderChanges?: boolean;
  renderSaveStatus?: "idle" | "saving" | "saved";
  detectedGraphics?: DetectedGraphicsProfile | null;
  isFullView?: boolean;
  isLandscapeMode?: boolean;
  isCompactLandscape?: boolean;
  activity: readonly WorldActivityEntry[];
  onSelectSkyMood: (next: WorldSkyMood) => void;
  onSelectCamera: (next: WorldCameraMode) => void;
  onSelectSoundscape: (next: WorldSoundscape) => void;
  onChangeStyle: (next: WorldAvatarStyle) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onSaveRenderSettings?: () => void;
  onRevertRenderSettings?: () => void;
  onToggleFullView?: () => void;
  onToggleLandscapeView?: () => void;
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onWalkToPoint?: (wx: number, wy: number) => void;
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
  hasUnsavedRenderChanges = false,
  renderSaveStatus = "idle",
  detectedGraphics = null,
  isFullView = false,
  isLandscapeMode = false,
  isCompactLandscape = false,
  activity,
  onSelectSkyMood,
  onSelectCamera,
  onSelectSoundscape,
  onChangeStyle,
  onChangeRenderSettings,
  onSaveRenderSettings,
  onRevertRenderSettings,
  onToggleFullView,
  onToggleLandscapeView,
  onWalkToDesk,
  onWalkToZone,
  onWalkToPoint,
  onOpenPanel,
  onToggleFocusTimer,
  onSnapPostcard,
  onOpenOnboarding,
  onClose,
}: WorldRosterDrawerProps) {
  const onlineCount = onlineUserIds.length;
  const mapAlertCount =
    unreadNotificationsCount + (isAdmin ? pendingReviewCount : 0);
  const activeTierLabel =
    WORLD_QUALITY_TIERS.find((t) => t.id === renderSettings.quality)?.label ??
    "Balanced";
  const isStyleTab = activeTab === "style";

  return (
    <>
      {/* Tap-outside backdrop on mobile portrait & compact landscape */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "mobile-sheet-backdrop absolute inset-0 z-30 bg-black/32",
          isCompactLandscape ? "block" : "sm:hidden",
        )}
      />

      <aside
        aria-label="OJT Island menu"
        className={cn(
          "world-menu-panel absolute z-40 flex flex-col overflow-hidden bg-surface text-foreground shadow-[var(--shadow-popover)]",
          isCompactLandscape
            ? "top-1.5 right-[max(0.4rem,env(safe-area-inset-right))] bottom-1.5 w-[min(92vw,520px)] rounded-xl border border-border"
            : cn(
                "inset-x-0 bottom-0 h-[84dvh] max-h-[650px] rounded-t-2xl border-t border-border pb-[env(safe-area-inset-bottom)] sm:top-12 sm:right-2.5 sm:bottom-3 sm:left-auto sm:h-auto sm:max-h-none sm:rounded-xl sm:border sm:pb-0",
                isStyleTab ? "sm:w-[412px]" : "sm:w-[372px]",
              ),
        )}
      >
        {/* Mobile Portrait Grab Bar */}
        {!isCompactLandscape ? (
          <div
            aria-hidden="true"
            className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-border sm:hidden"
          />
        ) : null}

        {/* Clean Single-Row Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-2.5 pb-2">
          <div className="min-w-0">
            <h2 className="truncate text-[13.5px] font-semibold leading-tight tracking-[-0.015em] text-foreground">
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

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeTab("prefs")}
              title="Graphics & performance settings"
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-full border px-2 font-mono text-[10px] font-semibold transition-colors",
                renderSettings.quality === "potato"
                  ? "border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                  : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground",
              )}
            >
              <Cpu className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{activeTierLabel}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close island menu"
              title="Close (Esc)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.94] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Clean 5-Section Segmented Rail */}
        <div className="shrink-0 border-b border-border px-3 pb-2">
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
              const alertTone = id === "map" ? "bg-amber-500" : "bg-primary";

              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onChangeTab(id)}
                  className={cn(
                    "relative flex items-center justify-center gap-0.5 rounded-md text-[10px] leading-none transition-[transform,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isCompactLandscape ? "h-8 flex-row gap-1" : "h-10 flex-col sm:h-9",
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
                        "absolute top-1 right-1.5 h-1.5 w-1.5 rounded-full",
                        alertTone,
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Body (Style tab keeps 3D preview pinned; other tabs scroll cleanly!) */}
        <div
          role="tabpanel"
          className={cn(
            "min-h-0 flex-1 p-3",
            isStyleTab
              ? "flex flex-col overflow-hidden"
              : "overflow-y-auto overscroll-contain pb-4",
          )}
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
              onWalkToPoint={onWalkToPoint}
              onOpenPanel={onOpenPanel}
              onOpenOnboarding={onOpenOnboarding}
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
              layout={isCompactLandscape ? "split" : "stacked"}
              previewHeightClass="h-36 sm:h-40"
              lowPowerPreview={isLowQuality(renderSettings.quality)}
            />
          ) : null}

          {activeTab === "log" ? <WorldMenuLogTab activity={activity} /> : null}

          {activeTab === "prefs" ? (
            <WorldMenuPrefsTab
              skyMood={skyMood}
              cameraMode={cameraMode}
              soundscape={soundscape}
              renderSettings={renderSettings}
              hasUnsavedRenderChanges={hasUnsavedRenderChanges}
              renderSaveStatus={renderSaveStatus}
              detectedGraphics={detectedGraphics}
              isFullView={isFullView}
              isLandscapeMode={isLandscapeMode}
              onSelectSkyMood={onSelectSkyMood}
              onSelectCamera={onSelectCamera}
              onSelectSoundscape={onSelectSoundscape}
              onChangeRenderSettings={onChangeRenderSettings}
              onSaveRenderSettings={onSaveRenderSettings}
              onRevertRenderSettings={onRevertRenderSettings}
              onToggleFullView={onToggleFullView}
              onToggleLandscapeView={onToggleLandscapeView}
            />
          ) : null}
        </div>
      </aside>
    </>
  );
}
