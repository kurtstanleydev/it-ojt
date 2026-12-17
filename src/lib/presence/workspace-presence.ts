import type { ProfileRole } from "@/types/database.types";

export type WorkspacePresenceArea =
  | "timeline"
  | "feed"
  | "world"
  | "upload"
  | "review"
  | "reports"
  | "settings"
  | "profile";

export interface WorkspacePresenceMeta {
  userId?: string;
  fullName?: string;
  avatarUrl?: string | null;
  role?: ProfileRole;
  area?: WorkspacePresenceArea;
  detail?: string | null;
  joinedAt?: number;
}

export interface WorkspacePresencePeer {
  userId: string;
  fullName: string;
  firstName: string;
  avatarUrl: string | null;
  role: ProfileRole;
  area: WorkspacePresenceArea;
  detail: string | null;
  joinedAt: number;
}

export interface WorkspacePresenceSnapshot {
  peers: WorkspacePresencePeer[];
  worldPeers: WorkspacePresencePeer[];
  onlineById: ReadonlyMap<string, WorkspacePresencePeer>;
  connected: boolean;
}

const VALID_AREAS = new Set<string>([
  "timeline",
  "feed",
  "world",
  "upload",
  "review",
  "reports",
  "settings",
  "profile",
]);

const VALID_ROLES = new Set<string>(["admin", "mentor", "member"]);

const AREA_LABELS: Record<WorkspacePresenceArea, string> = {
  timeline: "On Timeline",
  feed: "In Team Feed",
  world: "In OJT World",
  upload: "Uploading photos",
  review: "In Review queue",
  reports: "On Reports",
  settings: "In Settings",
  profile: "Viewing profile",
};

const WORLD_SHOP_LABELS: Record<string, string> = {
  gym: "Gym",
  starsbak: "Starsbak",
  jabili: "Jabili",
  "seven-evelyn": "7-Evelyn",
};

const WORLD_ACTIVITY_LABELS: Record<string, string> = {
  uno: "Playing UNO",
  ttt: "Playing Tic-Tac-Toe",
  basketball: "Playing Basketball",
  boxing: "Boxing",
  workout: "Working out",
  kiosk: "Ordering food",
  badminton: "Playing Badminton",
  pickleball: "Playing Pickleball",
  karting: "Kart Racing",
};

const WORLD_VEHICLE_LABELS: Record<string, string> = {
  "motorcycle-scooter": "Riding scooter",
  "motorcycle-sport": "Riding bike",
  "jeepney-passenger": "Riding jeepney",
};

export function extractFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0];
  return first || "Teammate";
}

export function derivePresenceAreaFromPathname(
  pathname: string | null | undefined,
): WorkspacePresenceArea {
  if (!pathname || pathname === "/" || pathname.startsWith("/day/")) {
    return "timeline";
  }
  if (pathname === "/world" || pathname.startsWith("/world/")) return "world";
  if (pathname === "/feed" || pathname.startsWith("/feed/")) return "feed";
  if (pathname === "/upload" || pathname.startsWith("/upload/")) return "upload";
  if (pathname === "/review" || pathname.startsWith("/review/")) return "review";
  if (pathname === "/reports" || pathname.startsWith("/reports/")) return "reports";
  if (pathname === "/settings" || pathname.startsWith("/settings/")) return "settings";
  if (pathname.startsWith("/profile/")) return "profile";
  return "timeline";
}

export function formatWorldPresenceDetail(input: {
  shopId?: string | null;
  activity?: string | null;
  vehicleKind?: string | null;
}): string | null {
  if (input.activity && WORLD_ACTIVITY_LABELS[input.activity]) {
    return WORLD_ACTIVITY_LABELS[input.activity] ?? null;
  }
  if (input.shopId && WORLD_SHOP_LABELS[input.shopId]) {
    return WORLD_SHOP_LABELS[input.shopId] ?? null;
  }
  if (input.vehicleKind && WORLD_VEHICLE_LABELS[input.vehicleKind]) {
    return WORLD_VEHICLE_LABELS[input.vehicleKind] ?? null;
  }
  return null;
}

export function formatPresenceStatusLabel(peer: {
  area: WorkspacePresenceArea;
  detail: string | null;
}): string {
  if (peer.area === "world") {
    return peer.detail ? `In World · ${peer.detail}` : "In OJT World";
  }
  return AREA_LABELS[peer.area] ?? "Online";
}

function sanitizeDetail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, 48);
  return trimmed.length > 0 ? trimmed : null;
}

function parseArea(raw: unknown): WorkspacePresenceArea {
  return typeof raw === "string" && VALID_AREAS.has(raw)
    ? (raw as WorkspacePresenceArea)
    : "timeline";
}

function parseRole(raw: unknown): ProfileRole {
  return typeof raw === "string" && VALID_ROLES.has(raw)
    ? (raw as ProfileRole)
    : "member";
}

function pickBestSessionMeta(
  metas: WorkspacePresenceMeta[],
): WorkspacePresenceMeta | null {
  if (metas.length === 0) return null;
  // If a user has multiple tabs open, prioritize an active OJT World tab,
  // otherwise use the newest presence entry.
  for (let i = metas.length - 1; i >= 0; i -= 1) {
    const candidate = metas[i];
    if (candidate && parseArea(candidate.area) === "world") {
      return candidate;
    }
  }
  return metas[metas.length - 1] ?? metas[0] ?? null;
}

export function reconcileWorkspacePresence(
  rawState: Record<string, WorkspacePresenceMeta[]>,
  currentUserId: string,
): WorkspacePresencePeer[] {
  const peers: WorkspacePresencePeer[] = [];

  for (const [key, metas] of Object.entries(rawState)) {
    if (!key || key === currentUserId || !Array.isArray(metas)) continue;
    const meta = pickBestSessionMeta(metas);
    if (!meta) continue;
    const fullName =
      typeof meta.fullName === "string" && meta.fullName.trim().length > 0
        ? meta.fullName.trim().slice(0, 80)
        : "Teammate";
    const avatarUrl =
      typeof meta.avatarUrl === "string" &&
      (meta.avatarUrl.startsWith("https://") ||
        meta.avatarUrl.startsWith("blob:"))
        ? meta.avatarUrl
        : null;
    peers.push({
      userId: key,
      fullName,
      firstName: extractFirstName(fullName),
      avatarUrl,
      role: parseRole(meta.role),
      area: parseArea(meta.area),
      detail: sanitizeDetail(meta.detail),
      joinedAt:
        typeof meta.joinedAt === "number" && Number.isFinite(meta.joinedAt)
          ? meta.joinedAt
          : 0,
    });
  }

  peers.sort((a, b) => {
    const aWorld = a.area === "world" ? 0 : 1;
    const bWorld = b.area === "world" ? 0 : 1;
    if (aWorld !== bWorld) return aWorld - bWorld;
    return a.fullName.localeCompare(b.fullName);
  });

  return peers;
}

export const WORLD_JOIN_TOAST_COOLDOWN_MS = 5 * 60_000;

export function detectNewlyEnteredWorldPeers(options: {
  prevPeers: WorkspacePresencePeer[];
  nextPeers: WorkspacePresencePeer[];
  notifiedAtByUser: Map<string, number>;
  nowMs: number;
  cooldownMs?: number;
}): WorkspacePresencePeer[] {
  const {
    prevPeers,
    nextPeers,
    notifiedAtByUser,
    nowMs,
    cooldownMs = WORLD_JOIN_TOAST_COOLDOWN_MS,
  } = options;
  const prevWorldIds = new Set(
    prevPeers.filter((p) => p.area === "world").map((p) => p.userId),
  );
  const entered: WorkspacePresencePeer[] = [];

  for (const peer of nextPeers) {
    if (peer.area !== "world") continue;
    if (prevWorldIds.has(peer.userId)) continue;
    const lastNotified = notifiedAtByUser.get(peer.userId) ?? 0;
    if (lastNotified > 0 && nowMs - lastNotified < cooldownMs) continue;
    notifiedAtByUser.set(peer.userId, nowMs);
    entered.push(peer);
  }

  return entered;
}

// ---------------------------------------------------------------------------
// Module-scoped external store (zero provider nesting; works in any client leaf)
// ---------------------------------------------------------------------------

const EMPTY_SNAPSHOT: WorkspacePresenceSnapshot = {
  peers: [],
  worldPeers: [],
  onlineById: new Map(),
  connected: false,
};

let snapshot: WorkspacePresenceSnapshot = EMPTY_SNAPSHOT;
let localWorldDetail: string | null = null;
const storeListeners = new Set<() => void>();
const localDetailListeners = new Set<() => void>();

function emitStore() {
  for (const listener of storeListeners) {
    listener();
  }
}

export function subscribeWorkspacePresence(listener: () => void): () => void {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

export function getWorkspacePresenceSnapshot(): WorkspacePresenceSnapshot {
  return snapshot;
}

export function getWorkspacePresenceServerSnapshot(): WorkspacePresenceSnapshot {
  return EMPTY_SNAPSHOT;
}

export function setWorkspacePresenceState(
  peers: WorkspacePresencePeer[],
  connected: boolean,
): void {
  const worldPeers = peers.filter((p) => p.area === "world");
  const onlineById = new Map<string, WorkspacePresencePeer>(
    peers.map((p) => [p.userId, p]),
  );
  snapshot = { peers, worldPeers, onlineById, connected };
  emitStore();
}

export function resetWorkspacePresenceState(): void {
  snapshot = EMPTY_SNAPSHOT;
  localWorldDetail = null;
  emitStore();
}

export function reportLocalWorldPresence(
  input: {
    shopId?: string | null;
    activity?: string | null;
    vehicleKind?: string | null;
  } | null,
): void {
  const next = input ? formatWorldPresenceDetail(input) : null;
  if (next === localWorldDetail) return;
  localWorldDetail = next;
  for (const listener of localDetailListeners) {
    listener();
  }
}

export function getLocalWorldPresenceDetail(): string | null {
  return localWorldDetail;
}

export function subscribeLocalWorldDetail(listener: () => void): () => void {
  localDetailListeners.add(listener);
  return () => {
    localDetailListeners.delete(listener);
  };
}
