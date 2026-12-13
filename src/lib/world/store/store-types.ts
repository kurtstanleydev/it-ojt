import type { WorldShowcasePropId } from "@/lib/world/types";

export type RoleplayShopId = "jabili" | "seven-evelyn" | "starsbak";
export type StoreDiningMode = "dine-in" | "take-out";

export type JabiliCategory = "chicken" | "mains" | "sides" | "drinks";
export type JabiliSpiceLevel = "Original" | "Spicy";
export type JabiliMealType = "Solo" | "Value Meal";
export type JabiliDrinkUpgrade =
  | "Coke Regular"
  | "Pineapple Juice"
  | "Coke Float";
export type JabiliAddonId = "extra-gravy" | "extra-rice" | "extra-cheese";

export type StarsbakCategory = "espresso" | "frappe" | "bakery";
export type StarsbakCupSize = "Tall" | "Grande" | "Venti";
export type StarsbakMilkChoice = "Whole" | "Oat" | "Soy" | "Almond";
export type StarsbakIceLevel = "Regular Ice" | "Light Ice" | "Extra Ice" | "Hot";
export type StarsbakToppingId = "whip" | "caramel-drizzle" | "less-sweet";
export type SevenShelfZone =
  | "aisle"
  | "fresh"
  | "chiller"
  | "siopao"
  | "slurpee"
  | "citycafe";

export interface JabiliCustomization {
  readonly spice?: JabiliSpiceLevel;
  readonly mealType?: JabiliMealType;
  readonly drinkUpgrade?: JabiliDrinkUpgrade;
  readonly sizeUpgrade?: boolean;
  readonly addons?: readonly JabiliAddonId[];
}

export interface StoreCatalogItem {
  readonly id: string;
  readonly shopId: RoleplayShopId;
  readonly zone: JabiliCategory | SevenShelfZone | StarsbakCategory;
  readonly name: string;
  readonly shortName: string;
  readonly image: string;
  readonly badge?: string;
  readonly price: number;
  readonly prop: WorldShowcasePropId;
  readonly consumeKind: "eat" | "sip";
  readonly bites: number;
  readonly needsMicrowave?: boolean;
  readonly customizableDrink?: boolean;
  readonly biteLine: string;
  readonly hotBiteLine?: string;
  readonly finishLine: string;
}

export interface StoreCartEntry {
  readonly itemId: string;
  readonly qty: number;
  readonly note?: string;
  readonly flavorHex?: string;
  readonly unitPriceOverride?: number;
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
  readonly service: "E-Load" | "GCash Cash-In" | "Bills Payment" | "E-Pins";
  readonly detail: string;
  readonly amount: number;
}

export interface JabiliPendingOrder {
  readonly orderNumber: number;
  readonly diningMode: StoreDiningMode;
  readonly readyAtMs: number;
  readonly items: readonly StoreHeldItem[];
  readonly totalPaid: number;
  readonly cupName?: string;
}

export interface StarsbakMerchItem {
  readonly id: string;
  readonly name: string;
  readonly image: string;
  readonly price: number;
  readonly perk: string;
  readonly grantsByoDiscount?: boolean;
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
  /** Starsbak café state: reusable BYO tumbler, merch, condiments & table laptop mode. */
  readonly hasByoTumbler: boolean;
  readonly purchasedMerchIds: readonly string[];
  readonly starsbakCondiments: readonly string[];
  readonly isLaptopOpen: boolean;
}
