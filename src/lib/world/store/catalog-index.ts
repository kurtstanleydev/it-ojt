import type {
  JabiliCategory,
  RoleplayShopId,
  SevenShelfZone,
  StarsbakCategory,
  StoreCatalogItem,
} from "./store-types";
import { JABILI_CATALOG_ITEMS } from "./catalog-jabili";
import { SEVEN_EVELYN_CATALOG_ITEMS } from "./catalog-seven";
import { STARSBAK_CATALOG_ITEMS } from "./catalog-starsbak";

export const STORE_CATALOG: readonly StoreCatalogItem[] = [
  ...JABILI_CATALOG_ITEMS,
  ...SEVEN_EVELYN_CATALOG_ITEMS,
  ...STARSBAK_CATALOG_ITEMS,
];

const CATALOG_MAP = new Map(STORE_CATALOG.map((item) => [item.id, item]));

export function getStoreCatalogItem(id: string): StoreCatalogItem | null {
  return CATALOG_MAP.get(id) ?? null;
}

export function getCatalogByShop(
  shopId: RoleplayShopId,
  zone?: JabiliCategory | SevenShelfZone | StarsbakCategory,
): readonly StoreCatalogItem[] {
  return STORE_CATALOG.filter(
    (item) => item.shopId === shopId && (!zone || item.zone === zone),
  );
}
