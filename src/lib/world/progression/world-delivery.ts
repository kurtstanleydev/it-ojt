import { JEEPNEY_ROUTE_STOPS, PETRO_STATION_POS } from "@/lib/world/layout/layout-anchors";

export interface DeliverySpot {
  readonly id: string;
  readonly label: string;
  readonly district: string;
  readonly wx: number;
  readonly wy: number;
}

export interface DeliveryContract {
  readonly id: string;
  readonly vendorId: "jabili" | "starsbak" | "seven-evelyn" | "gym";
  readonly vendorName: string;
  readonly orderName: string;
  readonly customerName: string;
  readonly pickup: DeliverySpot;
  readonly dropoff: DeliverySpot;
  readonly distanceMeters: number;
  readonly timeLimitSec: number;
  readonly basePesos: number;
  readonly maxSpeedTip: number;
}

export interface ActiveDeliveryRun {
  readonly contract: DeliveryContract;
  readonly phase: "pickup" | "dropoff";
  readonly remainingSec: number;
  readonly combo: number;
}

const STOP_BY_ID = new Map(JEEPNEY_ROUTE_STOPS.map((s) => [s.id, s]));

const PICKUP_HUBS: ReadonlyArray<{
  readonly vendorId: DeliveryContract["vendorId"];
  readonly vendorName: string;
  readonly orders: readonly string[];
}> = [
  {
    vendorId: "jabili",
    vendorName: "Jabili",
    orders: ["8pc Chickenjoy Bucket", "2x Jolly Spaghetti & Yum", "Spicy Chickenjoy Meal"],
  },
  {
    vendorId: "starsbak",
    vendorName: "Starsbak Cafe",
    orders: ["Iced Caramel Macchiato Tray", "Damo Matcha Latte & Croissant", "Cold Brew Espresso Pack"],
  },
  {
    vendorId: "seven-evelyn",
    vendorName: "Seven Evelyn",
    orders: ["Big Bite + Slurpee Bundle", "Sisig Busog Meal & Siopao", "Midnight Crunch & Iced Coffee"],
  },
  {
    vendorId: "gym",
    vendorName: "Moby Gym",
    orders: ["Whey Protein Shaker Pack", "Pre-Workout Recovery Kit", "Cold Brew + Protein Bar"],
  },
];

const CUSTOMERS: readonly string[] = [
  "Kuya Paolo",
  "Ate Ayessa",
  "Boss Bengkong",
  "Coach Lebron",
  "Aling Nena",
  "Kuya Jun",
  "Ate Jessa",
  "Kuya Miko",
];

const DROPOFF_SPOTS: readonly DeliverySpot[] = [
  ...JEEPNEY_ROUTE_STOPS.map((s) => ({
    id: s.id,
    label: s.label,
    district: s.district,
    wx: s.dropX,
    wy: s.dropY,
  })),
  {
    id: "petro-ojt",
    label: "Petro-OJT Station",
    district: "North Expressway",
    wx: PETRO_STATION_POS.x,
    wy: PETRO_STATION_POS.y + 85,
  },
];

export const DELIVERY_PICKUP_RADIUS_WX = 300;
export const DELIVERY_DROPOFF_RADIUS_WX = 330;

export function getDeliveryComboMultiplier(combo: number): number {
  if (combo >= 4) return 2.0;
  if (combo === 3) return 1.5;
  if (combo === 2) return 1.25;
  return 1.0;
}

export function generateDeliveryContract(
  playerWx: number,
  playerWy: number,
  preferredVendor?: DeliveryContract["vendorId"],
  rng: () => number = Math.random,
): DeliveryContract {
  const hub =
    (preferredVendor ? PICKUP_HUBS.find((h) => h.vendorId === preferredVendor) : null) ??
    PICKUP_HUBS[Math.floor(rng() * PICKUP_HUBS.length)]!;
  const pickupStop = STOP_BY_ID.get(hub.vendorId) ?? JEEPNEY_ROUTE_STOPS[0]!;
  const pickup: DeliverySpot = {
    id: pickupStop.id,
    label: pickupStop.label,
    district: pickupStop.district,
    wx: pickupStop.dropX,
    wy: pickupStop.dropY,
  };

  // Pick a dropoff at least ~35m (1400wx) away from the pickup so every run is a real ride!
  const candidates = DROPOFF_SPOTS.filter(
    (s) => s.id !== pickup.id && Math.hypot(s.wx - pickup.wx, s.wy - pickup.wy) >= 1350,
  );
  const pool = candidates.length > 0 ? candidates : DROPOFF_SPOTS.filter((s) => s.id !== pickup.id);
  const dropoff = pool[Math.floor(rng() * pool.length)] ?? DROPOFF_SPOTS[0]!;

  const tripWx = Math.hypot(dropoff.wx - pickup.wx, dropoff.wy - pickup.wy);
  const approachWx = Math.hypot(pickup.wx - playerWx, pickup.wy - playerWy);
  const distanceMeters = Math.max(30, Math.round(tripWx * 0.025));
  const totalMeters = Math.round((tripWx + approachWx * 0.5) * 0.025);
  const timeLimitSec = Math.max(36, Math.min(75, Math.round(28 + totalMeters * 0.34)));
  const basePesos = Math.round(85 + Math.min(95, distanceMeters * 0.72));
  const maxSpeedTip = Math.round(45 + Math.min(45, distanceMeters * 0.3));

  return {
    id: `del-${Date.now().toString(36)}-${Math.floor(rng() * 9999)}`,
    vendorId: hub.vendorId,
    vendorName: hub.vendorName,
    orderName: hub.orders[Math.floor(rng() * hub.orders.length)]!,
    customerName: CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)]!,
    pickup,
    dropoff,
    distanceMeters,
    timeLimitSec,
    basePesos,
    maxSpeedTip,
  };
}

export function createActiveDeliveryRun(
  playerWx: number,
  playerWy: number,
  combo = 1,
  preferredVendor?: DeliveryContract["vendorId"],
  rng: () => number = Math.random,
): ActiveDeliveryRun {
  const contract = generateDeliveryContract(playerWx, playerWy, preferredVendor, rng);
  const distToPickup = Math.hypot(contract.pickup.wx - playerWx, contract.pickup.wy - playerWy);
  return {
    contract,
    phase: distToPickup <= DELIVERY_PICKUP_RADIUS_WX ? "dropoff" : "pickup",
    remainingSec: contract.timeLimitSec,
    combo: Math.max(1, combo),
  };
}

export function getActiveDeliveryTarget(run: ActiveDeliveryRun): DeliverySpot {
  return run.phase === "pickup" ? run.contract.pickup : run.contract.dropoff;
}

export function computeDeliveryNavMetrics(
  playerWx: number,
  playerWy: number,
  target: DeliverySpot,
): { distanceMeters: number; distanceWx: number; compassDeg: number; cardinal: string } {
  const dx = target.wx - playerWx;
  const dy = target.wy - playerWy;
  const distanceWx = Math.hypot(dx, dy);
  const distanceMeters = Math.max(0, Math.round(distanceWx * 0.025));
  // North = -Y (0 deg), East = +X (90 deg), South = +Y (180 deg), West = -X (270 deg)
  const rad = Math.atan2(dx, -dy);
  const compassDeg = ((rad * 180) / Math.PI + 360) % 360;
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
  const cardinal = dirs[Math.round(compassDeg / 45) % 8] ?? "N";
  return { distanceMeters, distanceWx, compassDeg, cardinal };
}

export function computeDeliveryPerformanceBonus(run: ActiveDeliveryRun): {
  speedTip: number;
  comboMult: number;
  totalBonus: number;
} {
  const ratio = Math.max(0, Math.min(1, run.remainingSec / Math.max(1, run.contract.timeLimitSec)));
  const speedTip = ratio >= 0.35 ? Math.round(run.contract.maxSpeedTip * Math.min(1, (ratio - 0.15) / 0.6)) : 0;
  const comboMult = getDeliveryComboMultiplier(run.combo);
  const totalBonus = Math.min(80, Math.round((speedTip + (comboMult - 1) * 45)));
  return { speedTip, comboMult, totalBonus };
}
