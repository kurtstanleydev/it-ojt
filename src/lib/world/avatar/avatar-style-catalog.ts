import type {
  SavedWorldAccessory,
  SavedWorldBodyBuild,
  SavedWorldChinStyle,
  SavedWorldEyewear,
  SavedWorldGender,
  SavedWorldHairStyle,
  SavedWorldHeight,
  SavedWorldMobility,
  SavedWorldOutfit,
  SavedWorldPosture,
} from "@/lib/preferences/constants";
import type { WorldAvatarStyle } from "@/lib/world/types";

export interface ResolvedWorldAvatarStyle {
  shirtColor: string;
  skinColor: string;
  pantsColor: string;
  hairColor: string;
  accessory: SavedWorldAccessory;
  hairStyle: SavedWorldHairStyle;
  bodyBuild: SavedWorldBodyBuild;
  heightPreset: SavedWorldHeight;
  posture: SavedWorldPosture;
  chinStyle: SavedWorldChinStyle;
  genderStyle: SavedWorldGender;
  outfitStyle: SavedWorldOutfit;
  mobility: SavedWorldMobility;
  eyewear: SavedWorldEyewear;
  hideBackpack: boolean;
}

export function resolveAvatarStyle(style: WorldAvatarStyle): ResolvedWorldAvatarStyle {
  return {
    shirtColor: style.shirtColor || "#5B8DEF",
    skinColor: style.skinColor || "#F5D0B5",
    pantsColor: style.pantsColor ?? "#334155",
    hairColor: style.hairColor ?? "#362928",
    accessory: style.accessory ?? "none",
    hairStyle: style.hairStyle ?? "classic",
    bodyBuild: style.bodyBuild ?? "regular",
    heightPreset: style.heightPreset ?? "regular",
    posture: style.posture ?? "upright",
    chinStyle: style.chinStyle ?? "normal",
    genderStyle: style.genderStyle ?? "unisex",
    outfitStyle: style.outfitStyle ?? "sweater",
    mobility: style.mobility ?? "standing",
    eyewear: style.eyewear ?? "none",
    hideBackpack: Boolean(style.hideBackpack),
  };
}

export function avatarStyleMeshKey(style: ResolvedWorldAvatarStyle): string {
  return [
    style.accessory,
    style.hairStyle,
    style.hairColor,
    style.chinStyle,
    style.chinStyle === "long" ? style.skinColor : "",
    style.genderStyle,
    style.outfitStyle,
    style.mobility,
    style.eyewear,
    style.posture,
    style.hideBackpack ? "1" : "0",
  ].join("|");
}

export const AVATAR_SKIN_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#FDE8D8", name: "Fair / Porcelain" },
  { hex: "#F5D0B5", name: "Warm Sand" },
  { hex: "#E5B58F", name: "Light Morena" },
  { hex: "#DDA982", name: "Honey Tan" },
  { hex: "#B87D52", name: "Kayumanggi" },
  { hex: "#8D5524", name: "Chestnut" },
  { hex: "#5C3824", name: "Deep Espresso" },
  { hex: "#2D1B14", name: "Dark / Ebony" },
];

export const AVATAR_HAIR_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#1F1918", name: "Jet Black" },
  { hex: "#362928", name: "Dark Brown" },
  { hex: "#7C4A2B", name: "Chestnut" },
  { hex: "#D4A359", name: "Blonde" },
  { hex: "#B91C1C", name: "Crimson" },
  { hex: "#2563EB", name: "Cobalt" },
  { hex: "#EC4899", name: "Sakura Pink" },
  { hex: "#E2E8F0", name: "Silver" },
];

export const AVATAR_SHIRT_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#5B8DEF", name: "Cobalt" },
  { hex: "#47B881", name: "Mint" },
  { hex: "#F59E56", name: "Apricot" },
  { hex: "#9F7AEA", name: "Lavender" },
  { hex: "#EC6B99", name: "Rose" },
  { hex: "#38B2AC", name: "Teal" },
  { hex: "#E96B56", name: "Coral" },
  { hex: "#F2C94C", name: "Sunflower" },
  { hex: "#1E293B", name: "Obsidian" },
  { hex: "#F8FAFC", name: "Crisp White" },
];

export const AVATAR_PANTS_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#334155", name: "Slate" },
  { hex: "#1E3A8A", name: "Indigo Denim" },
  { hex: "#111827", name: "Jet Black" },
  { hex: "#78716C", name: "Khaki" },
  { hex: "#7F1D1D", name: "Burgundy" },
  { hex: "#065F46", name: "Pine" },
  { hex: "#BE185D", name: "Berry" },
  { hex: "#CBD5E1", name: "Cream" },
];

export const BODY_BUILD_OPTIONS: ReadonlyArray<{
  id: SavedWorldBodyBuild;
  label: string;
}> = [
  { id: "slim", label: "Slim · Mapayat" },
  { id: "regular", label: "Classic" },
  { id: "athletic", label: "Athletic · Batak" },
  { id: "chubby", label: "Chubby · Mataba" },
];

export const HEIGHT_OPTIONS: ReadonlyArray<{
  id: SavedWorldHeight;
  label: string;
}> = [
  { id: "short", label: "Short · Maliit" },
  { id: "regular", label: "Average" },
  { id: "tall", label: "Tall · Matangkad" },
];

export const POSTURE_OPTIONS: ReadonlyArray<{
  id: SavedWorldPosture;
  label: string;
}> = [
  { id: "upright", label: "Upright" },
  { id: "slouch", label: "Gamer Slouch" },
  { id: "hunchback", label: "Hunch · Kuba" },
];

export const CHIN_OPTIONS: ReadonlyArray<{
  id: SavedWorldChinStyle;
  label: string;
}> = [
  { id: "normal", label: "Classic Chin" },
  { id: "long", label: "Long · Mahaba Baba" },
  { id: "crooked-left", label: "Crooked L · Tabingi" },
  { id: "crooked-right", label: "Crooked R · Tabingi" },
];

export const GENDER_OPTIONS: ReadonlyArray<{
  id: SavedWorldGender;
  label: string;
}> = [
  { id: "unisex", label: "Unisex" },
  { id: "feminine", label: "Feminine · Babae" },
  { id: "masculine", label: "Masculine · Lalaki" },
];

export const HAIR_STYLE_OPTIONS: ReadonlyArray<{
  id: SavedWorldHairStyle;
  label: string;
}> = [
  { id: "classic", label: "Classic" },
  { id: "long", label: "Long Flowing" },
  { id: "ponytail", label: "High Ponytail" },
  { id: "twin-buns", label: "Twin Buns" },
  { id: "bob", label: "Cute Bob" },
  { id: "afro", label: "Curly / Afro" },
  { id: "spiky", label: "Anime Spiky" },
  { id: "buzz", label: "Clean Buzz" },
  { id: "bald", label: "Bald · Kalbo" },
];

export const OUTFIT_OPTIONS: ReadonlyArray<{
  id: SavedWorldOutfit;
  label: string;
}> = [
  { id: "sweater", label: "Cozy Sweater" },
  { id: "hoodie", label: "Street Hoodie" },
  { id: "polo", label: "OJT Polo" },
  { id: "dress", label: "Skirt & Top" },
  { id: "jersey", label: "Hoops Jersey" },
];

export const EYEWEAR_OPTIONS: ReadonlyArray<{
  id: SavedWorldEyewear;
  label: string;
}> = [
  { id: "none", label: "No Eyewear" },
  { id: "glasses", label: "Round Glasses" },
  { id: "shades", label: "Cool Shades" },
];

export const MOBILITY_OPTIONS: ReadonlyArray<{
  id: SavedWorldMobility;
  label: string;
}> = [
  { id: "standing", label: "On Foot" },
  { id: "wheelchair", label: "Wheelchair" },
];

export const ACCESSORY_OPTIONS: ReadonlyArray<{
  id: SavedWorldAccessory;
  label: string;
}> = [
  { id: "none", label: "No Hat" },
  { id: "headphones", label: "Headphones" },
  { id: "cap", label: "Baseball Cap" },
  { id: "sunhat", label: "Sun Hat" },
  { id: "beanie", label: "Knit Beanie" },
  { id: "sprout", label: "Leaf Sprout" },
  { id: "ribbon", label: "Cute Ribbon" },
  { id: "bandana", label: "Street Bandana" },
  { id: "crown", label: "486h Crown" },
  { id: "glasses", label: "Classic Specs" },
];

/** Headgear options for the Style editor (eyewear lives cleanly in the Face tab). */
export const HAT_ACCESSORY_OPTIONS = ACCESSORY_OPTIONS.filter(
  (opt) => opt.id !== "glasses",
);

/** Returns true when a 6-digit hex color is light enough to require a dark checkmark. */
export function isLightHexColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.66;
}

/** Normalizes legacy `accessory: "glasses"` into the layered eyewear slot for editing. */
export function normalizeStyleForEditor(
  style: WorldAvatarStyle,
): ResolvedWorldAvatarStyle {
  const resolved = resolveAvatarStyle(style);
  if (resolved.accessory === "glasses") {
    return {
      ...resolved,
      accessory: "none",
      eyewear: resolved.eyewear === "none" ? "glasses" : resolved.eyewear,
    };
  }
  return resolved;
}

export const AVATAR_QUICK_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  style: Partial<WorldAvatarStyle>;
}> = [
  {
    id: "babae-chic",
    label: "Babae Chic",
    style: {
      genderStyle: "feminine",
      hairStyle: "long",
      hairColor: "#362928",
      outfitStyle: "dress",
      shirtColor: "#EC6B99",
      pantsColor: "#1E293B",
      accessory: "ribbon",
      posture: "upright",
      chinStyle: "normal",
      bodyBuild: "regular",
      heightPreset: "regular",
      mobility: "standing",
    },
  },
  {
    id: "kuba-dev",
    label: "Kuba Dev",
    style: {
      posture: "hunchback",
      bodyBuild: "slim",
      eyewear: "glasses",
      hairStyle: "spiky",
      outfitStyle: "hoodie",
      shirtColor: "#1E293B",
      accessory: "headphones",
      mobility: "standing",
    },
  },
  {
    id: "gigachad",
    label: "Mahaba Baba",
    style: {
      genderStyle: "masculine",
      chinStyle: "long",
      bodyBuild: "athletic",
      heightPreset: "tall",
      posture: "upright",
      eyewear: "shades",
      outfitStyle: "jersey",
      shirtColor: "#2563EB",
      mobility: "standing",
    },
  },
  {
    id: "smol-bean",
    label: "Maliit Cute",
    style: {
      heightPreset: "short",
      bodyBuild: "chubby",
      hairStyle: "twin-buns",
      shirtColor: "#F2C94C",
      accessory: "sprout",
      posture: "upright",
      chinStyle: "normal",
      mobility: "standing",
    },
  },
  {
    id: "wheelchair-pro",
    label: "Wheelchair Pro",
    style: {
      mobility: "wheelchair",
      outfitStyle: "polo",
      shirtColor: "#38B2AC",
      accessory: "cap",
      posture: "upright",
      chinStyle: "normal",
    },
  },
];
