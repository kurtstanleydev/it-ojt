import type {
  StoreCarryKind,
  WorldShowcasePropId,
} from "@/lib/world/types";

export type RoleplayShopId = "jabili" | "seven-evelyn";
export type StoreDiningMode = "dine-in" | "take-out";

export type JabiliCategory = "chicken" | "mains" | "sides" | "drinks";
export type SevenShelfZone =
  | "aisle"
  | "fresh"
  | "chiller"
  | "siopao"
  | "slurpee"
  | "citycafe";

export interface StoreCatalogItem {
  readonly id: string;
  readonly shopId: RoleplayShopId;
  readonly zone: JabiliCategory | SevenShelfZone;
  readonly name: string;
  readonly shortName: string;
  readonly price: number;
  readonly prop: WorldShowcasePropId;
  readonly consumeKind: "eat" | "sip";
  readonly bites: number;
  readonly needsMicrowave?: boolean;
  readonly biteLine: string;
  readonly hotBiteLine?: string;
  readonly finishLine: string;
}

export interface StoreCartEntry {
  readonly itemId: string;
  readonly qty: number;
  readonly note?: string;
  readonly flavorHex?: string;
}

export interface StoreHeldItem {
  readonly uid: string;
  readonly itemId: string;
  readonly name: string;
  readonly shortName: string;
  readonly prop: WorldShowcasePropId;
  readonly consumeKind: "eat" | "sip";
  readonly remainingBites: number;
  readonly maxBites: number;
  readonly needsMicrowave: boolean;
  readonly isHeated: boolean;
  readonly hasExtraGravy: boolean;
  readonly note?: string;
  readonly flavorHex?: string;
}

export interface StoreCliqqSlip {
  readonly refCode: string;
  readonly service: "E-Load" | "GCash Cash-In" | "Bills Payment";
  readonly detail: string;
  readonly amount: number;
}

export interface JabiliPendingOrder {
  readonly orderNumber: number;
  readonly diningMode: StoreDiningMode;
  readonly readyAtMs: number;
  readonly items: readonly StoreHeldItem[];
  readonly totalPaid: number;
}

export interface SevenMicrowaveJob {
  readonly uid: string;
  readonly itemName: string;
  readonly finishAtMs: number;
}

export interface StoreSessionState {
  readonly shopId: RoleplayShopId;
  readonly walletBalance: number;
  readonly nextOrderNumber: number;
  readonly nextUid: number;
  readonly diningMode: StoreDiningMode;
  /** Unpaid items picked from Seven Evelyn shelves/fountains before checkout. */
  readonly basket: readonly StoreCartEntry[];
  readonly cliqqSlips: readonly StoreCliqqSlip[];
  /** Active Jabili order currently being prepared or waiting at Claim Counter. */
  readonly pendingOrder: JabiliPendingOrder | null;
  /** Paid food & drink items currently carried in tray/bag (or basket before checkout). */
  readonly carriedItems: readonly StoreHeldItem[];
  /** Food & drink items currently placed on the dining table while seated. */
  readonly tableItems: readonly StoreHeldItem[];
  /** True once a meal has been eaten and empty wrappers/tray are ready for CLAYGO. */
  readonly hasEmptyTray: boolean;
  /** Jabili unlimited gravy saucers pumped at the Condiment Island. */
  readonly gravySaucers: number;
  readonly hasKetchup: boolean;
  readonly hasUtensils: boolean;
  readonly microwaveJob: SevenMicrowaveJob | null;
}

export const SLURPEE_FLAVORS = [
  { id: "blue-razz", label: "Blue Raspberry", hex: "#38BDF8" },
  { id: "cherry", label: "Cherry Blast", hex: "#EF4444" },
  { id: "green-apple", label: "Green Apple", hex: "#22C55E" },
  { id: "mix-swirl", label: "Triple Swirl", hex: "#A855F7" },
] as const;

export const STORE_CATALOG: readonly StoreCatalogItem[] = [
  // =========================================================================
  // JABILI AUTHENTIC PHILIPPINE MENU
  // =========================================================================
  {
    id: "jab-1pc",
    shopId: "jabili",
    zone: "chicken",
    name: "1pc Chickenjoy w/ Rice & Gravy",
    shortName: "1pc Chickenjoy",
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
    price: 65,
    prop: "big-gulp",
    consumeKind: "sip",
    bites: 3,
    biteLine: "Sweet chilled Pineapple Juice pairing!",
    finishLine: "Pineapple Juice finished!",
  },
  // =========================================================================
  // SEVEN EVELYN AUTHENTIC 24/7 STORE CATALOG
  // =========================================================================
  {
    id: "sev-sisig",
    shopId: "seven-evelyn",
    zone: "fresh",
    name: "Sisig Busog Meal",
    shortName: "Sisig Busog",
    price: 55,
    prop: "busog-meal",
    consumeKind: "eat",
    bites: 3,
    needsMicrowave: true,
    biteLine: "Chilled straight from the rack — still bussin' tho!",
    hotBiteLine: "Piping-hot microwaved Sisig Busog Meal — 10/10 OJT fuel!",
    finishLine: "Busog Meal finished — ready for CLAYGO!",
  },
  {
    id: "sev-giniling",
    shopId: "seven-evelyn",
    zone: "fresh",
    name: "Giniling Busog Meal",
    shortName: "Giniling Busog",
    price: 55,
    prop: "busog-meal",
    consumeKind: "eat",
    bites: 3,
    needsMicrowave: true,
    biteLine: "Forgot to microwave my Giniling, still good!",
    hotBiteLine: "Steaming hot Giniling Busog Meal — peak budget lunch!",
    finishLine: "Giniling tray cleared!",
  },
  {
    id: "sev-onigiri",
    shopId: "seven-evelyn",
    zone: "fresh",
    name: "Tuna Mayo Onigiri",
    shortName: "Onigiri",
    price: 52,
    prop: "siopao",
    consumeKind: "eat",
    bites: 2,
    biteLine: "Peeled the 1-2-3 seaweed wrapper perfectly!",
    finishLine: "Crisp nori Tuna Onigiri done!",
  },
  {
    id: "sev-siopao-asado",
    shopId: "seven-evelyn",
    zone: "siopao",
    name: "Jumbo Siopao Asado",
    shortName: "Siopao Asado",
    price: 49,
    prop: "siopao",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Fluffy steamed Siopao Asado — sweet savory filling!",
    finishLine: "Emergency Siopao Asado complete!",
  },
  {
    id: "sev-siopao-bola",
    shopId: "seven-evelyn",
    zone: "siopao",
    name: "Jumbo Siopao Bola-Bola",
    shortName: "Siopao Bola",
    price: 52,
    prop: "siopao",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Bola-Bola with salted egg inside — solid!",
    finishLine: "Siopao Bola-Bola finished!",
  },
  {
    id: "sev-bigbite",
    shopId: "seven-evelyn",
    zone: "siopao",
    name: "Big Bite Jumbo Hotdog",
    shortName: "Big Bite Dog",
    price: 39,
    prop: "hotdog",
    consumeKind: "eat",
    bites: 3,
    biteLine: "Loaded Big Bite hotdog with mustard & cheese!",
    finishLine: "Big Bite hotdog done!",
  },
  {
    id: "sev-slurpee-cup",
    shopId: "seven-evelyn",
    zone: "slurpee",
    name: "Slurpee Freeze Dome",
    shortName: "Slurpee",
    price: 45,
    prop: "slurpee",
    consumeKind: "sip",
    bites: 3,
    biteLine: "Icy Slurpee brain-freeze — worth it!",
    finishLine: "Slurpee dome cup empty!",
  },
  {
    id: "sev-biggulp",
    shopId: "seven-evelyn",
    zone: "slurpee",
    name: "Big Gulp Ice Cold",
    shortName: "Big Gulp",
    price: 45,
    prop: "big-gulp",
    consumeKind: "sip",
    bites: 3,
    biteLine: "Massive ice-cold Big Gulp sip!",
    finishLine: "Big Gulp finished!",
  },
  {
    id: "sev-citycafe-fv",
    shopId: "seven-evelyn",
    zone: "citycafe",
    name: "City Café French Vanilla",
    shortName: "French Vanilla",
    price: 39,
    prop: "espresso",
    consumeKind: "sip",
    bites: 3,
    biteLine: "PHP 39 City Café French Vanilla — OJT lifeline!",
    finishLine: "Caffeine level restored to 100%!",
  },
  {
    id: "sev-citycafe-latte",
    shopId: "seven-evelyn",
    zone: "citycafe",
    name: "City Café Iced Spanish Latte",
    shortName: "Iced Latte",
    price: 59,
    prop: "iced-coffee",
    consumeKind: "sip",
    bites: 3,
    biteLine: "Smooth freshly pulled City Café Iced Latte!",
    finishLine: "Iced Latte finished!",
  },
  {
    id: "sev-chips",
    shopId: "seven-evelyn",
    zone: "aisle",
    name: "Cheese Potato Crisps",
    shortName: "Cheese Chips",
    price: 38,
    prop: "pie",
    consumeKind: "eat",
    bites: 2,
    biteLine: "Crunchy midnight-shift cheese chips!",
    finishLine: "Snack pack empty — CLAYGO time!",
  },
  {
    id: "sev-noodles",
    shopId: "seven-evelyn",
    zone: "aisle",
    name: "Instant Cup Noodles (Beef)",
    shortName: "Cup Noodles",
    price: 34,
    prop: "spaghetti",
    consumeKind: "eat",
    bites: 3,
    needsMicrowave: true,
    biteLine: "Quick cup noodles break!",
    hotBiteLine: "Steaming hot Cup Noodles on a rainy OJT shift!",
    finishLine: "Slurped the last of the broth!",
  },
  {
    id: "sev-chiller-tea",
    shopId: "seven-evelyn",
    zone: "chiller",
    name: "Chilled Green Tea Bottle",
    shortName: "Green Tea",
    price: 36,
    prop: "big-gulp",
    consumeKind: "sip",
    bites: 2,
    biteLine: "Ice-cold 2°C green tea straight from the chiller!",
    finishLine: "Bottle empty — ready for recycling!",
  },
  {
    id: "sev-chiller-sports",
    shopId: "seven-evelyn",
    zone: "chiller",
    name: "Electrolyte Sports Drink",
    shortName: "Sports Drink",
    price: 48,
    prop: "protein-shake",
    consumeKind: "sip",
    bites: 2,
    biteLine: "Chilled electrolytes for the afternoon sprint!",
    finishLine: "Hydration topped up!",
  },
];

const CATALOG_MAP = new Map(STORE_CATALOG.map((item) => [item.id, item]));

export function getStoreCatalogItem(id: string): StoreCatalogItem | null {
  return CATALOG_MAP.get(id) ?? null;
}

export function getCatalogByShop(
  shopId: RoleplayShopId,
  zone?: JabiliCategory | SevenShelfZone,
): readonly StoreCatalogItem[] {
  return STORE_CATALOG.filter(
    (item) => item.shopId === shopId && (!zone || item.zone === zone),
  );
}

export function createInitialStoreSession(
  shopId: RoleplayShopId,
  walletBalance = 1500,
): StoreSessionState {
  return {
    shopId,
    walletBalance,
    nextOrderNumber: 108,
    nextUid: 1,
    diningMode: "dine-in",
    basket: [],
    cliqqSlips: [],
    pendingOrder: null,
    carriedItems: [],
    tableItems: [],
    hasEmptyTray: false,
    gravySaucers: 0,
    hasKetchup: false,
    hasUtensils: false,
    microwaveJob: null,
  };
}

export function computeCartTotal(
  entries: readonly StoreCartEntry[],
  slips: readonly StoreCliqqSlip[] = [],
): number {
  let total = 0;
  for (const e of entries) {
    const item = CATALOG_MAP.get(e.itemId);
    if (item) total += item.price * e.qty;
  }
  for (const s of slips) total += s.amount;
  return total;
}

export function addItemToBasket(
  state: StoreSessionState,
  itemId: string,
  opts?: { note?: string; flavorHex?: string },
): StoreSessionState {
  const idx = state.basket.findIndex(
    (e) => e.itemId === itemId && e.note === opts?.note && e.flavorHex === opts?.flavorHex,
  );
  if (idx >= 0) {
    const next = [...state.basket];
    const cur = next[idx]!;
    next[idx] = { ...cur, qty: cur.qty + 1 };
    return { ...state, basket: next };
  }
  return {
    ...state,
    basket: [
      ...state.basket,
      { itemId, qty: 1, note: opts?.note, flavorHex: opts?.flavorHex },
    ],
  };
}

export function removeItemFromBasket(
  state: StoreSessionState,
  itemId: string,
): StoreSessionState {
  const idx = state.basket.findIndex((e) => e.itemId === itemId);
  if (idx < 0) return state;
  const cur = state.basket[idx]!;
  if (cur.qty > 1) {
    const next = [...state.basket];
    next[idx] = { ...cur, qty: cur.qty - 1 };
    return { ...state, basket: next };
  }
  return {
    ...state,
    basket: state.basket.filter((_, i) => i !== idx),
  };
}

export function addCliqqSlip(
  state: StoreSessionState,
  service: StoreCliqqSlip["service"],
  detail: string,
  amount: number,
): { state: StoreSessionState; slip: StoreCliqqSlip } {
  const code = `CLQ-${4100 + state.nextUid * 17}`;
  const slip: StoreCliqqSlip = { refCode: code, service, detail, amount };
  return {
    slip,
    state: {
      ...state,
      nextUid: state.nextUid + 1,
      cliqqSlips: [...state.cliqqSlips, slip],
    },
  };
}

export function submitJabiliOrder(
  state: StoreSessionState,
  cart: readonly StoreCartEntry[],
  diningMode: StoreDiningMode,
  nowMs: number,
  prepDurationMs = 3400,
): { state: StoreSessionState; order: JabiliPendingOrder | null; error?: string } {
  if (state.pendingOrder) {
    return {
      state,
      order: null,
      error: `Claim Order #${state.pendingOrder.orderNumber} first before placing a new order.`,
    };
  }
  const total = computeCartTotal(cart);
  if (total <= 0) return { state, order: null, error: "Add at least one item first." };
  if (total > state.walletBalance) {
    return { state, order: null, error: "Not enough OJT wallet balance." };
  }
  let uid = state.nextUid;
  const items: StoreHeldItem[] = [];
  for (const entry of cart) {
    const cat = CATALOG_MAP.get(entry.itemId);
    if (!cat) continue;
    for (let i = 0; i < entry.qty; i += 1) {
      items.push({
        uid: `jab-${uid++}`,
        itemId: cat.id,
        name: cat.name,
        shortName: cat.shortName,
        prop: cat.prop,
        consumeKind: cat.consumeKind,
        remainingBites: cat.bites,
        maxBites: cat.bites,
        needsMicrowave: false,
        isHeated: true,
        hasExtraGravy: false,
        note: entry.note,
      });
    }
  }
  const order: JabiliPendingOrder = {
    orderNumber: state.nextOrderNumber,
    diningMode,
    readyAtMs: nowMs + prepDurationMs,
    items,
    totalPaid: total,
  };
  return {
    order,
    state: {
      ...state,
      walletBalance: state.walletBalance - total,
      nextOrderNumber: state.nextOrderNumber + 1,
      nextUid: uid,
      diningMode,
      pendingOrder: order,
    },
  };
}

export function claimJabiliOrder(state: StoreSessionState): StoreSessionState {
  if (!state.pendingOrder) return state;
  return {
    ...state,
    pendingOrder: null,
    carriedItems: [...state.carriedItems, ...state.pendingOrder.items],
    hasEmptyTray: false,
  };
}

export function checkoutSevenEvelyn(
  state: StoreSessionState,
): {
  state: StoreSessionState;
  totalPaid: number;
  itemCount: number;
  slipCount: number;
  error?: string;
} {
  const total = computeCartTotal(state.basket, state.cliqqSlips);
  if (total <= 0) {
    return { state, totalPaid: 0, itemCount: 0, slipCount: 0, error: "Your basket is empty." };
  }
  if (total > state.walletBalance) {
    return {
      state,
      totalPaid: 0,
      itemCount: 0,
      slipCount: 0,
      error: "Not enough cash! Visit the 24/7 Bank ATM in the SW corner to withdraw.",
    };
  }
  let uid = state.nextUid;
  const bought: StoreHeldItem[] = [];
  for (const entry of state.basket) {
    const cat = CATALOG_MAP.get(entry.itemId);
    if (!cat) continue;
    for (let i = 0; i < entry.qty; i += 1) {
      bought.push({
        uid: `sev-${uid++}`,
        itemId: cat.id,
        name: cat.name,
        shortName: cat.shortName,
        prop: cat.prop,
        consumeKind: cat.consumeKind,
        remainingBites: cat.bites,
        maxBites: cat.bites,
        needsMicrowave: Boolean(cat.needsMicrowave),
        isHeated: !cat.needsMicrowave,
        hasExtraGravy: false,
        note: entry.note,
        flavorHex: entry.flavorHex,
      });
    }
  }
  return {
    totalPaid: total,
    itemCount: bought.length,
    slipCount: state.cliqqSlips.length,
    state: {
      ...state,
      walletBalance: state.walletBalance - total,
      nextUid: uid,
      basket: [],
      cliqqSlips: [],
      carriedItems: [...state.carriedItems, ...bought],
      hasEmptyTray: false,
    },
  };
}

export function pumpJabiliGravy(state: StoreSessionState): StoreSessionState {
  return {
    ...state,
    gravySaucers: Math.min(6, state.gravySaucers + 1),
    carriedItems: state.carriedItems.map((it) =>
      it.consumeKind === "eat" ? { ...it, hasExtraGravy: true } : it,
    ),
  };
}

export function finishMicrowaveHeat(
  state: StoreSessionState,
  uid: string,
): StoreSessionState {
  return {
    ...state,
    microwaveJob: null,
    carriedItems: state.carriedItems.map((it) =>
      it.uid === uid ? { ...it, isHeated: true } : it,
    ),
  };
}

export function placeCarriedOnTable(state: StoreSessionState): StoreSessionState {
  if (state.carriedItems.length === 0) return state;
  return {
    ...state,
    carriedItems: [],
    tableItems: [...state.tableItems, ...state.carriedItems],
  };
}

export function pickUpFromTable(state: StoreSessionState): StoreSessionState {
  if (state.tableItems.length === 0) return state;
  return {
    ...state,
    tableItems: [],
    carriedItems: [...state.carriedItems, ...state.tableItems],
  };
}

export function consumeTableItem(
  state: StoreSessionState,
  uid: string,
): {
  state: StoreSessionState;
  speech: string;
  kind: "eat" | "sip";
  finishedItem: boolean;
} | null {
  const target = state.tableItems.find((it) => it.uid === uid);
  if (!target) return null;
  const cat = CATALOG_MAP.get(target.itemId);
  const nextBites = Math.max(0, target.remainingBites - 1);
  const finishedItem = nextBites <= 0;
  const nextTable = finishedItem
    ? state.tableItems.filter((it) => it.uid !== uid)
    : state.tableItems.map((it) =>
        it.uid === uid ? { ...it, remainingBites: nextBites } : it,
      );
  const speech = finishedItem
    ? (cat?.finishLine ?? `Finished ${target.shortName}!`)
    : target.isHeated && cat?.hotBiteLine
      ? cat.hotBiteLine
      : target.hasExtraGravy && target.consumeKind === "eat"
        ? `Dipped ${target.shortName} in hot unli gravy — sarap!`
        : (cat?.biteLine ?? `Enjoying ${target.shortName}!`);
  return {
    speech,
    kind: target.consumeKind,
    finishedItem,
    state: {
      ...state,
      tableItems: nextTable,
      hasEmptyTray: state.hasEmptyTray || finishedItem,
    },
  };
}

export function clearClaygoTray(state: StoreSessionState): StoreSessionState {
  return {
    ...state,
    hasEmptyTray: false,
    gravySaucers: 0,
    hasKetchup: false,
    hasUtensils: false,
  };
}

export function withdrawAtmCash(
  state: StoreSessionState,
  amount: number,
): StoreSessionState {
  return {
    ...state,
    walletBalance: Math.min(9999, state.walletBalance + Math.max(0, amount)),
  };
}

export function deriveStoreCarryVisual(
  state: StoreSessionState | null,
): { carry: StoreCarryKind | null; count: number } {
  if (!state) return { carry: null, count: 0 };
  if (state.shopId === "jabili") {
    if (state.carriedItems.length > 0) {
      return { carry: "jabili-tray", count: state.carriedItems.length };
    }
    if (state.hasEmptyTray) {
      return { carry: "jabili-empty-tray", count: 0 };
    }
    return { carry: null, count: 0 };
  }
  // Seven Evelyn: unpaid basket takes priority while shopping; paid items use 7-Evelyn bag/tray!
  const basketQty = state.basket.reduce((acc, e) => acc + e.qty, 0);
  if (basketQty > 0) {
    return { carry: "sev-basket", count: basketQty };
  }
  if (state.carriedItems.length > 0) {
    return { carry: "sev-bag", count: state.carriedItems.length };
  }
  if (state.hasEmptyTray) {
    return { carry: "sev-bag", count: 0 };
  }
  return { carry: null, count: 0 };
}
