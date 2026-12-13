"use client";

import {
  ArrowUpRight,
  Camera,
  ClipboardList,
  Coffee,
  Compass,
  Cpu,
  Dumbbell,
  Flame,
  Mail,
  MapPin,
  MessageSquare,
  Palette,
  Pin,
  Sparkles,
  Store,
  Timer,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { buildMemberProfileHref } from "@/lib/profile/profile-links";
import type {
  WorldAccessoryId,
  WorldActivePanel,
  WorldActivityEntry,
  WorldAvatarStyle,
  WorldMemberSnapshot,
  WorldRenderSettings,
  WorldZoneId,
} from "@/lib/world/types";
import { cn } from "@/lib/utils";

const SKIN_SWATCHES = ["#FBE3D3", "#F5D0B5", "#DDA982", "#9E6B47"] as const;

const SHIRT_SWATCHES = [
  "#5B8DEF",
  "#47B881",
  "#F59E56",
  "#9F7AEA",
  "#EC6B99",
  "#38B2AC",
  "#E96B56",
  "#F2C94C",
  "#5E8B7E",
  "#334155",
] as const;

const ACCESSORIES: ReadonlyArray<{ id: WorldAccessoryId; label: string }> = [
  { id: "none", label: "Classic Hair" },
  { id: "headphones", label: "Headphones" },
  { id: "cap", label: "Baseball Cap" },
  { id: "glasses", label: "Round Glasses" },
  { id: "sunhat", label: "Straw Sun Hat" },
  { id: "beanie", label: "Knit Beanie" },
  { id: "sprout", label: "Leaf Sprout" },
  { id: "crown", label: "486h Crown" },
];

interface WorldRosterDrawerProps {
  members: readonly WorldMemberSnapshot[];
  onlineUserIds: readonly string[];
  currentUserId: string;
  isAdmin: boolean;
  unreadNotificationsCount: number;
  pendingReviewCount: number;
  clockText: string;
  focusActive: boolean;
  selfStyle: WorldAvatarStyle;
  renderSettings: WorldRenderSettings;
  activity: readonly WorldActivityEntry[];
  onChangeStyle: (next: WorldAvatarStyle) => void;
  onChangeRenderSettings: (next: WorldRenderSettings) => void;
  onWalkToDesk: (memberId: string) => void;
  onWalkToZone: (zoneId: WorldZoneId) => void;
  onOpenPanel: (panel: WorldActivePanel) => void;
  onToggleFocusTimer: () => void;
  onSnapPostcard: () => void;
  onClose: () => void;
}

export function WorldRosterDrawer({
  members,
  onlineUserIds,
  currentUserId,
  isAdmin,
  unreadNotificationsCount,
  pendingReviewCount,
  clockText,
  focusActive,
  selfStyle,
  renderSettings,
  activity,
  onChangeStyle,
  onChangeRenderSettings,
  onWalkToDesk,
  onWalkToZone,
  onOpenPanel,
  onToggleFocusTimer,
  onSnapPostcard,
  onClose,
}: WorldRosterDrawerProps) {
  const [tab, setTab] = useState<"roster" | "style" | "activity">("roster");
  const onlineSet = new Set(onlineUserIds);

  const sortedMembers = [...members].sort((a, b) => {
    const aScore =
      (onlineSet.has(a.id) ? 2 : 0) + (a.shiftStatus === "clocked_in" ? 1 : 0);
    const bScore =
      (onlineSet.has(b.id) ? 2 : 0) + (b.shiftStatus === "clocked_in" ? 1 : 0);
    if (aScore !== bScore) return bScore - aScore;
    return a.fullName.localeCompare(b.fullName);
  });

  return (
    <aside className="absolute top-12 right-2.5 bottom-16 z-30 flex w-[calc(100%-1.25rem)] max-w-[300px] flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)] sm:bottom-3">
      <div className="flex items-center justify-between gap-1 border-b border-border px-2.5 py-2">
        <div role="tablist" className="flex items-center gap-1">
          {(
            [
              { id: "roster", label: "Island", icon: Users },
              { id: "style", label: "Wardrobe", icon: Palette },
              { id: "activity", label: "Log", icon: MessageSquare },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-md px-2 font-mono text-[11px] font-medium transition-colors",
                tab === id
                  ? "bg-subtle font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3 w-3" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close island menu"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
        {tab === "roster" ? (
          <div className="space-y-3">
            {/* Compact Station & Tool Shortcuts */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: "Standup", icon: ClipboardList, action: () => onOpenPanel({ kind: "whiteboard" }), badge: 0 },
                { label: "Mailbox", icon: Mail, action: () => onOpenPanel({ kind: "mailbox" }), badge: unreadNotificationsCount },
                { label: "Board", icon: Pin, action: () => onOpenPanel({ kind: "corkboard" }), badge: 0 },
                { label: "486h Map", icon: Compass, action: () => onOpenPanel({ kind: "expedition" }), badge: 0 },
                { label: "Server", icon: Cpu, action: () => onOpenPanel({ kind: "server-rack" }), badge: isAdmin ? pendingReviewCount : 0 },
                { label: focusActive ? "Stop 25m" : "Focus 25m", icon: Timer, action: onToggleFocusTimer, badge: 0 },
                { label: "Postcard", icon: Camera, action: onSnapPostcard, badge: 0 },
                { label: "Campfire", icon: Flame, action: () => onWalkToZone("campfire"), badge: 0 },
                { label: "My Desk", icon: MapPin, action: () => onWalkToDesk(currentUserId), badge: 0 },
              ].map(({ label, icon: Icon, action, badge }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    action();
                    onClose();
                  }}
                  className="relative flex flex-col items-center justify-center gap-1 rounded-lg border border-border bg-canvas px-1.5 py-2 font-mono text-[10px] font-medium text-foreground hover:bg-subtle"
                >
                  {badge > 0 ? (
                    <span className="absolute top-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  ) : null}
                  <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "jabili", label: "Jabili", icon: UtensilsCrossed, color: "text-red-500" },
                  { id: "starsbak", label: "Starsbak", icon: Coffee, color: "text-emerald-600" },
                  { id: "seven-evelyn", label: "7-Evelyn", icon: Store, color: "text-orange-500" },
                  { id: "gym", label: "Moby Gym", icon: Dumbbell, color: "text-amber-500" },
                  { id: "fountain", label: "Wishing Pond", icon: Sparkles, color: "text-sky-500" },
                  { id: "coffee-bar", label: "Office Pantry", icon: Coffee, color: "text-amber-600" },
                ] as const
              ).map(({ id, label, icon: Icon, color }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onWalkToZone(id);
                    onClose();
                  }}
                  className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-border bg-canvas px-2 font-mono text-[10.5px] text-foreground hover:bg-subtle"
                >
                  <Icon className={`h-3 w-3 shrink-0 ${color}`} aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border/70 pt-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Teammates
              </span>
              <span
                suppressHydrationWarning
                className="font-mono text-[10px] text-muted-foreground tabular-nums"
              >
                {clockText}
              </span>
            </div>

            <div className="space-y-1.5">
              {sortedMembers.map((m) => {
                const isOnline = onlineSet.has(m.id);
                const isInShift = m.shiftStatus === "clocked_in";
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/75 bg-canvas px-2.5 py-1.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <SettingsAvatar
                        name={m.fullName}
                        seed={m.id}
                        avatarUrl={m.avatarUrl}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-foreground">
                          {m.firstName}
                          {m.id === currentUserId ? " (You)" : ""}
                        </p>
                        <p className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              isOnline
                                ? "bg-emerald-500"
                                : isInShift
                                  ? "bg-sky-500"
                                  : "bg-muted-foreground/40",
                            )}
                          />
                          {isOnline
                            ? "On Island"
                            : isInShift
                              ? "On Shift"
                              : `${m.totalRenderedHours.toFixed(0)}h`}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onWalkToDesk(m.id);
                          onClose();
                        }}
                        title="Walk to desk"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-subtle hover:text-foreground"
                      >
                        <MapPin className="h-3 w-3" />
                      </button>
                      <Link
                        href={buildMemberProfileHref(m.id, { from: "world" })}
                        title="Open profile"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-subtle hover:text-foreground"
                      >
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {tab === "style" ? (
          <div className="space-y-4 p-1">
            <div className="space-y-2">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Skin Tone
              </p>
              <div className="flex flex-wrap gap-2">
                {SKIN_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Skin tone ${hex}`}
                    onClick={() =>
                      onChangeStyle({ ...selfStyle, skinColor: hex })
                    }
                    style={{ backgroundColor: hex }}
                    className={cn(
                      "h-7 w-7 rounded-full border border-black/15 transition-transform",
                      selfStyle.skinColor === hex
                        ? "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-surface"
                        : "opacity-85 hover:opacity-100",
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Cozy Sweater
              </p>
              <div className="flex flex-wrap gap-2">
                {SHIRT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Sweater color ${hex}`}
                    onClick={() =>
                      onChangeStyle({ ...selfStyle, shirtColor: hex })
                    }
                    style={{ backgroundColor: hex }}
                    className={cn(
                      "h-7 w-7 rounded-full transition-transform",
                      selfStyle.shirtColor === hex
                        ? "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-surface"
                        : "opacity-80 hover:opacity-100",
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                3D Hat &amp; Accessory
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {ACCESSORIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onChangeStyle({ ...selfStyle, accessory: item.id })
                    }
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-left font-mono text-[11px] font-medium transition-colors",
                      selfStyle.accessory === item.id
                        ? "border-primary bg-primary/12 text-primary"
                        : "border-border bg-canvas text-foreground hover:bg-subtle",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-border/75 pt-3">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Graphics &amp; Frame Rate
              </p>

              <div className="grid grid-cols-3 gap-1.5">
                {([30, 60, 120] as const).map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() =>
                      onChangeRenderSettings({ ...renderSettings, fpsCap: cap })
                    }
                    className={cn(
                      "rounded-lg border px-2 py-1.5 font-mono text-[10.5px] font-medium transition-colors",
                      renderSettings.fpsCap === cap
                        ? "border-primary bg-primary/12 text-primary"
                        : "border-border bg-canvas text-foreground hover:bg-subtle",
                    )}
                  >
                    {cap} FPS
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "eco", label: "Eco" },
                    { id: "balanced", label: "Balanced" },
                    { id: "high", label: "High" },
                  ] as const
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      onChangeRenderSettings({ ...renderSettings, quality: id })
                    }
                    className={cn(
                      "rounded-lg border px-2 py-1.5 font-mono text-[10.5px] font-medium transition-colors",
                      renderSettings.quality === id
                        ? "border-primary bg-primary/12 text-primary"
                        : "border-border bg-canvas text-foreground hover:bg-subtle",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  onChangeRenderSettings({
                    ...renderSettings,
                    showFps: !renderSettings.showFps,
                  })
                }
                className={cn(
                  "flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors",
                  renderSettings.showFps
                    ? "border-primary bg-primary/12 text-primary"
                    : "border-border bg-canvas text-foreground hover:bg-subtle",
                )}
              >
                <span>Live FPS Counter</span>
                <span>{renderSettings.showFps ? "ON" : "OFF"}</span>
              </button>
            </div>
          </div>
        ) : null}

        {tab === "activity" ? (
          activity.length > 0 ? (
            <div className="space-y-1.5">
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border/75 bg-canvas px-2.5 py-2 text-xs"
                >
                  <span className="font-semibold text-foreground">
                    {item.authorName}
                  </span>{" "}
                  <span className="text-muted-foreground">{item.text}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center font-mono text-[11px] text-muted-foreground">
              Chat, brew espresso, or toss a pond coin to see room updates.
            </p>
          )
        ) : null}
      </div>
    </aside>
  );
}
