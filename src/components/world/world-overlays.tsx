"use client";

import { ArrowUp, Minus, Plus, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import type { DeskLogUpdatePayload } from "@/components/world/world-desk-panel";
import type { WorldMenuTab } from "@/components/world/world-roster-drawer";
import type { WorldShopActionPayload } from "@/components/world/world-shop-panel";
import { WorldMiniMap } from "@/components/world/world-minimap";
import { WorldMobileControls } from "@/components/world/world-mobile-controls";
import type { NotificationsPayload } from "@/lib/notifications/notification-helpers";
import type { GymMinigameResult } from "@/lib/world/gym-minigames";
import type { NearbyInteractable } from "@/lib/world/layout";

const WorldGymMinigameHud = dynamic(
  () => import("@/components/world/world-gym-minigame-hud").then((m) => m.WorldGymMinigameHud),
  { ssr: false },
);

const WorldCorkboardPanel = dynamic(
  () => import("@/components/world/world-corkboard-panel").then((m) => m.WorldCorkboardPanel),
  { ssr: false },
);
const WorldDeskPanel = dynamic(
  () => import("@/components/world/world-desk-panel").then((m) => m.WorldDeskPanel),
  { ssr: false },
);
const WorldExpeditionPanel = dynamic(
  () => import("@/components/world/world-expedition-panel").then((m) => m.WorldExpeditionPanel),
  { ssr: false },
);
const WorldMailboxPanel = dynamic(
  () => import("@/components/world/world-mailbox-panel").then((m) => m.WorldMailboxPanel),
  { ssr: false },
);
const WorldRosterDrawer = dynamic(
  () => import("@/components/world/world-roster-drawer").then((m) => m.WorldRosterDrawer),
  { ssr: false },
);
const WorldShopPanel = dynamic(
  () => import("@/components/world/world-shop-panel").then((m) => m.WorldShopPanel),
  { ssr: false },
);
const WorldOutdoorStationPanel = dynamic(
  () => import("@/components/world/world-station-panels").then((m) => m.WorldOutdoorStationPanel),
  { ssr: false },
);
const WorldTelemetryPanel = dynamic(
  () => import("@/components/world/world-telemetry-panel").then((m) => m.WorldTelemetryPanel),
  { ssr: false },
);
const WorldWhiteboardPanel = dynamic(
  () => import("@/components/world/world-whiteboard-panel").then((m) => m.WorldWhiteboardPanel),
  { ssr: false },
);
import type {
  GymMinigameId,
  GymWorkoutLiveState,
  WorldActivePanel,
  WorldActivityEntry,
  WorldAvatarStyle,
  WorldCameraMode,
  WorldCorkboardPost,
  WorldInitialData,
  WorldMemberSnapshot,
  WorldRenderSettings,
  WorldSkyMood,
  WorldSoundscape,
  WorldWeeklyReflectionDraft,
  WorldWorkspaceStats,
  WorldZoneId,
} from "@/lib/world/types";

const PANEL_ZONES = new Set([
  "expedition", "corkboard", "whiteboard", "mailbox", "server-rack",
  "coffee-bar", "campfire", "fountain", "jeepney-stop",
  "gym", "starsbak", "jabili", "seven-evelyn",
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
  isInShop: boolean;
  drawerOpen: boolean;
  menuTab: WorldMenuTab;
  hideMobileControls: boolean;
  activeGymMinigame: GymMinigameId | null;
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
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onWalkToPoint: (wx: number, wy: number) => void;
  onOpenPanel: (panel: WorldActivePanel) => void;
  onToggleFocusTimer: () => void;
  onSnapPostcard: () => void;
  onGymPoseUpdate: (pose: GymWorkoutLiveState) => void;
  onGymMinigameComplete: (result: GymMinigameResult) => void;
  onExitGymMinigame: () => void;
  onCloseDrawer: () => void;
}

export function WorldViewportControls({
  nearby,
  playerPos,
  isInShop,
  drawerOpen,
  menuTab,
  hideMobileControls,
  activeGymMinigame,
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
  onChangeMenuTab,
  onSelectSkyMood,
  onSelectCamera,
  onSelectSoundscape,
  onZoom,
  onResetCamera,
  onJump,
  onVirtualMove,
  onTriggerNearby,
  onChangeStyle,
  onChangeRenderSettings,
  onWalkToDesk,
  onWalkToZone,
  onWalkToPoint,
  onOpenPanel,
  onToggleFocusTimer,
  onSnapPostcard,
  onGymPoseUpdate,
  onGymMinigameComplete,
  onExitGymMinigame,
  onCloseDrawer,
}: WorldViewportControlsProps) {
  return (
    <>
      {/* Interactive Collapsible Island Mini-Map (bottom-left above zoom pill on desktop) */}
      <WorldMiniMap
        playerPos={playerPos}
        hidden={isInShop || hideMobileControls}
        onWalkToPoint={onWalkToPoint}
      />

      {/* Desktop Mini Camera & Jump Pill (bottom-left) */}
      <div className="absolute bottom-3 left-3 z-20 hidden items-center gap-0.5 rounded-full border border-border/90 bg-surface/95 p-0.5 shadow-[var(--shadow-popover)] md:flex">
        <button
          type="button"
          onClick={() => onZoom(-4.5)}
          aria-label="Zoom in"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(4.5)}
          aria-label="Zoom out"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onResetCamera}
          aria-label="Reset camera"
          title="Reset camera"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onJump}
          aria-label="Hop (Space)"
          title="Hop (Space)"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-primary hover:bg-subtle"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Mobile Compact Thumbstick (bottom-left) + Jump (bottom-right) */}
      {!hideMobileControls ? (
        <WorldMobileControls onMove={onVirtualMove} onJump={onJump} />
      ) : null}

      {/* Proximity Action Pill (floats cleanly above bottom HUD & mobile thumbstick without overlap) */}
      {nearby && !hideMobileControls ? (
        <div className="pointer-events-none absolute right-3 bottom-[5.5rem] left-3 z-20 flex justify-center md:bottom-14">
          <button
            type="button"
            onClick={onTriggerNearby}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-surface/96 px-3 py-1 font-mono text-[11px] font-semibold text-foreground shadow-[var(--shadow-popover)] hover:bg-subtle"
          >
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9.5px] text-primary-foreground">
              E
            </span>
            <span>{nearby.label}</span>
          </button>
        </div>
      ) : null}

      {activeGymMinigame ? (
        <WorldGymMinigameHud
          key={activeGymMinigame}
          minigameId={activeGymMinigame}
          onPoseUpdate={onGymPoseUpdate}
          onComplete={onGymMinigameComplete}
          onExit={onExitGymMinigame}
        />
      ) : null}

      {drawerOpen ? (
        <WorldRosterDrawer
          activeTab={menuTab}
          onChangeTab={onChangeMenuTab}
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
          activity={activity}
          onSelectSkyMood={onSelectSkyMood}
          onSelectCamera={onSelectCamera}
          onSelectSoundscape={onSelectSoundscape}
          onChangeStyle={onChangeStyle}
          onChangeRenderSettings={onChangeRenderSettings}
          onWalkToDesk={onWalkToDesk}
          onWalkToZone={onWalkToZone}
          onOpenPanel={onOpenPanel}
          onToggleFocusTimer={onToggleFocusTimer}
          onSnapPostcard={onSnapPostcard}
          onClose={onCloseDrawer}
        />
      ) : null}
    </>
  );
}

interface WorldActiveModalProps {
  activePanel: WorldActivePanel;
  initialData: WorldInitialData;
  members: readonly WorldMemberSnapshot[];
  stats: WorldWorkspaceStats;
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  currentUserId: string;
  currentUserFirstName: string;
  isSitting: boolean;
  corkboardPosts: readonly WorldCorkboardPost[];
  weeklyReflection: WorldWeeklyReflectionDraft;
  notifications: NotificationsPayload;
  onlineCount: number;
  coffeeCups: number;
  wishCount: number;
  soundscape: WorldSoundscape;
  onToggleSit: () => void;
  onSitCampfire: () => void;
  onToastMarshmallow: () => void;
  onEnableCampfireAudio: () => void;
  onTossCoin: (fortune: string) => void;
  onShuttleRide: (zoneId: WorldZoneId, label: string) => void;
  onShopAction: (payload: WorldShopActionPayload) => void;
  onWalkToInteriorStation: (stationId: string) => void;
  onWaveAt: (member: WorldMemberSnapshot) => void;
  onWalkToDesk: (memberId: string) => void;
  onDailyLogUpdated: (payload: DeskLogUpdatePayload) => void;
  onPostCreated: (post: WorldCorkboardPost) => void;
  onPostDeleted: (id: string) => void;
  onReflectionSaved: (next: WorldWeeklyReflectionDraft) => void;
  onNotificationsUpdated: (next: NotificationsPayload) => void;
  onBrewCoffee: () => void;
  onClose: () => void;
}

export function WorldActiveModal({
  activePanel,
  initialData,
  members,
  stats,
  memberById,
  currentUserId,
  currentUserFirstName,
  isSitting,
  corkboardPosts,
  weeklyReflection,
  notifications,
  onlineCount,
  coffeeCups,
  wishCount,
  soundscape,
  onToggleSit,
  onSitCampfire,
  onToastMarshmallow,
  onEnableCampfireAudio,
  onTossCoin,
  onShuttleRide,
  onShopAction,
  onWalkToInteriorStation,
  onWaveAt,
  onWalkToDesk,
  onDailyLogUpdated,
  onPostCreated,
  onPostDeleted,
  onReflectionSaved,
  onNotificationsUpdated,
  onBrewCoffee,
  onClose,
}: WorldActiveModalProps) {
  if (!activePanel) return null;

  if (activePanel.kind === "desk") {
    const member = memberById.get(activePanel.memberId);
    if (!member) return null;
    return (
      <WorldDeskPanel
        key={member.id}
        member={member}
        todayManila={stats.todayManila}
        defaultBreakMinutes={stats.defaultBreakMinutes}
        isSelf={member.id === currentUserId}
        isSitting={isSitting}
        onToggleSit={onToggleSit}
        onWave={() => onWaveAt(member)}
        onDailyLogUpdated={onDailyLogUpdated}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "expedition") {
    return (
      <WorldExpeditionPanel
        members={members}
        stats={stats}
        currentUserId={currentUserId}
        onFocusDesk={onWalkToDesk}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "corkboard") {
    return (
      <WorldCorkboardPanel
        polaroids={initialData.polaroids}
        posts={corkboardPosts}
        currentUserId={currentUserId}
        currentUserFirstName={currentUserFirstName}
        onPostCreated={onPostCreated}
        onPostDeleted={onPostDeleted}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "whiteboard") {
    return (
      <WorldWhiteboardPanel
        key={weeklyReflection.isoWeekStart}
        members={members}
        currentUserId={currentUserId}
        todayManila={stats.todayManila}
        reflection={weeklyReflection}
        onReflectionSaved={onReflectionSaved}
        onWalkToDesk={onWalkToDesk}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "mailbox") {
    return (
      <WorldMailboxPanel
        notifications={notifications}
        onNotificationsUpdated={onNotificationsUpdated}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "campfire" || activePanel.kind === "fountain" || activePanel.kind === "jeepney-stop") {
    return (
      <WorldOutdoorStationPanel
        mode={activePanel.kind} soundscape={soundscape} wishCount={wishCount}
        onSitCampfire={onSitCampfire} onToastMarshmallow={onToastMarshmallow}
        onEnableCampfireAudio={onEnableCampfireAudio} onTossCoin={onTossCoin}
        onShuttleRide={onShuttleRide} onClose={onClose}
      />
    );
  }

  if (
    activePanel.kind === "jabili" ||
    activePanel.kind === "starsbak" ||
    activePanel.kind === "seven-evelyn" ||
    activePanel.kind === "gym"
  ) {
    return (
      <WorldShopPanel
        shopId={activePanel.kind}
        firstName={currentUserFirstName}
        onSelect={onShopAction}
        onWalkToStation={onWalkToInteriorStation}
        onClose={onClose}
      />
    );
  }

  return (
    <WorldTelemetryPanel
      mode={activePanel.kind}
      isAdmin={initialData.isAdmin}
      stats={stats}
      members={members}
      onlineCount={onlineCount}
      coffeeCups={coffeeCups}
      onBrewCoffee={onBrewCoffee}
      onClose={onClose}
    />
  );
}
