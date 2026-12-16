"use client";

import { ArrowUp, Minus, Plus, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import type { RefObject } from "react";
import type { KartTouchControlPatch } from "@/components/world/world-kart-hud";
import { WorldLiveChatbox } from "@/components/world/world-live-chatbox";
import type { MinimapAvatarMarker } from "@/components/world/world-minimap-avatars";
import { WorldMiniMap } from "@/components/world/world-minimap";
import { WorldMobileControls } from "@/components/world/world-mobile-controls";
import type { WorldMenuTab } from "@/components/world/world-roster-drawer";
import type { WorldSettingsSubTab } from "@/components/world/world-menu-log-prefs-tabs";
import { isMaleAvatarStyle } from "@/lib/world/avatar/avatar-pickleball-glam";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import type {
  BasketballLivePose,
  BasketballMatchResult,
  BasketballShotLaunch,
} from "@/lib/world/basketball/kuroko-types";
import type { WorldControlSettings } from "@/lib/world/control-settings";
import type { BoxingLivePose } from "@/lib/world/games/boxing-sim";
import type { RacquetLiveFrame, RacquetSport } from "@/lib/world/games/racquet-sim";
import type { DetectedGraphicsProfile } from "@/lib/world/graphics-profile";
import type { GymMinigameResult } from "@/lib/world/gym-minigames";
import type { NearbyInteractable } from "@/lib/world/layout";
import type { KartRaceConfig, KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import type {
  GymMinigameId,
  GymWorkoutLiveState,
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

export { WorldActiveModal } from "@/components/world/world-active-modal";

const WorldGymMinigameHud = dynamic(
  () => import("@/components/world/world-gym-minigame-hud").then((m) => m.WorldGymMinigameHud),
  { ssr: false },
);
const WorldBoxingHud = dynamic(
  () => import("@/components/world/world-boxing-hud").then((m) => m.WorldBoxingHud),
  { ssr: false },
);
const WorldBasketballHud = dynamic(
  () => import("@/components/world/world-basketball-hud").then((m) => m.WorldBasketballHud),
  { ssr: false },
);
const WorldRosterDrawer = dynamic(
  () => import("@/components/world/world-roster-drawer").then((m) => m.WorldRosterDrawer),
  { ssr: false },
);
const WorldControlsEditor = dynamic(
  () => import("@/components/world/world-controls-editor").then((m) => m.WorldControlsEditor),
  { ssr: false },
);
const WorldRacquetHud = dynamic(
  () => import("@/components/world/world-racquet-hud").then((m) => m.WorldRacquetHud),
  { ssr: false },
);
const WorldKartHud = dynamic(
  () => import("@/components/world/world-kart-hud").then((m) => m.WorldKartHud),
  { ssr: false },
);
const WorldKartSetup = dynamic(
  () => import("@/components/world/world-kart-setup").then((m) => m.WorldKartSetup),
  { ssr: false },
);

const PANEL_ZONES = new Set([
  "expedition",
  "corkboard",
  "whiteboard",
  "mailbox",
  "server-rack",
  "coffee-bar",
  "campfire",
  "fountain",
  "jeepney-stop",
  "playroom-uno",
  "playroom-ttt",
  "gym",
  "starsbak",
  "jabili",
  "seven-evelyn",
]);

export function resolveInteractPanel(
  target: NearbyInteractable,
): WorldActivePanel {
  if (target.kind === "desk") {
    return { kind: "desk", memberId: target.id };
  }
  if (PANEL_ZONES.has(target.id)) {
    return {
      kind: target.id as Exclude<NonNullable<WorldActivePanel>["kind"], "desk">,
    };
  }
  return null;
}

interface WorldViewportControlsProps {
  nearby: NearbyInteractable | null;
  playerPos: { x: number; y: number };
  avatarMarkers?: readonly MinimapAvatarMarker[];
  onlineChatMembers?: ReadonlyArray<{ id: string; firstName: string; x?: number; y?: number }>;
  isInShop: boolean;
  drawerOpen: boolean;
  menuTab: WorldMenuTab;
  initialSettingsTab?: WorldSettingsSubTab;
  hideMobileControls: boolean;
  hideMiniMap?: boolean;
  hideCameraControls?: boolean;
  chatInputRef?: RefObject<HTMLInputElement | null>;
  mobileChatOpen?: boolean;
  onMobileChatOpenChange?: (open: boolean) => void;
  onOpenFullMap?: () => void;
  activeGymMinigame: GymMinigameId | null;
  activeBoxing: boolean;
  activeBasketball: boolean;
  activeRacquet?: RacquetSport | null;
  activeKartFrame?: KartRaceLiveFrame | null;
  kartPaused?: boolean;
  kartSetupOpen?: boolean;
  kartConfig?: KartRaceConfig;
  members: readonly WorldMemberSnapshot[];
  onlineUserIds: readonly string[];
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (topic: string, data: Record<string, unknown>) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (data: Record<string, unknown>) => void,
  ) => () => void;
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
  controlsEditorOpen?: boolean;
  hasUnsavedRenderChanges?: boolean;
  renderSaveStatus?: "idle" | "saving" | "saved";
  detectedGraphics?: DetectedGraphicsProfile | null;
  isFullView?: boolean;
  isLandscapeMode?: boolean;
  isCompactLandscape?: boolean;
  activity: readonly WorldActivityEntry[];
  onChangeMenuTab: (tab: WorldMenuTab) => void;
  onSelectSkyMood: (next: WorldSkyMood) => void;
  onSelectCamera: (next: WorldCameraMode) => void;
  onSelectSoundscape: (next: WorldSoundscape) => void;
  onZoom: (delta: number) => void;
  onResetCamera: () => void;
  onJump: () => void;
  onVirtualMove: (dx: number, dy: number) => void;
  onTriggerNearby: () => void;
  onChangeStyle: (next: WorldAvatarStyle) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onSaveRenderSettings?: () => void;
  onRevertRenderSettings?: () => void;
  onChangeControlSettings?: (next: WorldControlSettings) => void;
  onResetControlSettings?: () => void;
  onOpenControlsEditor?: () => void;
  onCloseControlsEditor?: () => void;
  onToggleFullView?: () => void;
  onToggleLandscapeView?: () => void;
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onWalkToPoint: (wx: number, wy: number) => void;
  onOpenPanel: (panel: WorldActivePanel) => void;
  onToggleFocusTimer: () => void;
  onSnapPostcard: () => void;
  onOpenOnboarding?: () => void;
  onGymPoseUpdate: (pose: GymWorkoutLiveState) => void;
  onGymMinigameComplete: (result: GymMinigameResult) => void;
  onExitGymMinigame: () => void;
  onBoxingPoseUpdate: (pose: BoxingLivePose | null) => void;
  onBoxingComplete: (summary: string) => void;
  onExitBoxing: () => void;
  onBasketballPoseUpdate: (pose: BasketballLivePose) => void;
  onFullCourtFrame: (frame: FullCourtLiveFrame | null) => void;
  onBasketballLaunchShot: (shot: BasketballShotLaunch) => void;
  onBasketballCallout: (text: string) => void;
  onBasketballComplete: (result: BasketballMatchResult) => void;
  onExitBasketball: () => void;
  onRacquetFrame?: (frame: RacquetLiveFrame | null) => void;
  onRacquetComplete?: (summary: string) => void;
  onExitRacquet?: () => void;
  onSetKartPaused?: (paused: boolean) => void;
  onKartLaunch?: (config: KartRaceConfig) => void;
  onKartCloseSetup?: () => void;
  onKartChangeMode?: () => void;
  onKartRestart?: () => void;
  onKartExit?: () => void;
  onKartControl?: (patch: KartTouchControlPatch) => void;
  onSendChat?: (text: string) => void;
  onWalkToMember?: (memberId: string) => void;
  onCloseDrawer: () => void;
}

export function WorldViewportControls({
  nearby, playerPos, avatarMarkers, onlineChatMembers, isInShop, drawerOpen, menuTab,
  initialSettingsTab = "graphics",
  hideMobileControls, hideMiniMap, hideCameraControls = false, chatInputRef, mobileChatOpen = false,
  onMobileChatOpenChange, onOpenFullMap, activeGymMinigame, activeBoxing, activeBasketball,
  activeRacquet = null, activeKartFrame = null, kartPaused = false, kartSetupOpen = false, kartConfig,
  members, onlineUserIds, currentUserId, currentUserName, sendWorldEvent, subscribeWorldEvent,
  isAdmin, unreadNotificationsCount, pendingReviewCount, hasUnreadActivity, clockText,
  focusSecondsLeft, skyMood, cameraMode, soundscape, selfStyle, renderSettings, controlSettings,
  controlSaveStatus, controlsEditorOpen = false, hasUnsavedRenderChanges, renderSaveStatus,
  detectedGraphics, isFullView, isLandscapeMode, isCompactLandscape, activity,
  onChangeMenuTab, onSelectSkyMood, onSelectCamera, onSelectSoundscape, onZoom, onResetCamera,
  onJump, onVirtualMove, onTriggerNearby, onChangeStyle, onChangeRenderSettings,
  onSaveRenderSettings, onRevertRenderSettings, onChangeControlSettings, onResetControlSettings,
  onOpenControlsEditor, onCloseControlsEditor, onToggleFullView, onToggleLandscapeView,
  onWalkToDesk, onWalkToZone, onWalkToPoint, onOpenPanel, onToggleFocusTimer, onSnapPostcard,
  onOpenOnboarding, onGymPoseUpdate, onGymMinigameComplete, onExitGymMinigame,
  onBoxingPoseUpdate, onBoxingComplete, onExitBoxing, onBasketballPoseUpdate, onFullCourtFrame,
  onBasketballLaunchShot, onBasketballCallout, onBasketballComplete, onExitBasketball,
  onRacquetFrame, onRacquetComplete, onExitRacquet, onSetKartPaused, onKartLaunch, onKartCloseSetup, onKartChangeMode, onKartRestart,
  onKartExit, onKartControl, onSendChat, onWalkToMember, onCloseDrawer,
}: WorldViewportControlsProps) {
  const inMinigame = activeBasketball || activeBoxing || activeRacquet !== null || activeKartFrame !== null || kartSetupOpen;
  const hideChat = Boolean(hideMiniMap ?? hideMobileControls) || inMinigame;
  const hideMap = isInShop || Boolean(isCompactLandscape) || Boolean(hideMiniMap ?? hideMobileControls);
  return (
    <>
      {/* Top-Right Architectural Radar Mini-Map (Cleanly Separated From Chat & Vehicle HUD) */}
      {!hideMap ? (
        <div className="pointer-events-auto absolute top-[46px] right-2.5 z-20 hidden md:block">
          <WorldMiniMap
            playerPos={playerPos}
            avatarMarkers={avatarMarkers}
            hidden={false}
            graphicsQuality={renderSettings.quality}
            onWalkToPoint={onWalkToPoint}
            onOpenFullMap={onOpenFullMap}
          />
        </div>
      ) : null}

      {/* Unified Bottom-Left Ambient Live Chat (Desktop) + Controlled Mobile Sheet */}
      {onSendChat && !hideChat ? (
        <WorldLiveChatbox
          activity={activity}
          onlineMembers={onlineChatMembers ?? []}
          currentUserName={currentUserName}
          chatInputRef={chatInputRef}
          graphicsQuality={renderSettings.quality}
          isCompactLandscape={isCompactLandscape}
          mobileOpen={mobileChatOpen}
          onMobileOpenChange={onMobileChatOpenChange}
          onSendChat={onSendChat}
          onWalkToMember={onWalkToMember}
        />
      ) : null}

      {/* Bottom-Right Quiet Camera Utility Pill (Yields to Motorcycle HUD When Riding) */}
      {!inMinigame && !isCompactLandscape && !hideMiniMap && !hideCameraControls ? (
        <div className="absolute right-3 bottom-3 z-20 hidden items-center gap-0.5 rounded-full border border-border/75 bg-surface/86 p-0.5 shadow-[var(--shadow-popover)] backdrop-blur-md transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:flex [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface/96">
          <button
            type="button"
            onClick={() => onZoom(-4.5)}
            aria-label="Zoom in"
            title="Zoom in"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoom(4.5)}
            aria-label="Zoom out"
            title="Zoom out"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset camera"
            title="Reset camera"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onJump}
            aria-label="Hop (Space)"
            title="Hop (Space)"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-primary transition-colors hover:bg-subtle"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {!hideMobileControls ? (
        <WorldMobileControls
          onMove={onVirtualMove}
          onJump={onJump}
          controlSettings={controlSettings}
        />
      ) : null}

      {nearby && !hideMobileControls ? (
        <div className="pointer-events-none absolute right-3 bottom-[4.35rem] left-3 z-20 flex justify-center md:bottom-14 [@media(max-height:540px)_and_(orientation:landscape)]:bottom-[3.4rem]">
          <button
            type="button"
            onClick={onTriggerNearby}
            className="pointer-events-auto inline-flex max-w-[min(17rem,calc(100vw-8.5rem))] items-center gap-1.5 rounded-full border border-primary/40 bg-surface/94 px-3 py-1.5 font-mono text-[11px] font-semibold text-foreground shadow-[var(--shadow-popover)] backdrop-blur-md transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle md:py-1"
          >
            <span className="hidden rounded-full bg-primary px-1.5 py-0.5 text-[9.5px] text-primary-foreground [@media(hover:hover)_and_(pointer:fine)]:inline-flex">
              E
            </span>
            <span className="inline-flex rounded-full bg-primary/15 px-1.5 py-0.5 text-[9.5px] text-primary [@media(hover:hover)_and_(pointer:fine)]:hidden">
              Tap
            </span>
            <span className="truncate">{nearby.label}</span>
          </button>
        </div>
      ) : null}

      {activeGymMinigame ? (
        <WorldGymMinigameHud
          key={activeGymMinigame}
          minigameId={activeGymMinigame}
          graphicsQuality={renderSettings.quality}
          onPoseUpdate={onGymPoseUpdate}
          onComplete={onGymMinigameComplete}
          onExit={onExitGymMinigame}
        />
      ) : null}

      {activeBoxing ? (
        <WorldBoxingHud
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          selfStyle={selfStyle}
          graphicsQuality={renderSettings.quality}
          sendWorldEvent={sendWorldEvent}
          subscribeWorldEvent={subscribeWorldEvent}
          onBoxingPoseUpdate={onBoxingPoseUpdate}
          onPoseUpdate={onGymPoseUpdate}
          onComplete={onBoxingComplete}
          onExit={onExitBoxing}
        />
      ) : null}

      {activeBasketball ? (
        <WorldBasketballHud
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          graphicsQuality={renderSettings.quality}
          sendWorldEvent={sendWorldEvent}
          subscribeWorldEvent={subscribeWorldEvent}
          onFullCourtFrame={onFullCourtFrame}
          onPoseUpdate={onBasketballPoseUpdate}
          onLaunchShot={onBasketballLaunchShot}
          onCallout={onBasketballCallout}
          onComplete={onBasketballComplete}
          onExit={onExitBasketball}
        />
      ) : null}

      {activeRacquet && onExitRacquet ? (
        <WorldRacquetHud
          key={activeRacquet}
          sport={activeRacquet}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          isMaleAvatar={isMaleAvatarStyle(selfStyle)}
          graphicsQuality={renderSettings.quality}
          sendWorldEvent={sendWorldEvent}
          subscribeWorldEvent={subscribeWorldEvent}
          onFrameUpdate={onRacquetFrame}
          onComplete={onRacquetComplete}
          onExit={onExitRacquet}
        />
      ) : null}

      {kartSetupOpen && !activeKartFrame && onKartLaunch && onKartCloseSetup ? (
        <WorldKartSetup
          initialConfig={kartConfig ?? {}}
          graphicsQuality={renderSettings.quality}
          onStart={onKartLaunch}
          onClose={onKartCloseSetup}
        />
      ) : null}

      {activeKartFrame && onSetKartPaused && onKartRestart && onKartExit && onKartControl ? (
        <WorldKartHud
          frame={activeKartFrame}
          paused={kartPaused}
          isCompactLandscape={isCompactLandscape}
          graphicsQuality={renderSettings.quality}
          onSetPaused={onSetKartPaused}
          onRestart={onKartRestart}
          onChangeMode={onKartChangeMode}
          onExit={onKartExit}
          onKartControl={onKartControl}
        />
      ) : null}

      {drawerOpen ? (
        <WorldRosterDrawer
          activeTab={menuTab}
          initialSettingsTab={initialSettingsTab}
          onChangeTab={onChangeMenuTab}
          playerPos={playerPos}
          avatarMarkers={avatarMarkers}
          members={members}
          onlineUserIds={onlineUserIds}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          unreadNotificationsCount={unreadNotificationsCount}
          pendingReviewCount={pendingReviewCount}
          hasUnreadActivity={hasUnreadActivity}
          clockText={clockText}
          focusSecondsLeft={focusSecondsLeft}
          skyMood={skyMood}
          cameraMode={cameraMode}
          soundscape={soundscape}
          selfStyle={selfStyle}
          renderSettings={renderSettings}
          controlSettings={controlSettings}
          controlSaveStatus={controlSaveStatus}
          hasUnsavedRenderChanges={hasUnsavedRenderChanges}
          renderSaveStatus={renderSaveStatus}
          detectedGraphics={detectedGraphics}
          isFullView={isFullView}
          isLandscapeMode={isLandscapeMode}
          isCompactLandscape={isCompactLandscape}
          activity={activity}
          onSelectSkyMood={onSelectSkyMood}
          onSelectCamera={onSelectCamera}
          onSelectSoundscape={onSelectSoundscape}
          onChangeStyle={onChangeStyle}
          onChangeRenderSettings={onChangeRenderSettings}
          onSaveRenderSettings={onSaveRenderSettings}
          onRevertRenderSettings={onRevertRenderSettings}
          onChangeControlSettings={onChangeControlSettings}
          onResetControlSettings={onResetControlSettings}
          onOpenControlsEditor={onOpenControlsEditor}
          onToggleFullView={onToggleFullView}
          onToggleLandscapeView={onToggleLandscapeView}
          onWalkToDesk={onWalkToDesk}
          onWalkToZone={onWalkToZone}
          onWalkToPoint={onWalkToPoint}
          onOpenPanel={onOpenPanel}
          onToggleFocusTimer={onToggleFocusTimer}
          onSnapPostcard={onSnapPostcard}
          onOpenOnboarding={onOpenOnboarding}
          onClose={onCloseDrawer}
        />
      ) : null}

      {controlsEditorOpen && controlSettings && onChangeControlSettings && onCloseControlsEditor ? (
        <WorldControlsEditor
          settings={controlSettings}
          onSave={(next) => {
            onChangeControlSettings(next);
            onCloseControlsEditor();
          }}
          onCancel={onCloseControlsEditor}
        />
      ) : null}
    </>
  );
}
