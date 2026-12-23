"use client";

import {
  ArrowLeft,
  Compass,
  MessageSquare,
  Palette,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  WorldMenuLogTab,
  WorldMenuPrefsTab,
  type WorldSettingsSubTab,
} from "@/components/world/world-menu-log-prefs-tabs";
import { WorldMenuMapTab } from "@/components/world/world-menu-map-tab";
import type { MinimapAvatarMarker } from "@/components/world/world-minimap-avatars";
import { WorldMenuStyleTab } from "@/components/world/world-menu-style-tab";
import { WorldMenuTeamTab } from "@/components/world/world-menu-team-tab";
import type { WorldControlSettings } from "@/lib/world/control-settings";
import {
  getWorldUiFxProfile,
  isLowQuality,
  type DetectedGraphicsProfile,
} from "@/lib/world/graphics-profile";
import { TOWN_CENTER_X, TOWN_CENTER_Y } from "@/lib/world/layout";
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
  heading: string;
  icon: typeof Compass;
}> = [
  { id: "map", label: "Explore", heading: "Explore OJT City", icon: Compass },
  { id: "team", label: "Team", heading: "Team Roster", icon: Users },
  { id: "style", label: "Avatar", heading: "Avatar Studio", icon: Palette },
  { id: "log", label: "Activity", heading: "Room Activity", icon: MessageSquare },
  { id: "prefs", label: "Settings", heading: "World Settings", icon: SlidersHorizontal },
];

export interface WorldRosterDrawerProps {
  activeTab: WorldMenuTab;
  initialSettingsTab?: WorldSettingsSubTab;
  onChangeTab: (tab: WorldMenuTab) => void;
  playerPos?: { x: number; y: number };
  avatarMarkers?: readonly MinimapAvatarMarker[];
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
  controlSettings?: WorldControlSettings;
  controlSaveStatus?: "idle" | "saving" | "saved";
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
  onChangeControlSettings?: (next: WorldControlSettings) => void;
  onResetControlSettings?: () => void;
  onOpenControlsEditor?: () => void;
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
  initialSettingsTab = "graphics",
  onChangeTab,
  playerPos = { x: TOWN_CENTER_X, y: TOWN_CENTER_Y },
  avatarMarkers,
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
  controlSettings,
  controlSaveStatus = "idle",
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
  onChangeControlSettings,
  onResetControlSettings,
  onOpenControlsEditor,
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
  const mapAlertCount = unreadNotificationsCount + (isAdmin ? pendingReviewCount : 0);
  const activeMeta = MENU_TABS.find((t) => t.id === activeTab) ?? MENU_TABS[0]!;
  const uiFx = getWorldUiFxProfile(renderSettings.quality);
  const isStyleTab = activeTab === "style";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OJT Island hub"
      className={cn(
        "absolute inset-0 z-40 flex items-center justify-center",
        isCompactLandscape
          ? "p-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] pb-[max(0.375rem,env(safe-area-inset-bottom))] pl-[max(0.4rem,env(safe-area-inset-left))] pr-[max(0.4rem,env(safe-area-inset-right))]"
          : "p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:p-4 md:p-6",
      )}
    >
      {/* Graphics-Tier-Aware Scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn("absolute inset-0", uiFx.scrimClass)}
      />

      {/* Spacious Full-Page Centered Island Hub */}
      <div
        className={cn(
          "world-menu-panel relative z-10 flex h-full max-h-[780px] w-full max-w-[1060px] overflow-hidden rounded-2xl border border-border bg-surface text-foreground",
          uiFx.cardShadows ? "shadow-[var(--shadow-popover)]" : "",
          isCompactLandscape ? "flex-col" : "flex-col md:flex-row",
        )}
      >
        {/* Desktop Left Navigation Rail (Quiet Swiss Sidebar) */}
        {!isCompactLandscape ? (
          <nav
            aria-label="Island hub navigation"
            className="hidden w-[212px] shrink-0 flex-col justify-between border-r border-border bg-sidebar/75 p-4 md:flex"
          >
            <div className="space-y-5">
              <div className="px-1.5">
                <p className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
                  OJT City
                </p>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>{onlineCount} online</span>
                  <span aria-hidden="true" className="text-border">·</span>
                  <span suppressHydrationWarning>{clockText}</span>
                </p>
              </div>

              <div role="tablist" aria-orientation="vertical" className="space-y-1">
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
                        "relative flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected
                          ? "bg-surface font-semibold text-foreground ring-1 ring-border"
                          : "font-medium text-muted-foreground hover:bg-subtle/80 hover:text-foreground",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          selected ? "text-primary" : "text-muted-foreground",
                        )}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                      {showAlertDot ? (
                        <span
                          aria-hidden="true"
                          className={cn("ml-auto h-1.5 w-1.5 rounded-full", alertTone)}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        ) : null}

        {/* Main Workspace Pane */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Clean Top Bar (Desktop Heading + Mobile Navigation Header) */}
          <header
            className={cn(
              "flex shrink-0 items-center justify-between gap-2 border-b border-border",
              isCompactLandscape ? "px-2.5 py-1.5" : "px-4 py-3 md:px-6 md:py-4",
            )}
          >
            <div className={cn("min-w-0", isCompactLandscape ? "hidden min-[740px]:block" : "")}>
              <h2
                className={cn(
                  "truncate font-semibold tracking-[-0.02em] text-foreground",
                  isCompactLandscape ? "text-[13px]" : "text-[15px] md:text-[17px]",
                )}
              >
                {activeMeta.heading}
              </h2>
              <p
                className={cn(
                  "mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground tabular-nums",
                  isCompactLandscape ? "hidden" : "md:hidden",
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{onlineCount} online</span>
                <span aria-hidden="true" className="text-border">·</span>
                <span suppressHydrationWarning>{clockText}</span>
              </p>
            </div>

            {/* Compact Landscape Scroll-Safe Inline Tab Switcher */}
            {isCompactLandscape ? (
              <div
                role="tablist"
                aria-label="Island hub sections"
                className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-lg bg-subtle/80 p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {MENU_TABS.map(({ id, label, icon: Icon }) => {
                  const selected = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => onChangeTab(id)}
                      className={cn(
                        "inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[10.5px] transition-colors",
                        selected
                          ? "seg-active font-semibold text-foreground"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Icon className={cn("h-3 w-3 shrink-0", selected ? "text-primary" : "")} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="flex shrink-0 items-center gap-1.5">
              {isCompactLandscape ? (
                <Link
                  href="/"
                  aria-label="Back to workspace"
                  title="Back to workspace"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border/80 bg-canvas px-2 font-mono text-[10.5px] font-medium text-muted-foreground transition-colors active:scale-95 hover:bg-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Logs</span>
                </Link>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close island hub"
                title="Close (Esc)"
                className={cn(
                  "inline-flex touch-manipulation items-center justify-center rounded-lg border border-border/80 bg-canvas text-muted-foreground transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isCompactLandscape ? "h-8 w-8" : "h-9 w-9",
                )}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Mobile Portrait Segmented Rail */}
          {!isCompactLandscape ? (
            <div className="shrink-0 border-b border-border px-3 py-2 md:hidden">
              <div
                role="tablist"
                aria-label="Island hub sections"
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
                        "relative flex h-10 flex-col items-center justify-center gap-0.5 rounded-md text-[10px] leading-none transition-colors active:scale-95",
                        selected
                          ? "seg-active font-semibold text-foreground"
                          : "font-medium text-muted-foreground",
                      )}
                    >
                      <Icon className={cn("h-3.5 w-3.5 shrink-0", selected ? "text-primary" : "")} aria-hidden="true" />
                      <span>{label}</span>
                      {showAlertDot ? (
                        <span
                          aria-hidden="true"
                          className={cn("absolute top-1 right-1.5 h-1.5 w-1.5 rounded-full", alertTone)}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Spacious Content Canvas */}
          <div
            role="tabpanel"
            className={cn(
              "min-h-0 flex-1",
              isCompactLandscape ? "p-3" : "p-4 md:p-6",
              isStyleTab
                ? "flex flex-col overflow-hidden"
                : "overflow-y-auto overscroll-contain",
            )}
          >
            {activeTab === "map" ? (
              <WorldMenuMapTab
                playerPos={playerPos}
                avatarMarkers={avatarMarkers}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
                unreadNotificationsCount={unreadNotificationsCount}
                pendingReviewCount={pendingReviewCount}
                focusSecondsLeft={focusSecondsLeft}
                isCompactLandscape={isCompactLandscape}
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
                onCustomizeOwnDesk={() => {
                  onWalkToDesk(currentUserId);
                  onOpenPanel({ kind: "desk", memberId: currentUserId, initialTab: "customize" });
                }}
                onClose={onClose}
              />
            ) : null}

            {activeTab === "style" ? (
              <WorldMenuStyleTab
                selfStyle={selfStyle}
                onChangeStyle={onChangeStyle}
                layout={isCompactLandscape ? "split" : "responsive"}
                previewHeightClass="h-40 md:h-[296px]"
                lowPowerPreview={isLowQuality(renderSettings.quality)}
              />
            ) : null}

            {activeTab === "log" ? <WorldMenuLogTab activity={activity} /> : null}

            {activeTab === "prefs" ? (
              <WorldMenuPrefsTab
                key={initialSettingsTab}
                initialSubTab={initialSettingsTab}
                skyMood={skyMood}
                cameraMode={cameraMode}
                soundscape={soundscape}
                renderSettings={renderSettings}
                controlSettings={controlSettings}
                controlSaveStatus={controlSaveStatus}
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
                onChangeControlSettings={onChangeControlSettings}
                onResetControlSettings={onResetControlSettings}
                onOpenControlsEditor={onOpenControlsEditor}
                onToggleFullView={onToggleFullView}
                onToggleLandscapeView={onToggleLandscapeView}
                onOpenOnboarding={onOpenOnboarding ? () => { onClose(); onOpenOnboarding(); } : undefined}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
