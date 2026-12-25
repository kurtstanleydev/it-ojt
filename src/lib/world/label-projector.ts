import type * as THREE from "three";
import { getWorldGrindVisualState } from "@/lib/world/progression/world-grind-visual-bridge";
import type { WorldEmoteId } from "@/lib/world/types";

export interface LabelAnchorData {
  id: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  firstName: string;
  avatarUrl: string | null;
  isSelf: boolean;
  isOnline: boolean;
  isClockedIn: boolean;
  isNpc?: boolean;
  chatText: string | null;
  emote: WorldEmoteId | null;
}

const EMOTE_META: Record<WorldEmoteId, { label: string; color: string }> = {
  wave: { label: "Wave!", color: "#3B82F6" },
  cheer: { label: "Yay!!", color: "#EC4899" },
  coffee: { label: "Coffee?", color: "#C26D2D" },
  focus: { label: "Focusing", color: "#10B981" },
  help: { label: "Need Help!", color: "#EF4444" },
  uwian: { label: "Uwian Na!", color: "#8B5CF6" },
  dance: { label: "Vibing!", color: "#F59E0B" },
  stretch: { label: "Stretch!", color: "#14B8A6" },
};

interface ManagedLabelNode {
  root: HTMLDivElement;
  chatEl: HTMLDivElement;
  emoteEl: HTMLDivElement;
  badgeEl: HTMLDivElement;
  dotEl: HTMLSpanElement;
  lastChat: string | null;
  lastEmote: WorldEmoteId | null;
  lastBadgeKey: string;
  lastStatusKey: string;
  lastIsNpc: boolean;
  lastVisible: boolean;
  lastSx: number;
  lastSy: number;
}

export class WorldLabelProjector {
  private readonly host: HTMLDivElement;
  private readonly nodes = new Map<string, ManagedLabelNode>();
  private readonly activeIds = new Set<string>();
  private projVec: THREE.Vector3 | null = null;

  constructor(host: HTMLDivElement) {
    this.host = host;
  }

  private getOrCreate(anchor: LabelAnchorData): ManagedLabelNode {
    const existing = this.nodes.get(anchor.id);
    if (existing) return existing;

    const root = document.createElement("div");
    root.style.position = "absolute";
    root.style.left = "0";
    root.style.top = "0";
    root.style.pointerEvents = "none";
    root.style.willChange = "transform";
    root.className = "flex flex-col items-center gap-1 select-none";

    const chatEl = document.createElement("div");
    chatEl.className =
      "hidden max-w-[232px] line-clamp-2 rounded-xl border border-border bg-surface/95 px-2.5 py-1 text-center text-[11px] leading-snug font-medium break-words text-foreground shadow-[var(--shadow-popover)]";

    const emoteEl = document.createElement("div");
    emoteEl.className =
      "hidden rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm";

    const badgeEl = document.createElement("div");
    badgeEl.className =
      "hidden items-center gap-1 rounded-full border border-amber-400/35 bg-[#0B0F18]/92 px-2 py-0.5 font-mono text-[9px] font-bold tracking-wide text-amber-200 shadow-sm";

    const pill = document.createElement("div");
    pill.className =
      "flex items-center gap-1.5 rounded-full border border-border/80 bg-surface/92 px-2 py-0.5 text-[10.5px] font-semibold text-foreground shadow-sm";

    if (anchor.avatarUrl) {
      const img = document.createElement("img");
      img.src = anchor.avatarUrl;
      img.alt = "";
      img.decoding = "async";
      img.className = "h-4 w-4 rounded-full object-cover";
      pill.appendChild(img);
    }

    const dotEl = document.createElement("span");
    dotEl.className = "h-1.5 w-1.5 rounded-full";
    if (anchor.isNpc) dotEl.style.display = "none";
    pill.appendChild(dotEl);

    const nameSpan = document.createElement("span");
    nameSpan.textContent = anchor.isSelf
      ? `${anchor.firstName} (You)`
      : anchor.firstName;
    pill.appendChild(nameSpan);

    root.appendChild(chatEl);
    root.appendChild(emoteEl);
    root.appendChild(pill);
    root.appendChild(badgeEl);
    this.host.appendChild(root);

    const node: ManagedLabelNode = {
      root,
      chatEl,
      emoteEl,
      badgeEl,
      dotEl,
      lastChat: null,
      lastEmote: null,
      lastBadgeKey: "",
      lastStatusKey: "",
      lastIsNpc: Boolean(anchor.isNpc),
      lastVisible: true,
      lastSx: Number.NaN,
      lastSy: Number.NaN,
    };
    this.nodes.set(anchor.id, node);
    return node;
  }

  public sync(
    three: typeof THREE,
    camera: THREE.PerspectiveCamera,
    viewW: number,
    viewH: number,
    anchors: readonly LabelAnchorData[],
  ): void {
    if (anchors.length === 0 && this.nodes.size === 0) return;
    this.activeIds.clear();
    if (!this.projVec) this.projVec = new three.Vector3();
    const vec = this.projVec;

    for (let i = 0; i < anchors.length; i += 1) {
      const anchor = anchors[i]!;
      this.activeIds.add(anchor.id);
      const node = this.getOrCreate(anchor);

      vec.set(anchor.worldX, anchor.worldY, anchor.worldZ);
      vec.project(camera);

      const inFront = vec.z >= -1 && vec.z <= 1;
      const sx = (vec.x * 0.5 + 0.5) * viewW;
      const sy = (-vec.y * 0.5 + 0.5) * viewH;
      const onScreen =
        inFront && sx > -60 && sx < viewW + 60 && sy > -40 && sy < viewH + 40;

      if (!onScreen) {
        if (node.lastVisible) {
          node.lastVisible = false;
          node.root.style.display = "none";
          node.root.style.willChange = "auto";
        }
        continue;
      }

      if (!node.lastVisible) {
        node.lastVisible = true;
        node.root.style.display = "";
        node.root.style.willChange = "transform";
      }

      if (
        Number.isNaN(node.lastSx) ||
        Math.abs(sx - node.lastSx) >= 0.5 ||
        Math.abs(sy - node.lastSy) >= 0.5
      ) {
        const qx = Math.round(sx * 2) * 0.5;
        const qy = Math.round(sy * 2) * 0.5;
        node.lastSx = qx;
        node.lastSy = qy;
        node.root.style.transform = `translate3d(${qx}px, ${qy}px, 0) translate(-50%, -100%)`;
      }

      const isNpc = Boolean(anchor.isNpc);
      if (node.lastIsNpc !== isNpc) {
        node.lastIsNpc = isNpc;
        node.dotEl.style.display = isNpc ? "none" : "";
      }

      if (!isNpc) {
        const statusKey = anchor.isOnline
          ? "online"
          : anchor.isClockedIn
            ? "shift"
            : "off";
        if (node.lastStatusKey !== statusKey) {
          node.lastStatusKey = statusKey;
          node.dotEl.style.backgroundColor =
            statusKey === "online"
              ? "#22C55E"
              : statusKey === "shift"
                ? "#38BDF8"
                : "#94A3B8";
        }
      }

      if (node.lastChat !== anchor.chatText) {
        node.lastChat = anchor.chatText;
        if (anchor.chatText) {
          node.chatEl.textContent = anchor.chatText;
          node.chatEl.classList.remove("hidden");
        } else {
          node.chatEl.classList.add("hidden");
        }
      }

      if (node.lastEmote !== anchor.emote) {
        node.lastEmote = anchor.emote;
        if (anchor.emote) {
          const meta = EMOTE_META[anchor.emote];
          node.emoteEl.textContent = meta.label;
          node.emoteEl.style.backgroundColor = meta.color;
          node.emoteEl.classList.remove("hidden");
        } else {
          node.emoteEl.classList.add("hidden");
        }
      }

      const grindBadge = !isNpc
        ? getWorldGrindVisualState().badgesByUserId.get(anchor.id)
        : undefined;
      const badgeKey = grindBadge
        ? `${grindBadge.level}|${grindBadge.title ?? ""}|${grindBadge.winStreak}|${grindBadge.hasCrown ? 1 : 0}`
        : "";
      if (node.lastBadgeKey !== badgeKey) {
        node.lastBadgeKey = badgeKey;
        if (grindBadge && (grindBadge.title || grindBadge.level >= 2 || grindBadge.winStreak >= 2 || grindBadge.hasCrown)) {
          const parts: string[] = [];
          if (grindBadge.hasCrown) parts.push("CROWN");
          if (grindBadge.title) parts.push(grindBadge.title);
          else parts.push(`LV ${grindBadge.level}`);
          if (grindBadge.winStreak >= 2) parts.push(`${grindBadge.winStreak}W`);
          node.badgeEl.textContent = parts.join(" · ");
          node.badgeEl.classList.remove("hidden");
          node.badgeEl.classList.add("inline-flex");
        } else {
          node.badgeEl.classList.add("hidden");
          node.badgeEl.classList.remove("inline-flex");
        }
      }
    }

    for (const [id, node] of this.nodes.entries()) {
      if (!this.activeIds.has(id)) {
        node.root.remove();
        this.nodes.delete(id);
      }
    }
  }

  public dispose(): void {
    for (const node of this.nodes.values()) {
      node.root.remove();
    }
    this.nodes.clear();
    this.activeIds.clear();
  }
}
