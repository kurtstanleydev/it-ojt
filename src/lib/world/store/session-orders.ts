import { getStoreCatalogItem } from "./catalog-index";
import type {
  JabiliPendingOrder,
  RoleplayShopId,
  StoreCartEntry,
  StoreCliqqSlip,
  StoreDiningMode,
  StoreHeldItem,
  StoreSessionState,
} from "./store-types";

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
    hasByoTumbler: false,
    purchasedMerchIds: [],
    starsbakCondiments: [],
    isLaptopOpen: false,
  };
}

export function computeCartTotal(
  entries: readonly StoreCartEntry[],
  slips: readonly StoreCliqqSlip[] = [],
): number {
  let total = 0;
  for (const e of entries) {
    const item = getStoreCatalogItem(e.itemId);
    if (item) total += (e.unitPriceOverride ?? item.price) * e.qty;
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
    const cat = getStoreCatalogItem(entry.itemId);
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

export function submitStarsbakOrder(
  state: StoreSessionState,
  cart: readonly StoreCartEntry[],
  cupName: string,
  diningMode: StoreDiningMode,
  nowMs: number,
  prepDurationMs = 3000,
): { state: StoreSessionState; order: JabiliPendingOrder | null; error?: string } {
  if (state.pendingOrder) {
    return {
      state,
      order: null,
      error: `Claim your ready order for "${state.pendingOrder.cupName ?? `#${state.pendingOrder.orderNumber}`}" at Hand-Off first.`,
    };
  }
  const total = computeCartTotal(cart);
  if (total <= 0) return { state, order: null, error: "Select at least one drink or pastry first." };
  if (total > state.walletBalance) {
    return { state, order: null, error: "Not enough OJT wallet balance." };
  }
  let uid = state.nextUid;
  const items: StoreHeldItem[] = [];
  for (const entry of cart) {
    const cat = getStoreCatalogItem(entry.itemId);
    if (!cat) continue;
    for (let i = 0; i < entry.qty; i += 1) {
      items.push({
        uid: `sb-${uid++}`,
        itemId: cat.id,
        name: entry.note ? `${cat.name} (${entry.note})` : cat.name,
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
    cupName: cupName.trim() || "Internh",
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
    const cat = getStoreCatalogItem(entry.itemId);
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
