"use client";

import { ArrowUp, Minus, Plus, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import type { WorldShopActionPayload } from "@/components/world/world-shop-panel";
import { WorldMobileControls } from "@/components/world/world-mobile-controls";
import type { NearbyInteractable } from "@/lib/world/layout";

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
import type {
  WorldActivePanel,
  WorldActivityEntry,
  WorldAvatarStyle,
  WorldInitialData,
  WorldMemberSnapshot,
  WorldRenderSettings,
  WorldSoundscape,
  WorldStickyNote,
  WorldZoneId,
} from "@/lib/world/types";

const PANEL_ZONES = new Set([
  "expedition",
  "corkboard",
  "server-rack",
  "coffee-bar",
  "campfire",
  "fountain",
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
  drawerOpen: boolean;
  members: readonly WorldMemberSnapshot[];
  onlineUserIds: readonly string[];
  currentUserId: string;
  clockText: string;
  focusActive: boolean;
  selfStyle: WorldAvatarStyle;
  renderSettings: WorldRenderSettings;
  activity: readonly WorldActivityEntry[];
  onZoom: (delta: number) => void;
  onResetCamera: () => void;
  onJump: () => void;
  onVirtualMove: (dx: number, dy: number) => void;
  onTriggerNearby: () => void;
  onChangeStyle: (next: WorldAvatarStyle) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onOpenExpedition: () => void;
  onOpenCorkboard: () => void;
  onOpenServerRack: () => void;
  onToggleFocusTimer: () => void;
  onSnapPostcard: () => void;
  onCloseDrawer: () => void;
}

export function WorldViewportControls({
  nearby,
  drawerOpen,
  members,
  onlineUserIds,
  currentUserId,
  clockText,
  focusActive,
  selfStyle,
  renderSettings,
  activity,
  onZoom,
  onResetCamera,
  onJump,
  onVirtualMove,
  onTriggerNearby,
  onChangeStyle,
  onChangeRenderSettings,
  onWalkToDesk,
  onWalkToZone,
  onOpenExpedition,
  onOpenCorkboard,
  onOpenServerRack,
  onToggleFocusTimer,
  onSnapPostcard,
  onCloseDrawer,
}: WorldViewportControlsProps) {
  return (
    <>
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
      <WorldMobileControls onMove={onVirtualMove} onJump={onJump} />

      {/* Proximity Action Pill (floats cleanly above bottom HUD without overlap) */}
      {nearby ? (
        <div className="pointer-events-none absolute right-3 bottom-16 left-3 z-20 flex justify-center md:bottom-14">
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

      {drawerOpen ? (
        <WorldRosterDrawer
          members={members}
          onlineUserIds={onlineUserIds}
          currentUserId={currentUserId}
          clockText={clockText}
          focusActive={focusActive}
          selfStyle={selfStyle}
          renderSettings={renderSettings}
          activity={activity}
          onChangeStyle={onChangeStyle}
          onChangeRenderSettings={onChangeRenderSettings}
          onWalkToDesk={onWalkToDesk}
          onWalkToZone={onWalkToZone}
          onOpenExpedition={onOpenExpedition}
          onOpenCorkboard={onOpenCorkboard}
          onOpenServerRack={onOpenServerRack}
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
  memberById: ReadonlyMap<string, WorldMemberSnapshot>;
  currentUserId: string;
  currentUserFirstName: string;
  isSitting: boolean;
  notes: readonly WorldStickyNote[];
  onlineCount: number;
  coffeeCups: number;
  wishCount: number;
  soundscape: WorldSoundscape;
  onToggleSit: () => void;
  onSitCampfire: () => void;
  onToastMarshmallow: () => void;
  onEnableCampfireAudio: () => void;
  onTossCoin: (fortune: string) => void;
  onShopAction: (payload: WorldShopActionPayload) => void;
  onWaveAt: (member: WorldMemberSnapshot) => void;
  onWalkToDesk: (memberId: string) => void;
  onAddNote: (body: string, color: WorldStickyNote["color"]) => void;
  onDeleteNote: (id: string) => void;
  onBrewCoffee: () => void;
  onClose: () => void;
}

export function WorldActiveModal({
  activePanel,
  initialData,
  memberById,
  currentUserId,
  currentUserFirstName,
  isSitting,
  notes,
  onlineCount,
  coffeeCups,
  wishCount,
  soundscape,
  onToggleSit,
  onSitCampfire,
  onToastMarshmallow,
  onEnableCampfireAudio,
  onTossCoin,
  onShopAction,
  onWaveAt,
  onWalkToDesk,
  onAddNote,
  onDeleteNote,
  onBrewCoffee,
  onClose,
}: WorldActiveModalProps) {
  if (!activePanel) return null;

  if (activePanel.kind === "desk") {
    const member = memberById.get(activePanel.memberId);
    if (!member) return null;
    return (
      <WorldDeskPanel
        member={member}
        todayManila={initialData.stats.todayManila}
        isSelf={member.id === currentUserId}
        isSitting={isSitting}
        onToggleSit={onToggleSit}
        onWave={() => onWaveAt(member)}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "expedition") {
    return (
      <WorldExpeditionPanel
        members={initialData.members}
        stats={initialData.stats}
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
        notes={notes}
        currentUserId={currentUserId}
        onAddNote={onAddNote}
        onDeleteNote={onDeleteNote}
        onClose={onClose}
      />
    );
  }

  if (activePanel.kind === "campfire" || activePanel.kind === "fountain") {
    return (
      <WorldOutdoorStationPanel
        mode={activePanel.kind}
        soundscape={soundscape}
        wishCount={wishCount}
        onSitCampfire={onSitCampfire}
        onToastMarshmallow={onToastMarshmallow}
        onEnableCampfireAudio={onEnableCampfireAudio}
        onTossCoin={onTossCoin}
        onClose={onClose}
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
        onClose={onClose}
      />
    );
  }

  return (
    <WorldTelemetryPanel
      mode={activePanel.kind}
      stats={initialData.stats}
      members={initialData.members}
      onlineCount={onlineCount}
      coffeeCups={coffeeCups}
      onBrewCoffee={onBrewCoffee}
      onClose={onClose}
    />
  );
}
