import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import {
  PLAYROOM_BOTTOM,
  PLAYROOM_LEFT,
  PLAYROOM_RIGHT,
  PLAYROOM_TOP,
  STUDIO_OX,
  STUDIO_OY,
  TTT_TABLE_POS,
  UNO_TABLE_POS,
} from "@/lib/world/layout/layout-anchors";

/** Open East Studio archway span connecting the OJT Studio and Playroom Wing. */
export const PLAYROOM_ARCH_NORTH_Y = 330;
export const PLAYROOM_ARCH_SOUTH_Y = 480;

/** Perimeter wall dimensions in world pixels (1m = 40px at SCALE_3D = 0.025). */
export const PLAYROOM_NORTH_WALL_DEPTH = 12;
export const PLAYROOM_EAST_WALL_THICKNESS = 12;
export const PLAYROOM_SOUTH_RAIL_DEPTH = 10;

/** 1:1 UNO round table & 4 diagonal stool anchors (verified clear of interact points with AVATAR_RADIUS = 15). */
export const PLAYROOM_UNO_TABLE_RADIUS = 40;
export const PLAYROOM_UNO_STOOL_OFFSET = 51;
export const PLAYROOM_UNO_STOOL_RADIUS = 10;
export const PLAYROOM_UNO_STOOL_ANGLES: readonly number[] = [
  Math.PI / 4,
  (3 * Math.PI) / 4,
  (5 * Math.PI) / 4,
  (7 * Math.PI) / 4,
];

/** 1:1 Tic-Tac-Toe table & opposing North/South lounge chairs (keeps West archway approach snag-free). */
export const PLAYROOM_TTT_TABLE_SIZE = 58;
export const PLAYROOM_TTT_CHAIR_OFFSET_X = 42;
export const PLAYROOM_TTT_CHAIR_OFFSET_Y = 41;
export const PLAYROOM_TTT_CHAIR_SIZE = { w: 21, h: 20 } as const;

/** 1:1 East Playroom Arcade Cabinet & Beanbag anchors. */
export const PLAYROOM_ARCADE_POS = {
  x: PLAYROOM_RIGHT - 24,
  y: PLAYROOM_TOP + 50,
} as const;
export const PLAYROOM_ARCADE_SIZE = { w: 30, h: 33 } as const;

export const PLAYROOM_BEANBAG_POS = {
  x: PLAYROOM_RIGHT - 28,
  y: PLAYROOM_BOTTOM - 36,
} as const;
export const PLAYROOM_BEANBAG_RADIUS = 19;

/** Relocated Studio IT Print & Supply Credenza tucked north of the Playroom archway. */
export const STUDIO_CREDENZA_RECT = {
  x: 1484 + STUDIO_OX,
  y: 206 + STUDIO_OY,
  w: 58,
  h: 46,
} as const;

/**
 * Exact 1:1 collision hitboxes for the Playroom Wing perimeter walls, UNO table + 4 stools,
 * Tic-Tac-Toe table + 2 North/South chairs, arcade cabinet, beanbag, and relocated Studio credenza.
 */
export function buildPlayroomHitboxes(): WorldHitbox[] {
  const playroomSpanX = PLAYROOM_RIGHT - PLAYROOM_LEFT + PLAYROOM_EAST_WALL_THICKNESS;
  const playroomSpanY = PLAYROOM_BOTTOM - PLAYROOM_TOP;

  const hitboxes: WorldHitbox[] = [
    // North Playroom wall (visual center at PLAYROOM_TOP - 6, depth 12px)
    aabbFromRect(
      PLAYROOM_LEFT,
      PLAYROOM_TOP - PLAYROOM_NORTH_WALL_DEPTH,
      playroomSpanX,
      PLAYROOM_NORTH_WALL_DEPTH,
    ),
    // East Playroom wall (visual center at PLAYROOM_RIGHT + 6, width 12px)
    aabbFromRect(
      PLAYROOM_RIGHT,
      PLAYROOM_TOP - PLAYROOM_NORTH_WALL_DEPTH,
      PLAYROOM_EAST_WALL_THICKNESS,
      playroomSpanY + PLAYROOM_NORTH_WALL_DEPTH * 2,
    ),
    // South Playroom low rail (visual center at PLAYROOM_BOTTOM + 4, depth 10px)
    aabbFromRect(
      PLAYROOM_LEFT,
      PLAYROOM_BOTTOM - 1,
      playroomSpanX,
      PLAYROOM_SOUTH_RAIL_DEPTH,
    ),
    // UNO round table + 4 diagonal stools
    circleHitbox(UNO_TABLE_POS.x, UNO_TABLE_POS.y, PLAYROOM_UNO_TABLE_RADIUS),
    ...PLAYROOM_UNO_STOOL_ANGLES.map((angle) =>
      circleHitbox(
        UNO_TABLE_POS.x + Math.cos(angle) * PLAYROOM_UNO_STOOL_OFFSET,
        UNO_TABLE_POS.y + Math.sin(angle) * PLAYROOM_UNO_STOOL_OFFSET,
        PLAYROOM_UNO_STOOL_RADIUS,
      ),
    ),
    // Tic-Tac-Toe square table + 2 opposing North/South chairs
    aabbFromCenter(
      TTT_TABLE_POS.x,
      TTT_TABLE_POS.y,
      PLAYROOM_TTT_TABLE_SIZE,
      PLAYROOM_TTT_TABLE_SIZE,
    ),
    aabbFromCenter(
      TTT_TABLE_POS.x,
      TTT_TABLE_POS.y - PLAYROOM_TTT_CHAIR_OFFSET_Y,
      PLAYROOM_TTT_CHAIR_SIZE.w,
      PLAYROOM_TTT_CHAIR_SIZE.h,
    ),
    aabbFromCenter(
      TTT_TABLE_POS.x,
      TTT_TABLE_POS.y + PLAYROOM_TTT_CHAIR_OFFSET_Y,
      PLAYROOM_TTT_CHAIR_SIZE.w,
      PLAYROOM_TTT_CHAIR_SIZE.h,
    ),
    // Retro Arcade Cabinet & Gaming Beanbag
    aabbFromCenter(
      PLAYROOM_ARCADE_POS.x,
      PLAYROOM_ARCADE_POS.y,
      PLAYROOM_ARCADE_SIZE.w,
      PLAYROOM_ARCADE_SIZE.h,
    ),
    circleHitbox(
      PLAYROOM_BEANBAG_POS.x,
      PLAYROOM_BEANBAG_POS.y,
      PLAYROOM_BEANBAG_RADIUS,
    ),
    // Relocated Studio IT Print & Supply Credenza
    aabbFromRect(
      STUDIO_CREDENZA_RECT.x,
      STUDIO_CREDENZA_RECT.y,
      STUDIO_CREDENZA_RECT.w,
      STUDIO_CREDENZA_RECT.h,
    ),
  ];

  return hitboxes;
}
