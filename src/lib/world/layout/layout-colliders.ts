import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  resolveCircleHitboxes,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import type { WorldDeskSlot, WorldRect } from "@/lib/world/types";
import { buildFilipinoAcnhHitboxes } from "@/lib/world/outdoors/filipino-acnh-anchors";
import {
  buildPlayroomHitboxes,
  PLAYROOM_ARCH_NORTH_Y,
  PLAYROOM_ARCH_SOUTH_Y,
} from "@/lib/world/studio/playroom-layout";
import {
  AVATAR_RADIUS,
  BASKETBALL_COURT_POS,
  BASKETBALL_HOOP_POS,
  BIKER_TAMBAYAN_POS,
  CAMPFIRE_POS,
  CAMPFIRE_SEAT,
  DRIFT_ARENA_POS,
  EXPRESS_LANES,
  JEEPNEY_TERMINAL_POS,
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  OUTDOOR_WORLD_BOUNDS,
  OUTER_LAMP_COORDS,
  PETRO_STATION_POS,
  POSTE_COORDS,
  SHOP_CENTERS,
  SHOP_EXTERIOR_SCALES,
  SHOP_INTERIOR_BOUNDS,
  SHOP_INTERIOR_WORLD_BOUNDS,
  STUDIO_OX,
  STUDIO_OY,
  toInteriorWorldBounds,
  TRAFFIC_SIGN_SPECS,
  TRAFFIC_SIGNAL_COORDS,
  WISHING_POND_POS,
  WORLD_MAX_X,
  WORLD_MAX_Y,
  WORLD_MIN_X,
  WORLD_MIN_Y,
  type ShopInteriorBounds,
} from "./layout-anchors";

export function resolveInteriorMovement(
  x: number,
  z: number,
  dx: number,
  dz: number,
  colliders: readonly WorldRect[] | readonly WorldHitbox[] | SpatialHitboxGrid,
  radius = 0.36,
  bounds: ShopInteriorBounds = SHOP_INTERIOR_BOUNDS,
): { x: number; z: number } {
  const worldBounds =
    bounds === SHOP_INTERIOR_BOUNDS
      ? SHOP_INTERIOR_WORLD_BOUNDS
      : toInteriorWorldBounds(bounds);
  if (colliders instanceof SpatialHitboxGrid) {
    const res = colliders.resolveCircleMove(x, z, dx, dz, radius, worldBounds);
    return { x: res.x, z: res.y };
  }
  const hitboxes: WorldHitbox[] =
    colliders.length > 0 && "kind" in colliders[0]!
      ? (colliders as WorldHitbox[])
      : (colliders as readonly WorldRect[]).map((r) => aabbFromRect(r.x, r.y, r.w, r.h));
  const res = resolveCircleHitboxes(x, z, dx, dz, radius, hitboxes, worldBounds);
  return { x: res.x, z: res.y };
}

/**
 * Geometry-matched outdoor hitbox registry (exact AABBs + true circles for round props).
 * Every 3D wall, fence, bench, lamppost, traffic signal, road sign, pond, campfire, shop base,
 * patio table & mascot aligns 1:1 with its rendered Three.js mesh.
 */
export function buildWorldHitboxes(desks: readonly WorldDeskSlot[]): WorldHitbox[] {
  const ox = STUDIO_OX;
  const oy = STUDIO_OY;
  const gym = SHOP_CENTERS.gym;
  const sev = SHOP_CENTERS["seven-evelyn"];
  const jab = SHOP_CENTERS.jabili;
  const sb = SHOP_CENTERS.starsbak;
  const gSc = SHOP_EXTERIOR_SCALES.gym;
  const sSc = SHOP_EXTERIOR_SCALES["seven-evelyn"];
  const jSc = SHOP_EXTERIOR_SCALES.jabili;
  const bSc = SHOP_EXTERIOR_SCALES.starsbak;

  const hitboxes: WorldHitbox[] = [
    // OJT Studio Cottage exterior walls & wide central south doorway (x: 1500..1700)
    // + East Studio archway into the attached Playroom Wing (y: 340..465 open!)
    aabbFromRect(OFFICE_LEFT - 12, OFFICE_TOP - 16, OFFICE_RIGHT - OFFICE_LEFT + 24, 18),
    aabbFromRect(OFFICE_LEFT - 14, OFFICE_TOP, 18, OFFICE_BOTTOM - OFFICE_TOP),
    aabbFromRect(OFFICE_RIGHT - 2, OFFICE_TOP, 16, PLAYROOM_ARCH_NORTH_Y - OFFICE_TOP),
    aabbFromRect(OFFICE_RIGHT - 2, PLAYROOM_ARCH_SOUTH_Y, 16, OFFICE_BOTTOM - PLAYROOM_ARCH_SOUTH_Y),
    aabbFromRect(OFFICE_LEFT, OFFICE_BOTTOM - 6, 420, 16),
    aabbFromRect(1000 + ox, OFFICE_BOTTOM - 6, OFFICE_RIGHT - (1000 + ox), 16),
    // Attached Playroom Wing 1:1 perimeter walls, UNO/TTT tables + chairs, arcade, beanbag & Studio credenza
    ...buildPlayroomHitboxes(),
    // Interior studio furniture (Server Room, Bookshelf, L-Shaped Pantry, Break Lounge, Plants, Umbrella Stand)
    aabbFromRect(1224 + ox, 114 + oy, 190, 148),
    aabbFromRect(384 + ox, 342 + oy, 26, 64),
    aabbFromRect(384 + ox, 476 + oy, 60, 112),
    aabbFromRect(444 + ox, 530 + oy, 156, 58),
    aabbFromRect(1230 + ox, 454 + oy, 148, 38),
    aabbFromRect(1254 + ox, 540 + oy, 100, 32),
    circleHitbox(1394 + ox, 468 + oy, 10),
    circleHitbox(414 + ox, 142 + oy, 12),
    circleHitbox(1386 + ox, 418 + oy, 12),
    circleHitbox(1184 + ox, 562 + oy, 12),
    circleHitbox(778 + ox, 574 + oy, 9),
    // Studio Porch Signboard, Studio Mailbox & White Garden Picket Fences
    aabbFromCenter(744 + ox, 615 + oy, 70, 12),
    circleHitbox(1042 + ox, 634 + oy, 14),
    aabbFromRect(412 + ox, 630 + oy, 286, 12),
    aabbFromRect(1102 + ox, 630 + oy, 286, 12),
    // Central Grand Plaza Benches, Town Signpost, Circular Wishing Pond & Campfire Pit/Stumps/Log Bench + 4 Lantern Posts
    aabbFromCenter(WISHING_POND_POS.x - 185, WISHING_POND_POS.y, 24, 72),
    aabbFromCenter(WISHING_POND_POS.x + 185, WISHING_POND_POS.y, 24, 72),
    circleHitbox(1406, 1296, 12),
    circleHitbox(WISHING_POND_POS.x, WISHING_POND_POS.y, 74),
    circleHitbox(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 35),
    aabbFromCenter(CAMPFIRE_SEAT.x, CAMPFIRE_SEAT.y, 76, 18),
    circleHitbox(CAMPFIRE_POS.x - 62, CAMPFIRE_POS.y - 14, 14),
    circleHitbox(CAMPFIRE_POS.x + 62, CAMPFIRE_POS.y - 14, 14),
    circleHitbox(CAMPFIRE_POS.x - 90, CAMPFIRE_POS.y - 78, 7),
    circleHitbox(CAMPFIRE_POS.x + 90, CAMPFIRE_POS.y - 78, 7),
    circleHitbox(CAMPFIRE_POS.x - 90, CAMPFIRE_POS.y + 58, 7),
    circleHitbox(CAMPFIRE_POS.x + 90, CAMPFIRE_POS.y + 58, 7),
    // 12 Ornate Vintage Street Lamps along Grand Plaza & North/South Boulevard Verges
    circleHitbox(340, 882, 9),
    circleHitbox(1080, 882, 9),
    circleHitbox(1410, 882, 9),
    circleHitbox(1790, 882, 9),
    circleHitbox(2120, 882, 9),
    circleHitbox(2860, 882, 9),
    circleHitbox(380, 2348, 9),
    circleHitbox(1320, 2348, 9),
    circleHitbox(1440, 2348, 9),
    circleHitbox(1760, 2348, 9),
    circleHitbox(1880, 2348, 9),
    circleHitbox(2820, 2348, 9),
    // 4 Cycling Traffic Signal Poles, 12 LTO Road Signs & 12 Meralco Utility Poles ("Poste")
    ...TRAFFIC_SIGNAL_COORDS.map((s) => circleHitbox(s.x, s.y, 8)),
    ...TRAFFIC_SIGN_SPECS.map((s) => circleHitbox(s.x, s.y, 6)),
    ...POSTE_COORDS.map((p) => circleHitbox(p.x, p.y, 7)),
    // West-Center Block: Bayan Commuter Waiting Shed, Dispatch Board & OJT-TODA Reserve Bay
    aabbFromCenter(JEEPNEY_TERMINAL_POS.x, 1440, 118, 46),
    aabbFromCenter(JEEPNEY_TERMINAL_POS.x, 1660, 124, 54),
    circleHitbox(1130, 2082, 8),
    aabbFromCenter(1220, 2138, 92, 66),
    // East-Center Block: Full-Court 2-Hoop Basketball Arena (exact 1:1 Plinths, 4 Floodlights, Bleacher, Cooler & Ball Rack)
    aabbFromCenter(BASKETBALL_HOOP_POS.x, BASKETBALL_HOOP_POS.y - 14, 30, 42),
    aabbFromCenter(BASKETBALL_COURT_POS.x, BASKETBALL_COURT_POS.y + 292, 30, 42),
    circleHitbox(BASKETBALL_COURT_POS.x - 165, BASKETBALL_COURT_POS.y - 178, 8),
    circleHitbox(BASKETBALL_COURT_POS.x + 165, BASKETBALL_COURT_POS.y - 178, 8),
    circleHitbox(BASKETBALL_COURT_POS.x - 165, BASKETBALL_COURT_POS.y + 290, 8),
    circleHitbox(BASKETBALL_COURT_POS.x + 165, BASKETBALL_COURT_POS.y + 290, 8),
    aabbFromCenter(BASKETBALL_COURT_POS.x - 185, BASKETBALL_COURT_POS.y + 56, 28, 138),
    circleHitbox(BASKETBALL_COURT_POS.x - 188, BASKETBALL_COURT_POS.y - 30, 9),
    aabbFromCenter(BASKETBALL_COURT_POS.x - 188, BASKETBALL_COURT_POS.y + 146, 14, 36),
    // NW Staff Parking (Parked Compact Sedan, Municipal Power Transformer, Wheel Stop, Hedges), NE Guardhouse & Rear Studio AC Units
    aabbFromRect(702, 533, 76, 94),
    aabbFromRect(715, 452, 50, 28),
    aabbFromCenter(740, 528, 60, 8),
    aabbFromCenter(2760, 660, 68, 68),
    aabbFromCenter(2710, 718, 34, 20),
    aabbFromCenter(2810, 718, 34, 20),
    aabbFromCenter(640, 740, 48, 20),
    aabbFromCenter(920, 740, 48, 20),
    aabbFromCenter(852 + ox, 90 + oy, 34, 18),
    aabbFromCenter(904 + ox, 90 + oy, 34, 18),
    // Roadside Municipal Fire Hydrants & Scenic Campus Grove Trees inside Walkable Perimeter
    circleHitbox(646, 1212, 8),
    circleHitbox(2554, 1212, 8),
    circleHitbox(646, 2348, 8),
    circleHitbox(2554, 2348, 8),
    circleHitbox(460, 260, 18),
    circleHitbox(2740, 260, 18),
    // South Seaside Waterfront Boardwalk Viewing Benches, Telescopes, Solar Bollards & Southern Cliff Railings
    aabbFromCenter(120, 2886, 68, 20),
    aabbFromCenter(960, 2886, 68, 20),
    aabbFromCenter(2240, 2886, 68, 20),
    aabbFromCenter(3080, 2886, 68, 20),
    circleHitbox(540, 2888, 10),
    circleHitbox(2660, 2888, 10),
    aabbFromRect(-320, 2914, 1720, 12),
    aabbFromRect(1800, 2914, 1720, 12),
    ...[-240, 80, 400, 720, 1040, 1320, 1880, 2160, 2480, 2800, 3120, 3440].map((bx) =>
      circleHitbox(bx, 2796, 6),
    ),
    // Moby Gym (widened 1:1 pad + Dumbbell Rack + Pull-Up Rig + Bushes)
    aabbFromCenter(gym.x, gym.y, Math.round(244 * gSc.x), Math.round(196 * gSc.z)),
    aabbFromCenter(gym.x - Math.round(73 * gSc.x), gym.y + Math.round(110 * gSc.z), Math.round(52 * gSc.x), Math.round(22 * gSc.z)),
    aabbFromCenter(gym.x + Math.round(78 * gSc.x), gym.y + Math.round(110 * gSc.z), Math.round(48 * gSc.x), Math.round(14 * gSc.z)),
    circleHitbox(gym.x - Math.round(122 * gSc.x), gym.y + Math.round(76 * gSc.z), Math.round(18 * gSc.x)),
    circleHitbox(gym.x + Math.round(122 * gSc.x), gym.y + Math.round(76 * gSc.z), Math.round(18 * gSc.x)),
    // Seven Evelyn (widened 1:1 pad + Yellow Bench + Giant Big Gulp + Bollards + Bush)
    aabbFromCenter(sev.x, sev.y, Math.round(244 * sSc.x), Math.round(196 * sSc.z)),
    aabbFromCenter(sev.x - Math.round(62 * sSc.x), sev.y + Math.round(110 * sSc.z), Math.round(72 * sSc.x), Math.round(22 * sSc.z)),
    circleHitbox(sev.x + Math.round(74 * sSc.x), sev.y + Math.round(108 * sSc.z), Math.round(14 * sSc.x)),
    circleHitbox(sev.x - Math.round(29 * sSc.x), sev.y + Math.round(115 * sSc.z), 7),
    circleHitbox(sev.x + Math.round(29 * sSc.x), sev.y + Math.round(115 * sSc.z), 7),
    circleHitbox(sev.x + Math.round(122 * sSc.x), sev.y + Math.round(76 * sSc.z), Math.round(18 * sSc.x)),
    // Jabili (widened 1:1 stone base + Bee Mascot + Patio Tables + Trash Bin + Pylon + Drive-Thru + Bush)
    aabbFromCenter(jab.x, jab.y, Math.round(264 * jSc.x), Math.round(208 * jSc.z)),
    circleHitbox(jab.x - Math.round(54 * jSc.x), jab.y + Math.round(118 * jSc.z), Math.round(22 * jSc.x)),
    circleHitbox(jab.x - Math.round(106 * jSc.x), jab.y + Math.round(130 * jSc.z), Math.round(26 * jSc.x)),
    circleHitbox(jab.x + Math.round(94 * jSc.x), jab.y + Math.round(130 * jSc.z), Math.round(26 * jSc.x)),
    aabbFromCenter(jab.x + Math.round(50 * jSc.x), jab.y + Math.round(107 * jSc.z), Math.round(24 * jSc.x), Math.round(20 * jSc.z)),
    aabbFromCenter(jab.x + Math.round(142 * jSc.x), jab.y + Math.round(88 * jSc.z), Math.round(32 * jSc.x), Math.round(32 * jSc.z)),
    circleHitbox(jab.x - Math.round(168 * jSc.x), jab.y - Math.round(50 * jSc.z), 9),
    aabbFromCenter(jab.x - Math.round(156 * jSc.x), jab.y + Math.round(38 * jSc.z), Math.round(52 * jSc.x), Math.round(16 * jSc.z)),
    circleHitbox(jab.x - Math.round(138 * jSc.x), jab.y + Math.round(72 * jSc.z), Math.round(18 * jSc.x)),
    // Starsbak (widened 1:1 deck + Patio Tables + Chalkboard + Cedar Planters + Mint Bike + Bushes)
    aabbFromCenter(sb.x, sb.y, Math.round(268 * bSc.x), Math.round(212 * bSc.z)),
    circleHitbox(sb.x - Math.round(102 * bSc.x), sb.y + Math.round(130 * bSc.z), Math.round(26 * bSc.x)),
    circleHitbox(sb.x + Math.round(102 * bSc.x), sb.y + Math.round(130 * bSc.z), Math.round(26 * bSc.x)),
    aabbFromCenter(sb.x + Math.round(43 * bSc.x), sb.y + Math.round(117 * bSc.z), Math.round(24 * bSc.x), Math.round(16 * bSc.z)),
    aabbFromCenter(sb.x - Math.round(50 * bSc.x), sb.y + Math.round(101 * bSc.z), Math.round(34 * bSc.x), Math.round(18 * bSc.z)),
    aabbFromCenter(sb.x + Math.round(69 * bSc.x), sb.y + Math.round(101 * bSc.z), Math.round(34 * bSc.x), Math.round(18 * bSc.z)),
    aabbFromCenter(sb.x - Math.round(146 * bSc.x), sb.y + Math.round(22 * bSc.z), Math.round(22 * bSc.x), Math.round(54 * bSc.z)),
    circleHitbox(sb.x - Math.round(136 * bSc.x), sb.y + Math.round(72 * bSc.z), Math.round(18 * bSc.x)),
    circleHitbox(sb.x + Math.round(136 * bSc.x), sb.y + Math.round(72 * bSc.z), Math.round(18 * bSc.x)),
    // Outer Coastal Expressway Solar Lamps (22 poles) & 4 Perimeter Steel W-Beam Guardrails
    ...OUTER_LAMP_COORDS.map((p) => circleHitbox(p.x, p.y, 8)),
    aabbFromCenter(1600, EXPRESS_LANES.northTop - 28, 7520, 10),
    aabbFromCenter(1600, EXPRESS_LANES.southBottom + 28, 7520, 10),
    aabbFromCenter(EXPRESS_LANES.westLeft - 28, 1390, 10, 4960),
    aabbFromCenter(EXPRESS_LANES.eastRight + 28, 1390, 10, 4960),
    // North Petro-OJT 24/7 Gas & Pit Stop Station (convenience kiosk, 2 fuel pump islands, 4 canopy columns, price totem)
    aabbFromCenter(PETRO_STATION_POS.x, PETRO_STATION_POS.y + 115, 220, 88),
    aabbFromCenter(PETRO_STATION_POS.x - 105, PETRO_STATION_POS.y - 45, 72, 26),
    aabbFromCenter(PETRO_STATION_POS.x + 105, PETRO_STATION_POS.y - 45, 72, 26),
    circleHitbox(PETRO_STATION_POS.x - 172, PETRO_STATION_POS.y - 98, 12),
    circleHitbox(PETRO_STATION_POS.x + 172, PETRO_STATION_POS.y - 98, 12),
    circleHitbox(PETRO_STATION_POS.x - 172, PETRO_STATION_POS.y + 10, 12),
    circleHitbox(PETRO_STATION_POS.x + 172, PETRO_STATION_POS.y + 10, 12),
    aabbFromCenter(PETRO_STATION_POS.x - 245, PETRO_STATION_POS.y - 125, 36, 22),
    // West Motorpark Drift Arena (spectator stands & outer corner tire walls framing wide open skidpad)
    aabbFromCenter(DRIFT_ARENA_POS.x, DRIFT_ARENA_POS.y - 315, 290, 44),
    aabbFromCenter(DRIFT_ARENA_POS.x, DRIFT_ARENA_POS.y + 315, 290, 44),
    aabbFromCenter(DRIFT_ARENA_POS.x - 365, DRIFT_ARENA_POS.y, 26, 280),
    // East Biker Tambayan & Moto Cafe Strip (2 shaded gazebos & espresso cart)
    aabbFromCenter(BIKER_TAMBAYAN_POS.x - 125, BIKER_TAMBAYAN_POS.y - 150, 130, 108),
    aabbFromCenter(BIKER_TAMBAYAN_POS.x + 125, BIKER_TAMBAYAN_POS.y - 150, 130, 108),
    aabbFromCenter(BIKER_TAMBAYAN_POS.x, BIKER_TAMBAYAN_POS.y + 170, 180, 74),
    // Philippine Animal Crossing Barangay (Welcome Archway pillars, 4 Bahay Kubos, Sorbetes Cart, Papag, Banderita poles & Blossom/Banana trees)
    ...buildFilipinoAcnhHitboxes(),
  ];

  for (const desk of desks) {
    hitboxes.push(aabbFromRect(desk.x + 2, desk.y + 2, desk.w - 4, desk.h - 4));
  }
  return hitboxes;
}

/** Pre-baked uniform spatial hash grid (140px cells -> O(1) broadphase collision checks across 8400x5800!). */
export function buildWorldHitboxGrid(desks: readonly WorldDeskSlot[]): SpatialHitboxGrid {
  return new SpatialHitboxGrid(
    buildWorldHitboxes(desks),
    { minX: WORLD_MIN_X, maxX: WORLD_MAX_X, minY: WORLD_MIN_Y, maxY: WORLD_MAX_Y },
    140,
  );
}

/** @deprecated Kept for compatibility; prefer `buildWorldHitboxGrid` for O(1) spatial queries. */
export function buildStaticColliders(desks: readonly WorldDeskSlot[]): WorldHitbox[] {
  return buildWorldHitboxes(desks);
}

export function resolveAvatarMovement(
  x: number,
  y: number,
  dx: number,
  dy: number,
  colliders: readonly WorldRect[] | readonly WorldHitbox[] | SpatialHitboxGrid,
): { x: number; y: number } {
  if (colliders instanceof SpatialHitboxGrid) {
    return colliders.resolveCircleMove(
      x,
      y,
      dx,
      dy,
      AVATAR_RADIUS,
      OUTDOOR_WORLD_BOUNDS,
    );
  }
  const hitboxes: WorldHitbox[] =
    colliders.length > 0 && "kind" in colliders[0]!
      ? (colliders as WorldHitbox[])
      : (colliders as readonly WorldRect[]).map((r) => aabbFromRect(r.x, r.y, r.w, r.h));
  return resolveCircleHitboxes(
    x,
    y,
    dx,
    dy,
    AVATAR_RADIUS,
    hitboxes,
    OUTDOOR_WORLD_BOUNDS,
  );
}
