import type {
  SavedWorldAccessory,
  SavedWorldBackItem,
  SavedWorldBodyBuild,
  SavedWorldChinStyle,
  SavedWorldEyeStyle,
  SavedWorldEyewear,
  SavedWorldFaceExtra,
  SavedWorldFacialHair,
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
  shoeColor: string;
  wheelchairColor: string;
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
  eyeStyle: SavedWorldEyeStyle;
  facialHair: SavedWorldFacialHair;
  faceExtra: SavedWorldFaceExtra;
  backItem: SavedWorldBackItem;
  hideBackpack: boolean;
}

export function resolveAvatarStyle(style: WorldAvatarStyle): ResolvedWorldAvatarStyle {
  const backItem: SavedWorldBackItem =
    style.backItem ?? (style.hideBackpack ? "none" : "backpack");
  return {
    shirtColor: style.shirtColor || "#5B8DEF",
    skinColor: style.skinColor || "#F5D0B5",
    pantsColor: style.pantsColor ?? "#334155",
    hairColor: style.hairColor ?? "#362928",
    shoeColor: style.shoeColor ?? "#334362",
    wheelchairColor: style.wheelchairColor ?? "#2563EB",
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
    eyeStyle: style.eyeStyle ?? "classic",
    facialHair: style.facialHair ?? "none",
    faceExtra: style.faceExtra ?? "none",
    backItem,
    hideBackpack: backItem === "none",
  };
}

export function avatarStyleMeshKey(style: ResolvedWorldAvatarStyle): string {
  return [
    style.accessory,
    style.hairStyle,
    style.hairColor,
    style.chinStyle,
    style.chinStyle === "long" || style.chinStyle === "square" ? style.skinColor : "",
    style.genderStyle,
    style.outfitStyle,
    style.mobility,
    style.mobility === "wheelchair" ? style.wheelchairColor : "",
    style.eyewear,
    style.eyeStyle,
    style.facialHair,
    style.faceExtra,
    style.posture,
    style.backItem,
  ].join("|");
}

export const AVATAR_SKIN_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#FDE8D8", name: "Maputi" },
  { hex: "#F5D0B5", name: "Tisoy / Tisay" },
  { hex: "#E5B58F", name: "Mestisahin" },
  { hex: "#DDA982", name: "Light Moreno" },
  { hex: "#B87D52", name: "Kayumanggi" },
  { hex: "#8D5524", name: "Moreno" },
  { hex: "#5C3824", name: "Maitim" },
  { hex: "#2D1B14", name: "Pinakamaitim" },
];

export const AVATAR_HAIR_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#1F1918", name: "Itim" },
  { hex: "#362928", name: "Dark Brown" },
  { hex: "#7C4A2B", name: "Chestnut" },
  { hex: "#A16207", name: "Golden Brown" },
  { hex: "#D4A359", name: "Blonde" },
  { hex: "#B91C1C", name: "Pula" },
  { hex: "#2563EB", name: "Asul" },
  { hex: "#EC4899", name: "Pink" },
  { hex: "#7C3AED", name: "Violet" },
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
  { hex: "#F2C94C", name: "Dilaw" },
  { hex: "#1E293B", name: "Itim" },
  { hex: "#F8FAFC", name: "Puti" },
];

export const AVATAR_PANTS_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#334155", name: "Slate" },
  { hex: "#1E3A8A", name: "Maong" },
  { hex: "#111827", name: "Itim" },
  { hex: "#78716C", name: "Khaki" },
  { hex: "#7F1D1D", name: "Maroon" },
  { hex: "#065F46", name: "Berde" },
  { hex: "#BE185D", name: "Berry" },
  { hex: "#CBD5E1", name: "Cream" },
];

export const AVATAR_SHOE_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#334362", name: "Navy" },
  { hex: "#F8FAFC", name: "Puti" },
  { hex: "#18181B", name: "Itim" },
  { hex: "#DC2626", name: "Pula" },
  { hex: "#2563EB", name: "Asul" },
  { hex: "#10B981", name: "Mint" },
  { hex: "#D97706", name: "Gum Tan" },
  { hex: "#EC4899", name: "Pink" },
];

export const AVATAR_WHEELCHAIR_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#2563EB", name: "Cobalt" },
  { hex: "#DC2626", name: "Pula" },
  { hex: "#10B981", name: "Emerald" },
  { hex: "#F59E0B", name: "Ginto" },
  { hex: "#EC4899", name: "Pink" },
  { hex: "#94A3B8", name: "Chrome" },
];

export const BODY_BUILD_OPTIONS: ReadonlyArray<{
  id: SavedWorldBodyBuild;
  label: string;
}> = [
  { id: "slim", label: "Mapayat" },
  { id: "regular", label: "Sakto Lang" },
  { id: "athletic", label: "Batak" },
  { id: "buff", label: "Macho" },
  { id: "chubby", label: "Mataba" },
];

export const HEIGHT_OPTIONS: ReadonlyArray<{
  id: SavedWorldHeight;
  label: string;
}> = [
  { id: "short", label: "Maliit" },
  { id: "regular", label: "Katamtaman" },
  { id: "tall", label: "Matangkad" },
];

export const POSTURE_OPTIONS: ReadonlyArray<{
  id: SavedWorldPosture;
  label: string;
}> = [
  { id: "upright", label: "Tuwid" },
  { id: "slouch", label: "Yuko" },
  { id: "hunchback", label: "Kuba" },
];

export const CHIN_OPTIONS: ReadonlyArray<{
  id: SavedWorldChinStyle;
  label: string;
}> = [
  { id: "normal", label: "Normal" },
  { id: "long", label: "Mahaba Baba" },
  { id: "crooked-left", label: "Tabingi (Kaliwa)" },
  { id: "crooked-right", label: "Tabingi (Kanan)" },
  { id: "square", label: "Panga" },
];

export const GENDER_OPTIONS: ReadonlyArray<{
  id: SavedWorldGender;
  label: string;
}> = [
  { id: "unisex", label: "Neutral" },
  { id: "feminine", label: "Babae" },
  { id: "masculine", label: "Lalaki" },
];

export const EYE_STYLE_OPTIONS: ReadonlyArray<{
  id: SavedWorldEyeStyle;
  label: string;
}> = [
  { id: "classic", label: "Normal" },
  { id: "sleepy", label: "Antok / Puyat" },
  { id: "sparkle", label: "Malaki / Cute" },
  { id: "sharp", label: "Seryoso" },
];

export const FACIAL_HAIR_OPTIONS: ReadonlyArray<{
  id: SavedWorldFacialHair;
  label: string;
}> = [
  { id: "none", label: "Wala" },
  { id: "stubble", label: "Konting Balbas" },
  { id: "mustache", label: "Bigote" },
  { id: "goatee", label: "Goatee" },
  { id: "full-beard", label: "Makapal" },
];

export const FACE_EXTRA_OPTIONS: ReadonlyArray<{
  id: SavedWorldFaceExtra;
  label: string;
}> = [
  { id: "none", label: "Wala" },
  { id: "mask", label: "Face Mask" },
  { id: "bandaid", label: "Band-Aid" },
  { id: "blush-heavy", label: "Rosy Cheeks" },
];

export const HAIR_STYLE_OPTIONS: ReadonlyArray<{
  id: SavedWorldHairStyle;
  label: string;
}> = [
  { id: "classic", label: "Classic" },
  { id: "curtains", label: "Hati sa Gitna" },
  { id: "long", label: "Mahaba" },
  { id: "ponytail", label: "Nakapusod" },
  { id: "twin-buns", label: "Dalawang Pusod" },
  { id: "braids", label: "Tirintas" },
  { id: "bob", label: "Maikling Bob" },
  { id: "mullet", label: "Mullet" },
  { id: "afro", label: "Kulot / Afro" },
  { id: "spiky", label: "Tutusok" },
  { id: "buzz", label: "Semi-Kalbo" },
  { id: "bald", label: "Kalbo" },
];

export const OUTFIT_OPTIONS: ReadonlyArray<{
  id: SavedWorldOutfit;
  label: string;
}> = [
  { id: "sweater", label: "Sweater" },
  { id: "hoodie", label: "Hoodie" },
  { id: "polo", label: "OJT Polo" },
  { id: "barong", label: "Barong" },
  { id: "jacket", label: "Varsity Jacket" },
  { id: "dress", label: "Palda / Dress" },
  { id: "jersey", label: "Jersey" },
  { id: "sando", label: "Sando" },
];

export const EYEWEAR_OPTIONS: ReadonlyArray<{
  id: SavedWorldEyewear;
  label: string;
}> = [
  { id: "none", label: "Wala" },
  { id: "glasses", label: "Bilog" },
  { id: "square", label: "Kwadrado" },
  { id: "shades", label: "Shades" },
  { id: "visor", label: "Cyber Visor" },
];

export const MOBILITY_OPTIONS: ReadonlyArray<{
  id: SavedWorldMobility;
  label: string;
}> = [
  { id: "standing", label: "Naglalakad" },
  { id: "wheelchair", label: "Naka-Wheelchair" },
];

export const BACK_ITEM_OPTIONS: ReadonlyArray<{
  id: SavedWorldBackItem;
  label: string;
}> = [
  { id: "backpack", label: "OJT Backpack" },
  { id: "sling", label: "Sling Bag" },
  { id: "wings", label: "Dev Wings" },
  { id: "none", label: "Wala" },
];

export const ACCESSORY_OPTIONS: ReadonlyArray<{
  id: SavedWorldAccessory;
  label: string;
}> = [
  { id: "none", label: "Wala" },
  { id: "headphones", label: "Headphones" },
  { id: "cap", label: "Cap" },
  { id: "bucket-hat", label: "Bucket Hat" },
  { id: "sunhat", label: "Sun Hat" },
  { id: "beanie", label: "Beanie" },
  { id: "sprout", label: "Dahon" },
  { id: "ribbon", label: "Ribbon" },
  { id: "bandana", label: "Bandana" },
  { id: "cat-ears", label: "Cat Ears" },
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
  caption: string;
  style: Partial<WorldAvatarStyle>;
}> = [
  {
    id: "kuba-dev",
    label: "Kuba Dev",
    caption: "Puyat · Hoodie · Kuba",
    style: {
      posture: "hunchback",
      bodyBuild: "slim",
      eyeStyle: "sleepy",
      eyewear: "square",
      hairStyle: "curtains",
      outfitStyle: "hoodie",
      shirtColor: "#1E293B",
      accessory: "headphones",
      backItem: "backpack",
      faceExtra: "none",
      mobility: "standing",
    },
  },
  {
    id: "babae-chic",
    label: "Babae Chic",
    caption: "Mahaba · Palda · Ribbon",
    style: {
      genderStyle: "feminine",
      hairStyle: "long",
      hairColor: "#362928",
      eyeStyle: "sparkle",
      outfitStyle: "dress",
      shirtColor: "#EC6B99",
      pantsColor: "#1E293B",
      shoeColor: "#F8FAFC",
      accessory: "ribbon",
      posture: "upright",
      chinStyle: "normal",
      bodyBuild: "regular",
      heightPreset: "regular",
      facialHair: "none",
      faceExtra: "blush-heavy",
      mobility: "standing",
    },
  },
  {
    id: "gigachad",
    label: "Mahaba Baba",
    caption: "Macho · Matangkad · Shades",
    style: {
      genderStyle: "masculine",
      chinStyle: "long",
      bodyBuild: "buff",
      heightPreset: "tall",
      posture: "upright",
      eyeStyle: "sharp",
      eyewear: "shades",
      facialHair: "goatee",
      outfitStyle: "jersey",
      shirtColor: "#2563EB",
      shoeColor: "#DC2626",
      mobility: "standing",
    },
  },
  {
    id: "smol-bean",
    label: "Maliit Cute",
    caption: "Maliit · Mataba · Dahon",
    style: {
      heightPreset: "short",
      bodyBuild: "chubby",
      hairStyle: "twin-buns",
      eyeStyle: "sparkle",
      shirtColor: "#F2C94C",
      accessory: "sprout",
      faceExtra: "blush-heavy",
      posture: "upright",
      chinStyle: "normal",
      mobility: "standing",
    },
  },
  {
    id: "commuter-ojt",
    label: "Commuter OJT",
    caption: "Barong / Polo · Face Mask",
    style: {
      outfitStyle: "polo",
      shirtColor: "#F8FAFC",
      pantsColor: "#1E3A8A",
      hairStyle: "mullet",
      faceExtra: "mask",
      eyewear: "glasses",
      backItem: "sling",
      accessory: "bucket-hat",
      posture: "upright",
      mobility: "standing",
    },
  },
  {
    id: "wheelchair-pro",
    label: "Naka-Wheelchair",
    caption: "Wheelchair · Varsity · Cap",
    style: {
      mobility: "wheelchair",
      wheelchairColor: "#2563EB",
      outfitStyle: "jacket",
      shirtColor: "#38B2AC",
      accessory: "cap",
      posture: "upright",
      chinStyle: "normal",
    },
  },
];
