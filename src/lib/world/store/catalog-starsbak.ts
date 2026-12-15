import type {
  StarsbakCupSize,
  StarsbakMerchItem,
  StarsbakMilkChoice,
  StarsbakToppingId,
  StoreCatalogItem,
} from "./store-types";

export const STARSBAK_LOGO_IMAGE = "/images/world/logos/starsbak-logo.webp";

export const STARSBAK_MERCH_ITEMS: readonly StarsbakMerchItem[] = [
  {
    id: "sb-tumbler",
    name: "Starsbak Siren Reusable Tumbler",
    image: "/images/world/products/sb-tumbler.webp",
    price: 295,
    perk: "-₱10 BYO Cup discount on every drink",
    grantsByoDiscount: true,
  },
  {
    id: "sb-beans",
    name: "Benguet Single-Origin Reserve Beans (250g)",
    image: "/images/world/products/sb-beans.webp",
    price: 220,
    perk: "Whole-bean souvenir bag for the OJT pantry",
  },
  {
    id: "sb-mug",
    name: "Forest Ceramic Reserve Mug",
    image: "/images/world/products/sb-mug.webp",
    price: 185,
    perk: "Collectible island edition desk mug",
  },
];

export const STARSBAK_TOPPINGS: ReadonlyArray<{
  id: StarsbakToppingId;
  label: string;
  delta: number;
}> = [
  { id: "whip", label: "Whipped Cream", delta: 20 },
  { id: "caramel-drizzle", label: "Caramel Drizzle", delta: 20 },
  { id: "less-sweet", label: "Less Sweet", delta: 0 },
];

export const STARSBAK_SIZE_DELTA: Record<StarsbakCupSize, number> = {
  Tall: 0,
  Grande: 20,
  Venti: 35,
};

export const STARSBAK_MILK_DELTA: Record<StarsbakMilkChoice, number> = {
  Whole: 0,
  Soy: 20,
  Oat: 30,
  Almond: 30,
};

export const STARSBAK_CONDIMENTS = [
  "Caramel Drizzle",
  "Cinnamon & Cocoa Dust",
  "Brown Sugar Pack",
  "Wooden Stirrer & Sleeve",
] as const;

export function misspellStarsbakName(firstName: string): string {
  const clean = firstName.trim() || "Intern";
  const swapped = clean
    .replace(/^K/i, "Q")
    .replace(/^C/i, "K")
    .replace(/u/i, "o")
    .replace(/i/i, "ee");
  return swapped === clean ? `${clean}h` : swapped;
}

export function computeStarsbakDrinkPrice(
  basePrice: number,
  size: StarsbakCupSize,
  milk: StarsbakMilkChoice,
  extraShot: boolean,
  hasByoTumbler: boolean,
  extraShotsCount?: number,
  toppings?: readonly StarsbakToppingId[],
): number {
  const shots =
    typeof extraShotsCount === "number"
      ? Math.max(0, extraShotsCount)
      : extraShot
        ? 1
        : 0;
  let toppingDelta = 0;
  for (const id of toppings ?? []) {
    const t = STARSBAK_TOPPINGS.find((item) => item.id === id);
    if (t) toppingDelta += t.delta;
  }
  const raw =
    basePrice +
    STARSBAK_SIZE_DELTA[size] +
    STARSBAK_MILK_DELTA[milk] +
    shots * 35 +
    toppingDelta -
    (hasByoTumbler ? 10 : 0);
  return Math.max(40, raw);
}

// =========================================================================
// STARSBAK RESERVE FLAGSHIP CAFÉ MENU
// =========================================================================
export const STARSBAK_CATALOG_ITEMS: readonly StoreCatalogItem[] = [
  {
    id: "sb-spanish-latte",
    shopId: "starsbak",
    zone: "espresso",
    name: "Iced Spanish Latte",
    shortName: "Spanish Latte",
    image: "/images/world/products/sb-spanish-latte.webp",
    badge: "Barista Pick",
    price: 175,
    prop: "iced-coffee",
    consumeKind: "sip",
    bites: 4,
    customizableDrink: true,
    biteLine: "Creamy condensed-milk espresso over ice — peak OJT coding fuel!",
    finishLine: "Finished my Iced Spanish Latte — zero bugs can stop me now!",
  },
  {
    id: "sb-caramel-macchiato",
    shopId: "starsbak",
    zone: "espresso",
    name: "Caramel Macchiato",
    shortName: "Caramel Macch.",
    image: "/images/world/products/sb-caramel-macchiato.webp",
    badge: "Signature",
    price: 190,
    prop: "iced-coffee",
    consumeKind: "sip",
    bites: 4,
    customizableDrink: true,
    biteLine: "Velvety vanilla milk topped with crosshatch caramel drizzle!",
    finishLine: "Caramel Macchiato finished to the last drop!",
  },
  {
    id: "sb-cold-brew",
    shopId: "starsbak",
    zone: "espresso",
    name: "OT Cold Brew (Slow-Steeped)",
    shortName: "OT Cold Brew",
    image: "/images/world/products/sb-cold-brew.webp",
    price: 165,
    prop: "espresso",
    consumeKind: "sip",
    bites: 3,
    customizableDrink: true,
    biteLine: "20-hour steeped bold Cold Brew — instant laser focus!",
    finishLine: "OT Cold Brew down — 486h sprint locked in!",
  },
  {
    id: "sb-matcha-frappe",
    shopId: "starsbak",
    zone: "frappe",
    name: "Matcha Cream Frappe (100% Damo)",
    shortName: "Damo Matcha",
    image: "/images/world/products/sb-matcha-frappe.webp",
    badge: "Bagong Tabas",
    price: 185,
    prop: "matcha-frappe",
    consumeKind: "sip",
    bites: 4,
    customizableDrink: true,
    biteLine: "Lasang bagong tabas na damo pero ₱185 — ceremonial lawn!",
    finishLine: "Naubos ko yung isang basong damo — healthy living daw!",
  },
  {
    id: "sb-white-mocha",
    shopId: "starsbak",
    zone: "frappe",
    name: "Iced White Chocolate Mocha",
    shortName: "White Mocha",
    image: "/images/world/products/sb-white-mocha.webp",
    price: 190,
    prop: "iced-coffee",
    consumeKind: "sip",
    bites: 4,
    customizableDrink: true,
    biteLine: "Rich white-chocolate espresso swirl — sweet café treat!",
    finishLine: "White Mocha cup empty!",
  },
  {
    id: "sb-croissant",
    shopId: "starsbak",
    zone: "bakery",
    name: "French Butter Croissant (Warmed)",
    shortName: "Croissant",
    image: "/images/world/products/sb-croissant.webp",
    badge: "Warmed",
    price: 125,
    prop: "pie",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Flaky oven-warmed butter croissant layers!",
    finishLine: "Butter Croissant finished — zero crumbs!",
  },
  {
    id: "sb-cinnamon-roll",
    shopId: "starsbak",
    zone: "bakery",
    name: "Cinnamon Swirl Roll",
    shortName: "Cinnamon Roll",
    image: "/images/world/products/sb-cinnamon-roll.webp",
    price: 135,
    prop: "pie",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Warm spiced cinnamon glaze pairing with coffee!",
    finishLine: "Cinnamon Swirl Roll demolished!",
  },
  {
    id: "sb-matcha-cake",
    shopId: "starsbak",
    zone: "bakery",
    name: "Matcha Cheesecake Slice",
    shortName: "Matcha Cake",
    image: "/images/world/products/sb-matcha-cake.webp",
    price: 165,
    prop: "spaghetti",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Creamy Japanese matcha cheesecake forkful!",
    finishLine: "Matcha Cheesecake plate clean!",
  },
  {
    id: "sb-flatbread",
    shopId: "starsbak",
    zone: "bakery",
    name: "Four-Cheese Roasted Flatbread",
    shortName: "Cheese Flatbread",
    image: "/images/world/products/sb-flatbread.webp",
    badge: "Oven Toasted",
    price: 155,
    prop: "burger",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Toasted four-cheese flatbread straight from the oven!",
    finishLine: "Flatbread finished — CLAYGO ready!",
  },
];
