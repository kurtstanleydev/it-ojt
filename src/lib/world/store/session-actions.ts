import type { StoreCarryKind } from "@/lib/world/types";
import { getStoreCatalogItem } from "./catalog-index";
import { STARSBAK_MERCH_ITEMS } from "./catalog-starsbak";
import type { StarsbakMerchItem, StoreSessionState } from "./store-types";

export function toggleStarsbakCondiment(
  state: StoreSessionState,
  condiment: string,
): StoreSessionState {
  const exists = state.starsbakCondiments.includes(condiment);
  return {
    ...state,
    starsbakCondiments: exists
      ? state.starsbakCondiments.filter((c) => c !== condiment)
      : [...state.starsbakCondiments, condiment],
  };
}

export function buyStarsbakMerch(
  state: StoreSessionState,
  merchId: string,
): { state: StoreSessionState; item: StarsbakMerchItem | null; error?: string } {
  const item = STARSBAK_MERCH_ITEMS.find((m) => m.id === merchId) ?? null;
  if (!item) return { state, item: null, error: "Item not found." };
  if (state.purchasedMerchIds.includes(merchId)) {
    return { state, item: null, error: `You already bought the ${item.name}.` };
  }
  if (item.price > state.walletBalance) {
    return { state, item: null, error: "Not enough OJT wallet balance." };
  }
  return {
    item,
    state: {
      ...state,
      walletBalance: state.walletBalance - item.price,
      hasByoTumbler: state.hasByoTumbler || Boolean(item.grantsByoDiscount),
      purchasedMerchIds: [...state.purchasedMerchIds, merchId],
    },
  };
}

export function toggleStarsbakLaptop(state: StoreSessionState): StoreSessionState {
  return { ...state, isLaptopOpen: !state.isLaptopOpen };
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
  const cat = getStoreCatalogItem(target.itemId);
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
        : state.shopId === "starsbak" &&
            target.consumeKind === "sip" &&
            state.starsbakCondiments.length > 0
          ? `Sipping ${target.shortName} topped with ${state.starsbakCondiments[0]}!`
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
    starsbakCondiments: [],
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
  if (state.shopId === "starsbak") {
    if (state.carriedItems.length > 0) {
      return { carry: "starsbak-tray", count: state.carriedItems.length };
    }
    if (state.hasEmptyTray) {
      return { carry: "starsbak-empty-tray", count: 0 };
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
