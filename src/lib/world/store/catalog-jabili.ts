import type {
  JabiliAddonId,
  JabiliCustomization,
  JabiliDrinkUpgrade,
  StoreCatalogItem,
} from "./store-types";

export const JABILI_HERO_IMAGE = "/images/world/products/jab-hero.webp";
export const JABILI_LOGO_IMAGE = "/images/world/logos/jabili-logo.webp";

export const JABILI_DRINK_UPGRADES: ReadonlyArray<{
  id: JabiliDrinkUpgrade;
  delta: number;
  image: string;
}> = [
  { id: "Coke Regular", delta: 0, image: "/images/world/products/jab-coke-float.webp" },
  { id: "Pineapple Juice", delta: 15, image: "/images/world/products/jab-pineapple.webp" },
  { id: "Coke Float", delta: 25, image: "/images/world/products/jab-coke-float.webp" },
];

export const JABILI_ADDONS: ReadonlyArray<{
  id: JabiliAddonId;
  label: string;
  delta: number;
}> = [
  { id: "extra-gravy", label: "Extra Gravy", delta: 15 },
  { id: "extra-rice", label: "Extra Steamed Rice", delta: 32 },
  { id: "extra-cheese", label: "Extra Cheese / Dressing", delta: 12 },
];

export function computeJabiliItemPrice(
  basePrice: number,
  opts: JabiliCustomization,
): number {
  let total = basePrice;
  if (opts.spice === "Spicy") total += 5;
  if (opts.mealType === "Value Meal") {
    total += 30;
    const drink = JABILI_DRINK_UPGRADES.find((d) => d.id === opts.drinkUpgrade);
    if (drink) total += drink.delta;
  }
  if (opts.sizeUpgrade) total += 18;
  for (const id of opts.addons ?? []) {
    const addon = JABILI_ADDONS.find((a) => a.id === id);
    if (addon) total += addon.delta;
  }
  return total;
}

export function formatJabiliItemNote(opts: JabiliCustomization): string {
  const parts: string[] = [];
  if (opts.spice) parts.push(opts.spice);
  if (opts.mealType === "Value Meal") {
    parts.push(`Value Meal (${opts.drinkUpgrade ?? "Coke Regular"})`);
  } else if (opts.mealType === "Solo") {
    parts.push("Solo");
  }
  if (opts.sizeUpgrade) parts.push("Large");
  for (const id of opts.addons ?? []) {
    const addon = JABILI_ADDONS.find((a) => a.id === id);
    if (addon) parts.push(`+${addon.label}`);
  }
  return parts.join(" · ");
}

// =========================================================================
// JABILI AUTHENTIC PHILIPPINE MENU
// =========================================================================
export const JABILI_CATALOG_ITEMS: readonly StoreCatalogItem[] = [
  {
    id: "jab-1pc",
    shopId: "jabili",
    zone: "chicken",
    name: "1pc Chickenjoy w/ Rice & Gravy",
    shortName: "1pc Chickenjoy",
    image: "/images/world/products/jab-1pc.webp",
    badge: "Best Seller",
    price: 92,
    prop: "chicken-bucket",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Crispylicious, juicylicious Chickenjoy!",
    finishLine: "Finished my Chickenjoy down to the bone!",
  },
  {
    id: "jab-2pc",
    shopId: "jabili",
    zone: "chicken",
    name: "2pc Chickenjoy Solo w/ Rice",
    shortName: "2pc Chickenjoy",
    image: "/images/world/products/jab-2pc.webp",
    badge: "Best Seller",
    price: 165,
    prop: "chicken-bucket",
    consumeKind: "eat",
    bites: 4,
    biteLine: "2pc Chickenjoy + unli gravy hits different!",
    finishLine: "2pc Chickenjoy demolished — busog na!",
  },
  {
    id: "jab-bucket6",
    shopId: "jabili",
    zone: "chicken",
    name: "6pc Chickenjoy Bucket (Squad)",
    shortName: "6pc Bucket",
    image: "/images/world/products/jab-bucket6.webp",
    badge: "Squad Pack",
    price: 449,
    prop: "chicken-bucket",
    consumeKind: "eat",
    bites: 5,
    biteLine: "Sharing hot crispy Chickenjoy from the bucket!",
    finishLine: "Bucket conquered — Bida ang OJT!",
  },
  {
    id: "jab-spag",
    shopId: "jabili",
    zone: "mains",
    name: "Jolly Spaghetti Solo",
    shortName: "Jolly Spag",
    image: "/images/world/products/jab-spag.webp",
    badge: "Best Seller",
    price: 62,
    prop: "spaghetti",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Sweet-style sauce with chunky hotdog slices!",
    finishLine: "Jolly Spaghetti plate wiped clean!",
  },
  {
    id: "jab-yum",
    shopId: "jabili",
    zone: "mains",
    name: "Yumburger Classic (Office Aroma)",
    shortName: "Yumburger",
    image: "/images/world/products/jab-yum.webp",
    price: 42,
    prop: "burger",
    consumeKind: "eat",
    bites: 3,
    biteLine: "That unmistakable Yumburger dressing aroma!",
    finishLine: "Yumburger finished — zero crumbs left!",
  },
  {
    id: "jab-pie",
    shopId: "jabili",
    zone: "sides",
    name: "Peach Mango Pie (Lava Hot)",
    shortName: "Peach Mango Pie",
    image: "/images/world/products/jab-pie.webp",
    badge: "Hot Favorite",
    price: 48,
    prop: "pie",
    consumeKind: "eat",
    bites: 2,
    biteLine: "Careful — molten golden Peach Mango Pie!",
    finishLine: "Best flaky Peach Mango Pie ever!",
  },
  {
    id: "jab-coke-float",
    shopId: "jabili",
    zone: "drinks",
    name: "Coke Float w/ Vanilla Swirl",
    shortName: "Coke Float",
    image: "/images/world/products/jab-coke-float.webp",
    price: 59,
    prop: "coke-float",
    consumeKind: "sip",
    bites: 3,
    biteLine: "Ice-cold fizzy Coke + creamy soft serve!",
    finishLine: "Refreshed from that Coke Float!",
  },
  {
    id: "jab-pineapple",
    shopId: "jabili",
    zone: "drinks",
    name: "Pineapple Juice Regular",
    shortName: "Pineapple Juice",
    image: "/images/world/products/jab-pineapple.webp",
    price: 65,
    prop: "big-gulp",
    consumeKind: "sip",
    bites: 3,
    biteLine: "Sweet chilled Pineapple Juice pairing!",
    finishLine: "Pineapple Juice finished!",
  },
];
