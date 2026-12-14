import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  resolveCircleHitboxes,
  SpatialHitboxGrid,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import type { WorldDeskSlot, WorldRect } from "@/lib/world/types";
import {
  AVATAR_RADIUS,
  BASKETBALL_COURT_POS,
  BASKETBALL_HOOP_POS,
  CAMPFIRE_POS,
  CAMPFIRE_SEAT,
  JEEPNEY_TERMINAL_POS,
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  OUTDOOR_WORLD_BOUNDS,
  POSTE_COORDS,
  SHOP_CENTERS,
  SHOP_INTERIOR_BOUNDS,
  SHOP_INTERIOR_WORLD_BOUNDS,
  STUDIO_OX,
  STUDIO_OY,
  toInteriorWorldBounds,
  TRAFFIC_SIGN_SPECS,
  TRAFFIC_SIGNAL_COORDS,
  WISHING_POND_POS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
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

  const hitboxes: WorldHitbox[] = [
    // OJT Studio Cottage exterior walls & wide central south doorway (x: 1500..1700)
    aabbFromRect(OFFICE_LEFT - 12, OFFICE_TOP - 16, OFFICE_RIGHT - OFFICE_LEFT + 24, 18),
    aabbFromRect(OFFICE_LEFT - 14, OFFICE_TOP, 18, OFFICE_BOTTOM - OFFICE_TOP),
    aabbFromRect(OFFICE_RIGHT - 2, OFFICE_TOP, 16, OFFICE_BOTTOM - OFFICE_TOP),
    aabbFromRect(OFFICE_LEFT, OFFICE_BOTTOM - 6, 420, 16),
    aabbFromRect(1000 + ox, OFFICE_BOTTOM - 6, OFFICE_RIGHT - (1000 + ox), 16),
    // Interior studio furniture (Server Room, Bookshelf, L-Shaped Pantry, Print Credenza, Break Lounge, Plants, Umbrella Stand)
    aabbFromRect(1224 + ox, 114 + oy, 190, 148),
    aabbFromRect(384 + ox, 342 + oy, 26, 64),
    aabbFromRect(384 + ox, 476 + oy, 60, 112),
    aabbFromRect(444 + ox, 530 + oy, 156, 58),
    aabbFromRect(1354 + ox, 304 + oy, 58, 92),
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
    // Central Grand Plaza Benches, Town Signpost, Circular Wishing Pond & Campfire Pit/Stumps/Log Bench
    aabbFromCenter(WISHING_POND_POS.x - 185, WISHING_POND_POS.y, 24, 72),
    aabbFromCenter(WISHING_POND_POS.x + 185, WISHING_POND_POS.y, 24, 72),
    circleHitbox(1406, 1012, 12),
    circleHitbox(WISHING_POND_POS.x, WISHING_POND_POS.y, 74),
    circleHitbox(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 35),
    aabbFromCenter(CAMPFIRE_SEAT.x, CAMPFIRE_SEAT.y, 76, 18),
    circleHitbox(CAMPFIRE_POS.x - 62, CAMPFIRE_POS.y - 14, 14),
    circleHitbox(CAMPFIRE_POS.x + 62, CAMPFIRE_POS.y - 14, 14),
    // 12 Ornate Vintage Street Lamps along Grand Plaza & North/South Verges
    circleHitbox(640, 774, 9),
    circleHitbox(1120, 774, 9),
    circleHitbox(1400, 774, 9),
    circleHitbox(1800, 774, 9),
    circleHitbox(2080, 774, 9),
    circleHitbox(2560, 774, 9),
    circleHitbox(640, 1660, 9),
    circleHitbox(1340, 1660, 9),
    circleHitbox(1440, 1660, 9),
    circleHitbox(1760, 1660, 9),
    circleHitbox(1860, 1660, 9),
    circleHitbox(2560, 1660, 9),
    // 4 Cycling Traffic Signal Poles, 12 LTO Road Signs & 12 Meralco Utility Poles ("Poste")
    ...TRAFFIC_SIGNAL_COORDS.map((s) => circleHitbox(s.x, s.y, 8)),
    ...TRAFFIC_SIGN_SPECS.map((s) => circleHitbox(s.x, s.y, 6)),
    ...POSTE_COORDS.map((p) => circleHitbox(p.x, p.y, 7)),
    // West-Center Block: Bayan Commuter Waiting Shed & Dispatch Island Board
    aabbFromCenter(JEEPNEY_TERMINAL_POS.x, 1088, 120, 46),
    aabbFromCenter(JEEPNEY_TERMINAL_POS.x, 1235, 124, 54),
    // East-Center Block: Half-Court Basketball Hoop Stanchion & Spectator Bleacher Bench
    aabbFromCenter(BASKETBALL_HOOP_POS.x, BASKETBALL_HOOP_POS.y, 22, 16),
    aabbFromCenter(BASKETBALL_COURT_POS.x, BASKETBALL_COURT_POS.y + 180, 92, 20),
    // NW Staff Parking (Parked Compact Sedan + Municipal Power Transformer) & NE 24/7 Guardhouse
    aabbFromRect(752, 548, 76, 94),
    aabbFromRect(765, 490, 50, 28),
    aabbFromCenter(2500, 595, 68, 68),
    // South Seaside Waterfront Boardwalk Viewing Benches & Coastal Telescopes (south of South Ring Hwy!)
    aabbFromCenter(500, 2046, 68, 20),
    aabbFromCenter(1100, 2046, 68, 20),
    aabbFromCenter(2100, 2046, 68, 20),
    aabbFromCenter(2700, 2046, 68, 20),
    circleHitbox(800, 2048, 10),
    circleHitbox(2400, 2048, 10),
    // Moby Gym (exact pad + Dumbbell Rack + Pull-Up Rig + Bushes)
    aabbFromCenter(gym.x, gym.y, 244, 196),
    aabbFromCenter(gym.x - 73, gym.y + 110, 52, 22),
    aabbFromCenter(gym.x + 78, gym.y + 110, 48, 14),
    circleHitbox(gym.x - 122, gym.y + 76, 18),
    circleHitbox(gym.x + 122, gym.y + 76, 18),
    // Seven Evelyn (exact pad + Yellow Bench + Giant Big Gulp + Bollards + Bush)
    aabbFromCenter(sev.x, sev.y, 244, 196),
    aabbFromCenter(sev.x - 62, sev.y + 110, 72, 22),
    circleHitbox(sev.x + 74, sev.y + 108, 14),
    circleHitbox(sev.x - 29, sev.y + 115, 6),
    circleHitbox(sev.x + 29, sev.y + 115, 6),
    circleHitbox(sev.x + 122, sev.y + 76, 18),
    // Jabili (exact stone base + Bee Mascot + Patio Tables + Trash Bin + Pylon + Drive-Thru + Bush)
    aabbFromCenter(jab.x, jab.y, 264, 208),
    circleHitbox(jab.x - 54, jab.y + 118, 22),
    circleHitbox(jab.x - 106, jab.y + 130, 26),
    circleHitbox(jab.x + 94, jab.y + 130, 26),
    aabbFromCenter(jab.x + 50, jab.y + 107, 24, 20),
    aabbFromCenter(jab.x + 142, jab.y + 88, 32, 32),
    circleHitbox(jab.x - 168, jab.y - 50, 8),
    aabbFromCenter(jab.x - 156, jab.y + 38, 52, 16),
    circleHitbox(jab.x - 138, jab.y + 72, 18),
    // Starsbak (exact deck + Patio Tables + Chalkboard + Cedar Planters + Mint Bike + Bushes)
    aabbFromCenter(sb.x, sb.y, 268, 212),
    circleHitbox(sb.x - 102, sb.y + 130, 26),
    circleHitbox(sb.x + 102, sb.y + 130, 26),
    aabbFromCenter(sb.x + 43, sb.y + 117, 24, 16),
    aabbFromCenter(sb.x - 50, sb.y + 101, 34, 18),
    aabbFromCenter(sb.x + 69, sb.y + 101, 34, 18),
    aabbFromCenter(sb.x - 146, sb.y + 22, 22, 54),
    circleHitbox(sb.x - 136, sb.y + 72, 18),
    circleHitbox(sb.x + 136, sb.y + 72, 18),
  ];

  for (const desk of desks) {
    hitboxes.push(aabbFromRect(desk.x + 2, desk.y + 2, desk.w - 4, desk.h - 4));
  }
  return hitboxes;
}

/** Pre-baked uniform spatial hash grid (128px cells -> O(1) broadphase collision checks!). */
export function buildWorldHitboxGrid(desks: readonly WorldDeskSlot[]): SpatialHitboxGrid {
  return new SpatialHitboxGrid(
    buildWorldHitboxes(desks),
    { minX: 0, maxX: WORLD_WIDTH, minY: 0, maxY: WORLD_HEIGHT },
    128,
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
