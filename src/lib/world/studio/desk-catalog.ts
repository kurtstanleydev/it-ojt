import type {
  SavedWorldDeskLamp,
  SavedWorldDeskPet,
  SavedWorldDeskStyle,
  SavedWorldDeskWallpaper,
  SavedWorldDeskWood,
} from "@/lib/preferences/constants";

export type WorldDeskStyle = SavedWorldDeskStyle;

export interface DeskWoodMeta {
  readonly id: SavedWorldDeskWood;
  readonly label: string;
  readonly topHex: string;
  readonly trimHex: string;
  readonly legHex: string;
}

export const DESK_WOOD_OPTIONS: readonly DeskWoodMeta[] = [
  { id: "oak", label: "Honey Oak", topHex: "#DBA976", trimHex: "#C28B59", legHex: "#8C5D3C" },
  { id: "walnut", label: "Walnut", topHex: "#6F4E37", trimHex: "#543927", legHex: "#382519" },
  { id: "birch", label: "Pale Birch", topHex: "#EADBC8", trimHex: "#D4C0A5", legHex: "#9A846B" },
  { id: "slate", label: "Matte Slate", topHex: "#334155", trimHex: "#1E293B", legHex: "#0F172A" },
  { id: "sakura", label: "Warm Rose", topHex: "#E8B9B3", trimHex: "#CE9690", legHex: "#8E5E5A" },
] as const;

export const DESK_WOOD_BY_ID: Record<SavedWorldDeskWood, DeskWoodMeta> = {
  oak: DESK_WOOD_OPTIONS[0]!,
  walnut: DESK_WOOD_OPTIONS[1]!,
  birch: DESK_WOOD_OPTIONS[2]!,
  slate: DESK_WOOD_OPTIONS[3]!,
  sakura: DESK_WOOD_OPTIONS[4]!,
};

export const DESK_WALLPAPER_OPTIONS: ReadonlyArray<{
  id: SavedWorldDeskWallpaper;
  label: string;
  swatch: string;
}> = [
  { id: "code", label: "IDE Code", swatch: "#1E293B" },
  { id: "terminal", label: "Terminal", swatch: "#064E3B" },
  { id: "ocean", label: "Ocean", swatch: "#0369A1" },
  { id: "sunset", label: "Sunset", swatch: "#C2410C" },
  { id: "lofi", label: "Lo-Fi", swatch: "#5B21B6" },
] as const;

export const DESK_PET_OPTIONS: ReadonlyArray<{
  id: SavedWorldDeskPet;
  label: string;
}> = [
  { id: "none", label: "Clean" },
  { id: "succulent", label: "Succulent" },
  { id: "cactus", label: "Mini Cactus" },
  { id: "cat-fig", label: "Lucky Cat" },
  { id: "duck", label: "Rubber Duck" },
  { id: "matcha", label: "Damo Matcha" },
  { id: "coffee", label: "Iced Coffee" },
  { id: "globe", label: "Mini Globe" },
] as const;

export const DESK_LAMP_OPTIONS: ReadonlyArray<{
  id: SavedWorldDeskLamp;
  label: string;
}> = [
  { id: "banker", label: "Banker" },
  { id: "neon-bar", label: "Lightbar" },
  { id: "orb", label: "Warm Orb" },
  { id: "none", label: "None" },
] as const;

export const DESK_CHAIR_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: "Sage", hex: "#5E8B7E" },
  { label: "Graphite", hex: "#334155" },
  { label: "Cobalt", hex: "#2563EB" },
  { label: "Terracotta", hex: "#C26D53" },
  { label: "Sand", hex: "#BFA78A" },
  { label: "Plum", hex: "#6D4C7D" },
  { label: "Rose", hex: "#BE5A7A" },
  { label: "Obsidian", hex: "#18181B" },
] as const;

export const DESK_MAT_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: "Charcoal", hex: "#273345" },
  { label: "Moss", hex: "#3F5E56" },
  { label: "Navy", hex: "#1E3A5F" },
  { label: "Sandstone", hex: "#B59E84" },
  { label: "Cocoa", hex: "#4A362C" },
  { label: "Slate", hex: "#475569" },
  { label: "Rosewood", hex: "#7C3F58" },
  { label: "Cream", hex: "#D6CFC4" },
] as const;

export const DESK_RGB_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: "Sky", hex: "#38BDF8" },
  { label: "Emerald", hex: "#34D399" },
  { label: "Warm Gold", hex: "#F59E0B" },
  { label: "Violet", hex: "#A78BFA" },
  { label: "Coral", hex: "#FB7185" },
  { label: "Ice White", hex: "#E2E8F0" },
] as const;

export const DESK_QUICK_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  style: WorldDeskStyle;
}> = [
  {
    id: "studio-oak",
    label: "Studio Oak",
    style: {
      woodFinish: "oak",
      chairColor: "#5E8B7E",
      matColor: "#273345",
      rgbColor: "#38BDF8",
      wallpaper: "code",
      deskPet: "succulent",
      lampStyle: "banker",
    },
  },
  {
    id: "midnight-dev",
    label: "Midnight Dev",
    style: {
      woodFinish: "slate",
      chairColor: "#18181B",
      matColor: "#1E3A5F",
      rgbColor: "#34D399",
      wallpaper: "terminal",
      deskPet: "duck",
      lampStyle: "neon-bar",
    },
  },
  {
    id: "warm-walnut",
    label: "Warm Walnut",
    style: {
      woodFinish: "walnut",
      chairColor: "#C26D53",
      matColor: "#4A362C",
      rgbColor: "#F59E0B",
      wallpaper: "sunset",
      deskPet: "coffee",
      lampStyle: "orb",
    },
  },
  {
    id: "matcha-nordic",
    label: "Nordic Matcha",
    style: {
      woodFinish: "birch",
      chairColor: "#5E8B7E",
      matColor: "#3F5E56",
      rgbColor: "#34D399",
      wallpaper: "ocean",
      deskPet: "matcha",
      lampStyle: "orb",
    },
  },
  {
    id: "sakura-lofi",
    label: "Sakura Lo-Fi",
    style: {
      woodFinish: "sakura",
      chairColor: "#BE5A7A",
      matColor: "#7C3F58",
      rgbColor: "#FB7185",
      wallpaper: "lofi",
      deskPet: "cat-fig",
      lampStyle: "neon-bar",
    },
  },
] as const;

export const DEFAULT_WORLD_DESK_STYLE: WorldDeskStyle = {
  woodFinish: "oak",
  chairColor: "#5E8B7E",
  matColor: "#273345",
  rgbColor: "#38BDF8",
  wallpaper: "code",
  deskPet: "succulent",
  lampStyle: "banker",
};

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

export function resolveWorldDeskStyle(
  raw: Partial<WorldDeskStyle> | null | undefined,
  deskTier = 0,
): WorldDeskStyle {
  const defaultPet: SavedWorldDeskPet = deskTier >= 3 ? "succulent" : deskTier === 1 ? "coffee" : "none";
  const defaultLamp: SavedWorldDeskLamp = deskTier >= 2 ? "banker" : "none";
  if (!raw) {
    return {
      ...DEFAULT_WORLD_DESK_STYLE,
      deskPet: defaultPet,
      lampStyle: defaultLamp,
    };
  }
  const tag = typeof raw.nameplateTag === "string" ? raw.nameplateTag.trim().slice(0, 14) : "";
  return {
    woodFinish: raw.woodFinish && raw.woodFinish in DESK_WOOD_BY_ID ? raw.woodFinish : "oak",
    chairColor: raw.chairColor && HEX_RE.test(raw.chairColor) ? raw.chairColor : DEFAULT_WORLD_DESK_STYLE.chairColor,
    matColor: raw.matColor && HEX_RE.test(raw.matColor) ? raw.matColor : DEFAULT_WORLD_DESK_STYLE.matColor,
    rgbColor: raw.rgbColor && HEX_RE.test(raw.rgbColor) ? raw.rgbColor : DEFAULT_WORLD_DESK_STYLE.rgbColor,
    wallpaper: raw.wallpaper && DESK_WALLPAPER_OPTIONS.some((w) => w.id === raw.wallpaper) ? raw.wallpaper : "code",
    deskPet: raw.deskPet && DESK_PET_OPTIONS.some((p) => p.id === raw.deskPet) ? raw.deskPet : defaultPet,
    lampStyle: raw.lampStyle && DESK_LAMP_OPTIONS.some((l) => l.id === raw.lampStyle) ? raw.lampStyle : defaultLamp,
    ...(tag ? { nameplateTag: tag } : {}),
  };
}

export function darkenHexColor(hex: string, factor = 0.78): string {
  if (!HEX_RE.test(hex)) return "#334155";
  const r = Math.max(0, Math.min(255, Math.round(Number.parseInt(hex.slice(1, 3), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(Number.parseInt(hex.slice(3, 5), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(Number.parseInt(hex.slice(5, 7), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
