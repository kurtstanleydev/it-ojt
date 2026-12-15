/**
 * Pure data anchors for outdoor city lighting, traffic signals, LTO/DPWH road signs,
 * and expressway lamps. Shared 1:1 across 3D builders (`street-poste.ts`,
 * `street-details.ts`, `street-traffic-signs.ts`, `outer-expansion.ts`) and
 * `layout-colliders.ts` — zero runtime Three.js or builder imports.
 */

/** 12 Philippine concrete utility poles ("poste") lining the North & South Ring Blvd verges. */
export const POSTE_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirZ: -1 | 1;
  readonly hasTransformer?: boolean;
}> = [
  { x: 145, y: 888, armDirZ: 1, hasTransformer: true },
  { x: 560, y: 888, armDirZ: 1 },
  { x: 1260, y: 888, armDirZ: 1 },
  { x: 1940, y: 888, armDirZ: 1, hasTransformer: true },
  { x: 2640, y: 888, armDirZ: 1 },
  { x: 3055, y: 888, armDirZ: 1 },
  { x: 145, y: 2672, armDirZ: -1 },
  { x: 560, y: 2672, armDirZ: -1, hasTransformer: true },
  { x: 1260, y: 2672, armDirZ: -1 },
  { x: 1940, y: 2672, armDirZ: -1 },
  { x: 2640, y: 2672, armDirZ: -1, hasTransformer: true },
  { x: 3055, y: 2672, armDirZ: -1 },
];

/**
 * 12 Ornate Vintage Cast-Iron Park Lanterns symmetrically framing pedestrian zones:
 * Studio entry walk, North Blvd south promenade, Campfire park entry & South Blvd north promenade.
 */
export const VINTAGE_LAMP_COORDS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  // Framing OJT Studio Front Entry Promenade
  { x: 1446, y: 768 },
  { x: 1754, y: 768 },
  // North City Blvd South Sidewalk (pedestrian side opposite Meralco postes)
  { x: 400, y: 1212 },
  { x: 1130, y: 1212 },
  { x: 2070, y: 1212 },
  { x: 2800, y: 1212 },
  // Central Park Campfire North Entry Promenade
  { x: 1486, y: 1848 },
  { x: 1714, y: 1848 },
  // South City Blvd North Sidewalk (evenly spaced across all 4 downtown blocks)
  { x: 420, y: 2348 },
  { x: 1350, y: 2348 },
  { x: 1850, y: 2348 },
  { x: 2780, y: 2348 },
];

/** 4 synchronized intersection traffic light poles at the major 4-way boulevard junctions. */
export const TRAFFIC_SIGNAL_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirX: -1 | 1;
  readonly armDirZ: -1 | 1;
}> = [
  { x: 924, y: 892, armDirX: -1, armDirZ: 1 },
  { x: 2276, y: 892, armDirX: 1, armDirZ: 1 },
  { x: 924, y: 2668, armDirX: -1, armDirZ: -1 },
  { x: 2276, y: 2668, armDirX: 1, armDirZ: -1 },
];

export type RoadSignKind =
  | "stop"
  | "ped-xing"
  | "speed-30"
  | "keep-right"
  | "puj-loading"
  | "mc-lane"
  | "no-parking";

/** 12 Authentic Philippine LTO/DPWH roadside traffic signs placed on sidewalks outside road lanes. */
export const TRAFFIC_SIGN_SPECS: ReadonlyArray<{
  readonly kind: RoadSignKind;
  readonly x: number;
  readonly y: number;
  readonly rotY: number;
}> = [
  { kind: "ped-xing", x: 1476, y: 888, rotY: 0 },
  { kind: "ped-xing", x: 1724, y: 1212, rotY: Math.PI },
  { kind: "speed-30", x: 500, y: 1210, rotY: Math.PI / 2 },
  { kind: "keep-right", x: 2820, y: 888, rotY: -Math.PI / 2 },
  { kind: "mc-lane", x: 1950, y: 1210, rotY: Math.PI / 2 },
  { kind: "mc-lane", x: 1440, y: 2670, rotY: -Math.PI / 2 },
  { kind: "puj-loading", x: 1040, y: 2348, rotY: 0 },
  { kind: "puj-loading", x: 1364, y: 888, rotY: 0 },
  { kind: "stop", x: -168, y: 1212, rotY: Math.PI },
  { kind: "stop", x: 3368, y: 2348, rotY: 0 },
  { kind: "no-parking", x: 540, y: 2348, rotY: 0 },
  { kind: "ped-xing", x: 2780, y: 2670, rotY: Math.PI },
];

/** Outer Coastal Expressway solar lamp & utility pole anchors (1:1 shared with colliders). */
export const OUTER_LAMP_COORDS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: -1680, y: -1100 },
  { x: -880, y: -1100 },
  { x: -80, y: -1100 },
  { x: 760, y: -1100 },
  { x: 2440, y: -1100 },
  { x: 3280, y: -1100 },
  { x: 4080, y: -1100 },
  { x: 4880, y: -1100 },
  { x: -1680, y: 3880 },
  { x: -880, y: 3880 },
  { x: -80, y: 3880 },
  { x: 760, y: 3880 },
  { x: 2440, y: 3880 },
  { x: 3280, y: 3880 },
  { x: 4080, y: 3880 },
  { x: 4880, y: 3880 },
  { x: -2160, y: 180 },
  { x: -2160, y: 1780 },
  { x: -2160, y: 3080 },
  { x: 5360, y: 180 },
  { x: 5360, y: 1780 },
  { x: 5360, y: 3080 },
];
