export type WorldShopCategory = "buff" | "exhaust" | "underglow" | "title" | "desk";
export type MotoExhaustUpgradeId = "stock" | "daeng" | "akra";
export type MotoUnderglowId = "none" | "cyan" | "gold" | "rose";
export type DeskUpgradeId = "ultrawide" | "rgb-mech" | "iced-coffee" | "trophy-shelf";
export type WorldCrateRarity = "common" | "rare" | "epic" | "mythic";

export interface WorldShopItem {
  readonly id: string;
  readonly category: WorldShopCategory;
  readonly name: string;
  readonly summary: string;
  readonly pricePesos: number;
  readonly exhaustId?: MotoExhaustUpgradeId;
  readonly underglowId?: MotoUnderglowId;
  readonly deskUpgradeId?: DeskUpgradeId;
  readonly titleText?: string;
  readonly buffEffect?: "pesos_30" | "xp_25" | "streak_shield";
  readonly buffUses?: number;
  readonly crateOnly?: boolean;
  readonly rarity?: WorldCrateRarity;
}

export interface WorldActiveBuff {
  readonly itemId: string;
  readonly effect: "pesos_30" | "xp_25" | "streak_shield";
  readonly label: string;
  readonly remainingUses: number;
}

export interface WorldCrateLootOutcome {
  readonly rarity: WorldCrateRarity;
  readonly label: string;
  readonly detail: string;
  readonly itemId?: string;
  readonly bonusPesos: number;
  readonly bonusXp: number;
  readonly isDuplicateRefund: boolean;
}

export const SUPPLY_CRATE_PRICE_PESOS = 250;
export const SUPPLY_CRATE_DUPLICATE_REFUND = 125;

export const WORLD_SHOP_ITEMS: readonly WorldShopItem[] = [
  // 1. Consumable Shop Food Buffs
  {
    id: "buff-starsbak-brew",
    category: "buff",
    name: "Starsbak Cold Brew",
    summary: "+25% Street Rep XP on your next 3 matches or deliveries",
    pricePesos: 120,
    buffEffect: "xp_25",
    buffUses: 3,
  },
  {
    id: "buff-jabili-bucket",
    category: "buff",
    name: "Jabili Chickenjoy Bucket",
    summary: "+30% Bonus ₱ Pesos on your next 3 matches or deliveries",
    pricePesos: 160,
    buffEffect: "pesos_30",
    buffUses: 3,
  },
  {
    id: "buff-seven-shield",
    category: "buff",
    name: "7-Evelyn Big Bite + Slurpee",
    summary: "Streak Shield — protects your Win Streak on your next loss",
    pricePesos: 200,
    buffEffect: "streak_shield",
    buffUses: 1,
  },

  // 2. Live Motorcycle Exhaust Upgrades (audibly changes live bike & Bomba synth!)
  {
    id: "exhaust-daeng",
    category: "exhaust",
    name: "Daeng Sai Open Pipe",
    summary: "Deeper, louder open-pipe bark & punchier Bomba rev-bombs",
    pricePesos: 450,
    exhaustId: "daeng",
  },
  {
    id: "exhaust-akra",
    category: "exhaust",
    name: "Akrapovic Titanium System",
    summary: "Full MotoGP high-RPM scream & razor-sharp Bomba crackle",
    pricePesos: 950,
    exhaustId: "akra",
  },

  // 3. Bike Underglow Flex Badges
  {
    id: "glow-cyan",
    category: "underglow",
    name: "Cyber Cyan Underglow",
    summary: "Neon cyan rider flex accent on your motorcycle HUD",
    pricePesos: 600,
    underglowId: "cyan",
  },
  {
    id: "glow-gold",
    category: "underglow",
    name: "Fiesta Gold Underglow",
    summary: "Championship gold rider flex accent on your motorcycle HUD",
    pricePesos: 800,
    underglowId: "gold",
  },

  // 4. Prestige Island Titles (displayed on Leaderboard & Grind profile!)
  {
    id: "title-kamote-king",
    category: "title",
    name: "Kamote King",
    summary: "Equippable street title shown on the Island Leaderboard",
    pricePesos: 350,
    titleText: "Kamote King",
  },
  {
    id: "title-bomba-boss",
    category: "title",
    name: "Bomba Boss",
    summary: "Equippable street title for rev-bombing legends",
    pricePesos: 500,
    titleText: "Bomba Boss",
  },
  {
    id: "title-night-rider",
    category: "title",
    name: "Night Rider",
    summary: "Equippable title for late-night Expressway grinders",
    pricePesos: 750,
    titleText: "Night Rider",
  },
  {
    id: "title-bossing-bayan",
    category: "title",
    name: "Bossing ng Bayan",
    summary: "Prestigious Filipino street boss title on the Leaderboard",
    pricePesos: 1200,
    titleText: "Bossing ng Bayan",
  },
  {
    id: "title-grandmaster",
    category: "title",
    name: "486h Grandmaster",
    summary: "Ultimate OJT flex title for dedicated island legends",
    pricePesos: 2000,
    titleText: "486h Grandmaster",
  },

  // 4b. Permanent OJT Studio 3D Desk Upgrades (visible in-world on your Studio workstation!)
  {
    id: "desk-iced-coffee",
    category: "desk",
    name: "Iced Coffee & Mini Bonsai",
    summary: "Permanent Starsbak tumbler & potted bonsai on your 3D OJT Studio desk",
    pricePesos: 250,
    deskUpgradeId: "iced-coffee",
  },
  {
    id: "desk-rgb-mech",
    category: "desk",
    name: "RGB Mechanical Keyboard",
    summary: "Custom tactile mechanical keyboard & glowing RGB strip on your 3D desk",
    pricePesos: 350,
    deskUpgradeId: "rgb-mech",
  },
  {
    id: "desk-ultrawide",
    category: "desk",
    name: "Curved Ultrawide Display",
    summary: "Sleek panoramic ultrawide monitor upgrade for your 3D Studio workstation",
    pricePesos: 550,
    deskUpgradeId: "ultrawide",
  },
  {
    id: "desk-trophy-shelf",
    category: "desk",
    name: "Island Crown Trophy Pedestal",
    summary: "Golden floating trophy display on your 3D desk that gleams with Island Crowns",
    pricePesos: 900,
    deskUpgradeId: "trophy-shelf",
  },

  // 5. Exclusive Barangay Supply Crate Drops (not directly purchasable!)
  {
    id: "title-crate-toda",
    category: "title",
    name: "TODA Drift God",
    summary: "Crate-exclusive rare street title",
    pricePesos: 0,
    titleText: "TODA Drift God",
    crateOnly: true,
    rarity: "rare",
  },
  {
    id: "title-crate-pisonet",
    category: "title",
    name: "Piso-Net Pro",
    summary: "Crate-exclusive rare street title",
    pricePesos: 0,
    titleText: "Piso-Net Pro",
    crateOnly: true,
    rarity: "rare",
  },
  {
    id: "glow-crate-rose",
    category: "underglow",
    name: "Patok Neon Rose Underglow",
    summary: "Crate-exclusive epic neon rose rider flex",
    pricePesos: 0,
    underglowId: "rose",
    crateOnly: true,
    rarity: "epic",
  },
  {
    id: "title-crate-jeepney",
    category: "title",
    name: "Golden Jeepney Patron",
    summary: "Crate-exclusive epic Filipino street title",
    pricePesos: 0,
    titleText: "Golden Jeepney Patron",
    crateOnly: true,
    rarity: "epic",
  },
  {
    id: "title-crate-mythic",
    category: "title",
    name: "Barangay Mythic",
    summary: "Ultra-rare Mythic crate title — supreme island flex",
    pricePesos: 0,
    titleText: "Barangay Mythic",
    crateOnly: true,
    rarity: "mythic",
  },
];

export const WORLD_SHOP_ITEM_BY_ID = new Map<string, WorldShopItem>(
  WORLD_SHOP_ITEMS.map((item) => [item.id, item]),
);

export const BUYABLE_SHOP_ITEMS: readonly WorldShopItem[] = WORLD_SHOP_ITEMS.filter(
  (i) => !i.crateOnly,
);

export interface SupplyCrateDropDef {
  readonly weight: number;
  readonly rarity: WorldCrateRarity;
  readonly kind: "item" | "pesos_xp";
  readonly itemId?: string;
  readonly label: string;
  readonly detail: string;
  readonly pesos?: number;
  readonly xp?: number;
}

export const BARANGAY_CRATE_TABLE: readonly SupplyCrateDropDef[] = [
  { weight: 28, rarity: "common", kind: "pesos_xp", label: "Merienda Stash", detail: "+₱175 & +100 Street Rep XP", pesos: 175, xp: 100 },
  { weight: 22, rarity: "common", kind: "item", itemId: "buff-starsbak-brew", label: "Starsbak Cold Brew Buff", detail: "+25% XP for 3 matches" },
  { weight: 16, rarity: "rare", kind: "item", itemId: "title-crate-toda", label: 'Title: "TODA Drift God"', detail: "Crate-exclusive Rare street title" },
  { weight: 14, rarity: "rare", kind: "item", itemId: "title-crate-pisonet", label: 'Title: "Piso-Net Pro"', detail: "Crate-exclusive Rare street title" },
  { weight: 8, rarity: "epic", kind: "item", itemId: "glow-crate-rose", label: "Patok Neon Rose Underglow", detail: "Crate-exclusive Epic bike underglow" },
  { weight: 6, rarity: "epic", kind: "item", itemId: "title-crate-jeepney", label: 'Title: "Golden Jeepney Patron"', detail: "Crate-exclusive Epic street title" },
  { weight: 4, rarity: "mythic", kind: "pesos_xp", label: "Fiesta Jackpot!", detail: "+₱750 & +250 Street Rep XP", pesos: 750, xp: 250 },
  { weight: 2, rarity: "mythic", kind: "item", itemId: "title-crate-mythic", label: 'Mythic Title: "Barangay Mythic"', detail: "Ultra-rare Mythic crate title" },
];

export function rollBarangaySupplyCrate(rng: () => number = Math.random): SupplyCrateDropDef {
  const totalWeight = BARANGAY_CRATE_TABLE.reduce((sum, d) => sum + d.weight, 0);
  let pick = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  for (const drop of BARANGAY_CRATE_TABLE) {
    pick -= drop.weight;
    if (pick <= 0) return drop;
  }
  return BARANGAY_CRATE_TABLE[0]!;
}
