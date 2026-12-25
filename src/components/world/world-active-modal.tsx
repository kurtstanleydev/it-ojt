"use client";

import dynamic from "next/dynamic";
import type { DeskLogUpdatePayload } from "@/components/world/world-desk-panel";
import type { WorldShopActionPayload } from "@/components/world/world-shop-panel";
import type { NotificationsPayload } from "@/lib/notifications/notification-helpers";
import type { SavedWorldDeskStyle } from "@/lib/preferences/constants";
import type { DeskShowcasePreset } from "@/lib/world/studio/desk-showcase-camera";
import type { NpcBondActionKind } from "@/lib/world/npc/town-npc-relationships";
import type { NpcInteractionResult, NpcLiveSnapshot } from "@/lib/world/npc/town-npcs";
import type { PeryaColorId, PeryaColorOutcome, PeryaStake } from "@/lib/world/progression/world-perya";
import { getManilaDecimalHour, resolveSkyPhaseFromHour } from "@/lib/world/sky";
import type {
  WorldActivePanel,
  WorldCorkboardPost,
  WorldGraphicsQuality,
  WorldInitialData,
  WorldMemberSnapshot,
  WorldSkyMood,
  WorldSoundscape,
  WorldWeeklyReflectionDraft,
  WorldWorkspaceStats,
  WorldZoneId,
} from "@/lib/world/types";

const WorldNpcCard = dynamic(
  () => import("@/components/world/world-npc-card").then((m) => m.WorldNpcCard),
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
const WorldUnoModal = dynamic(
  () => import("@/components/world/world-uno-modal").then((m) => m.WorldUnoModal),
  { ssr: false },
);
const WorldTttModal = dynamic(
  () => import("@/components/world/world-ttt-modal").then((m) => m.WorldTttModal),
  { ssr: false },
);
const WorldPeryaModal = dynamic(
  () => import("@/components/world/world-perya-modal").then((m) => m.WorldPeryaModal),
  { ssr: false },
);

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
  skyMood?: WorldSkyMood;
  graphicsQuality?: WorldGraphicsQuality;
  getNpcLiveStates?: () => NpcLiveSnapshot[];
  onInteractNpc?: (npcId: string, action: NpcBondActionKind) => NpcInteractionResult | null;
  onWalkToPoint?: (wx: number, wy: number) => void;
  onToggleSit: () => void;
  onSitCampfire: () => void;
  onToastMarshmallow: () => void;
  onEnableCampfireAudio: () => void;
  onTossCoin: (fortune: string) => void;
  onShuttleRide: (zoneId: WorldZoneId | "cruise", label: string) => void;
  onMountBike: (bikeId: string, label: string) => void;
  onShopAction: (payload: WorldShopActionPayload) => void;
  onWalkToInteriorStation: (stationId: string) => void;
  onWaveAt: (member: WorldMemberSnapshot) => void;
  onWalkToDesk: (memberId: string) => void;
  onDailyLogUpdated: (payload: DeskLogUpdatePayload) => void;
  onChangeDeskStyle?: (next: SavedWorldDeskStyle) => void;
  onDeskShowcaseChange?: (opts: { memberId: string; preset?: DeskShowcasePreset } | null) => void;
  onBoopDesk?: (memberId: string) => void;
  onPostCreated: (post: WorldCorkboardPost) => void;
  onPostDeleted: (id: string) => void;
  onReflectionSaved: (next: WorldWeeklyReflectionDraft) => void;
  onNotificationsUpdated: (next: NotificationsPayload) => void;
  onBrewCoffee: () => void;
  onBrewMatcha?: () => void;
  onPlayroomWin?: (game: "uno" | "ttt") => void;
  peryaPesos?: number;
  onPlayPeryaBet?: (color: PeryaColorId, stake: PeryaStake) => Promise<PeryaColorOutcome | null>;
  sendWorldEvent: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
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
  skyMood = "live",
  graphicsQuality = "balanced",
  getNpcLiveStates,
  onInteractNpc,
  onWalkToPoint,
  onToggleSit,
  onSitCampfire,
  onToastMarshmallow,
  onEnableCampfireAudio,
  onTossCoin,
  onShuttleRide,
  onMountBike,
  onShopAction,
  onWalkToInteriorStation,
  onWaveAt,
  onWalkToDesk,
  onDailyLogUpdated,
  onChangeDeskStyle,
  onDeskShowcaseChange,
  onBoopDesk,
  onPostCreated,
  onPostDeleted,
  onReflectionSaved,
  onNotificationsUpdated,
  onBrewCoffee,
  onBrewMatcha,
  onPlayroomWin,
  peryaPesos = 0,
  onPlayPeryaBet,
  sendWorldEvent,
  subscribeWorldEvent,
  onClose,
}: WorldActiveModalProps) {
  if (!activePanel) return null;

  if (activePanel.kind === "desk") {
    const member = memberById.get(activePanel.memberId);
    if (!member) return null;
    const perms = initialData.viewerPermissions;
    return (
      <WorldDeskPanel
        key={`${member.id}:${activePanel.initialTab ?? "overview"}`}
        member={member}
        todayManila={stats.todayManila}
        defaultBreakMinutes={stats.defaultBreakMinutes}
        isSelf={member.id === currentUserId}
        isSitting={isSitting}
        viewerCanSeeTimeline={perms?.canSeeTimeline ?? true}
        viewerCanUpload={perms?.canUpload ?? true}
        initialTab={activePanel.initialTab}
        onToggleSit={onToggleSit}
        onWave={() => onWaveAt(member)}
        onDailyLogUpdated={onDailyLogUpdated}
        onChangeDeskStyle={member.id === currentUserId ? onChangeDeskStyle : undefined}
        onDeskShowcaseChange={member.id === currentUserId ? onDeskShowcaseChange : undefined}
        onBoopDesk={member.id === currentUserId ? onBoopDesk : undefined}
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

  if (activePanel.kind === "npc") {
    const live = getNpcLiveStates?.().find((n) => n.id === activePanel.npcId) ?? null;
    return (
      <WorldNpcCard
        npcId={activePanel.npcId}
        liveState={live}
        onAction={(id, action) => onInteractNpc?.(id, action) ?? null}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "corkboard") {
    const resolvedPhase =
      skyMood === "live" ? resolveSkyPhaseFromHour(getManilaDecimalHour()) : skyMood;
    return (
      <WorldCorkboardPanel
        polaroids={initialData.polaroids}
        posts={corkboardPosts}
        currentUserId={currentUserId}
        currentUserFirstName={currentUserFirstName}
        viewerCanSeeFeed={initialData.viewerPermissions?.canSeeFeed ?? true}
        skyPhase={resolvedPhase}
        liveNpcs={getNpcLiveStates?.() ?? []}
        sendWorldEvent={sendWorldEvent}
        subscribeWorldEvent={subscribeWorldEvent}
        onWalkToPoint={onWalkToPoint}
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

  if (
    activePanel.kind === "campfire" ||
    activePanel.kind === "fountain" ||
    activePanel.kind === "jeepney-stop"
  ) {
    return (
      <WorldOutdoorStationPanel
        mode={activePanel.kind}
        soundscape={soundscape}
        wishCount={wishCount}
        onSitCampfire={onSitCampfire}
        onToastMarshmallow={onToastMarshmallow}
        onEnableCampfireAudio={onEnableCampfireAudio}
        onTossCoin={onTossCoin}
        onShuttleRide={onShuttleRide}
        onMountBike={onMountBike}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "playroom-uno") {
    return (
      <WorldUnoModal
        currentUserId={currentUserId}
        currentUserName={currentUserFirstName}
        graphicsQuality={graphicsQuality}
        sendWorldEvent={sendWorldEvent}
        subscribeWorldEvent={subscribeWorldEvent}
        onWin={() => onPlayroomWin?.("uno")}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "playroom-ttt") {
    return (
      <WorldTttModal
        currentUserId={currentUserId}
        currentUserName={currentUserFirstName}
        graphicsQuality={graphicsQuality}
        sendWorldEvent={sendWorldEvent}
        subscribeWorldEvent={subscribeWorldEvent}
        onWin={() => onPlayroomWin?.("ttt")}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "perya") {
    return onPlayPeryaBet ? (
      <WorldPeryaModal
        pesos={peryaPesos}
        onPlayBet={onPlayPeryaBet}
        onClose={onClose}
      />
    ) : null;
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
      onBrewMatcha={onBrewMatcha}
      onClose={onClose}
    />
  );
}
