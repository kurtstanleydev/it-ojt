import {
  BASKETBALL_COURT_POS,
  BIKER_TAMBAYAN_POS,
  DRIFT_ARENA_POS,
  EXPRESS_LANES,
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  PETRO_STATION_POS,
  PLAYROOM_BOTTOM,
  PLAYROOM_LEFT,
  PLAYROOM_RIGHT,
  PLAYROOM_TOP,
  ROAD_LANES,
  STUDIO_OX,
  STUDIO_OY,
} from "@/lib/world/layout";
import type { WorldShopZoneId } from "@/lib/world/types";

export type WorldSurfaceKind = "grass" | "asphalt" | "cobble" | "wood" | "sand" | "tile";

function inBox(x: number, y: number, x1: number, y1: number, x2: number, y2: number): boolean {
  return x >= x1 && x <= x2 && y >= y1 && y <= y2;
}

/**
 * Pure O(1) ground surface classifier mapped 1:1 from layout anchors.
 * Zero allocations; drives surface-aware procedural footsteps & splash audio.
 */
export function detectWorldSurface(
  wx: number,
  wy: number,
  activeShopId?: WorldShopZoneId | null,
): WorldSurfaceKind {
  if (activeShopId) {
    return activeShopId === "starsbak" || activeShopId === "gym" ? "wood" : "tile";
  }

  // OJT Studio hardwood interior, East Playroom wing & wooden front porch
  if (
    inBox(wx, wy, OFFICE_LEFT, OFFICE_TOP, OFFICE_RIGHT, OFFICE_BOTTOM) ||
    inBox(wx, wy, PLAYROOM_LEFT, PLAYROOM_TOP, PLAYROOM_RIGHT, PLAYROOM_BOTTOM) ||
    inBox(wx, wy, 750 + STUDIO_OX, 594 + STUDIO_OY, 1050 + STUDIO_OX, 668 + STUDIO_OY)
  ) {
    return "wood";
  }

  // Inner 2-lane city boulevards & connectors
  const onInnerRoad =
    inBox(wx, wy, ROAD_LANES.westPerimLeft, ROAD_LANES.northRingTop, ROAD_LANES.eastPerimRight, ROAD_LANES.northRingBottom) ||
    inBox(wx, wy, ROAD_LANES.westPerimLeft, ROAD_LANES.southRingTop, ROAD_LANES.eastPerimRight, ROAD_LANES.southRingBottom) ||
    inBox(wx, wy, ROAD_LANES.westPerimLeft, ROAD_LANES.northRingBottom, ROAD_LANES.westPerimRight, ROAD_LANES.southRingTop) ||
    inBox(wx, wy, ROAD_LANES.eastPerimLeft, ROAD_LANES.northRingBottom, ROAD_LANES.eastPerimRight, ROAD_LANES.southRingTop) ||
    inBox(wx, wy, ROAD_LANES.westInnerLeft, ROAD_LANES.northRingBottom, ROAD_LANES.westInnerRight, ROAD_LANES.southRingTop) ||
    inBox(wx, wy, ROAD_LANES.eastInnerLeft, ROAD_LANES.northRingBottom, ROAD_LANES.eastInnerRight, ROAD_LANES.southRingTop);

  // Outer Coastal Expressway, Drift Arena, Biker Tambayan & Petro-OJT apron
  const onExpressRoad =
    inBox(wx, wy, EXPRESS_LANES.westLeft, EXPRESS_LANES.northTop, EXPRESS_LANES.eastRight, EXPRESS_LANES.northBottom) ||
    inBox(wx, wy, EXPRESS_LANES.westLeft, EXPRESS_LANES.southTop, EXPRESS_LANES.eastRight, EXPRESS_LANES.southBottom) ||
    inBox(wx, wy, EXPRESS_LANES.westLeft, EXPRESS_LANES.northBottom, EXPRESS_LANES.westRight, EXPRESS_LANES.southTop) ||
    inBox(wx, wy, EXPRESS_LANES.eastLeft, EXPRESS_LANES.northBottom, EXPRESS_LANES.eastRight, EXPRESS_LANES.southTop) ||
    inBox(wx, wy, DRIFT_ARENA_POS.x - 420, DRIFT_ARENA_POS.y - 340, DRIFT_ARENA_POS.x + 420, DRIFT_ARENA_POS.y + 340) ||
    inBox(wx, wy, BIKER_TAMBAYAN_POS.x - 310, BIKER_TAMBAYAN_POS.y - 125, BIKER_TAMBAYAN_POS.x + 310, BIKER_TAMBAYAN_POS.y + 155) ||
    inBox(wx, wy, PETRO_STATION_POS.x - 280, EXPRESS_LANES.northBottom, PETRO_STATION_POS.x + 280, PETRO_STATION_POS.y + 115);

  if (onInnerRoad || onExpressRoad) return "asphalt";

  // Wishing Plaza, Bayan Terminal pad, Basketball court, and urban cobblestone sidewalks
  if (
    inBox(wx, wy, 1375, ROAD_LANES.northRingBottom, 1825, 1825) ||
    inBox(wx, wy, 940, 1320, 1320, 2200) ||
    inBox(wx, wy, BASKETBALL_COURT_POS.x - 190, BASKETBALL_COURT_POS.y - 240, BASKETBALL_COURT_POS.x + 190, BASKETBALL_COURT_POS.y + 300) ||
    inBox(wx, wy, -460, 864, 3660, ROAD_LANES.northRingTop) ||
    inBox(wx, wy, -200, ROAD_LANES.northRingBottom, 3400, 1236) ||
    inBox(wx, wy, -200, 2324, 3400, ROAD_LANES.southRingTop) ||
    inBox(wx, wy, -460, ROAD_LANES.southRingBottom, 3660, 2696) ||
    inBox(wx, wy, 1480, 716, 1720, ROAD_LANES.northRingTop)
  ) {
    return "cobble";
  }

  // Coastal perimeter beaches
  if (wx < -2260 || wx > 5460 || wy < -1200 || wy > 3920) {
    return "sand";
  }

  return "grass";
}

interface SurfaceAcousticSpec {
  readonly noiseHz: number;
  readonly noiseQ: number;
  readonly noiseAmp: number;
  readonly noiseDur: number;
  readonly toneHz: number | null;
  readonly toneAmp: number;
  readonly toneDur: number;
}

const SURFACE_SPECS: Record<WorldSurfaceKind, SurfaceAcousticSpec> = {
  grass: { noiseHz: 680, noiseQ: 0.9, noiseAmp: 0.024, noiseDur: 0.055, toneHz: null, toneAmp: 0, toneDur: 0 },
  asphalt: { noiseHz: 1420, noiseQ: 1.5, noiseAmp: 0.022, noiseDur: 0.036, toneHz: 195, toneAmp: 0.018, toneDur: 0.032 },
  cobble: { noiseHz: 1680, noiseQ: 1.7, noiseAmp: 0.024, noiseDur: 0.034, toneHz: 245, toneAmp: 0.019, toneDur: 0.03 },
  wood: { noiseHz: 940, noiseQ: 1.4, noiseAmp: 0.018, noiseDur: 0.04, toneHz: 295, toneAmp: 0.026, toneDur: 0.048 },
  sand: { noiseHz: 2250, noiseQ: 0.75, noiseAmp: 0.026, noiseDur: 0.072, toneHz: null, toneAmp: 0, toneDur: 0 },
  tile: { noiseHz: 2150, noiseQ: 2.2, noiseAmp: 0.02, noiseDur: 0.028, toneHz: 360, toneAmp: 0.016, toneDur: 0.026 },
};

/**
 * Synthesizes a subtle, organic procedural footstep tailored to ground surface + sprint + wetness.
 * Safe no-op if AudioContext is not yet running (never triggers browser autoplay warnings).
 */
export function playSurfaceFootstepAudio(
  ctx: AudioContext,
  noise: AudioBuffer,
  surface: WorldSurfaceKind,
  sprinting: boolean,
  wetness: number,
  stepParity: number,
): void {
  if (ctx.state !== "running") return;
  const spec = SURFACE_SPECS[surface];
  const now = ctx.currentTime;
  const sprintMult = sprinting ? 1.32 : 1.0;
  const pitchVar = stepParity % 2 === 0 ? 1.03 : 0.96;

  // Filtered scuff / impact noise
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(spec.noiseHz * pitchVar * (sprinting ? 1.12 : 1), now);
  filter.Q.setValueAtTime(spec.noiseQ, now);

  const g = ctx.createGain();
  const amp = spec.noiseAmp * sprintMult;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(amp, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + spec.noiseDur);

  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(now, (stepParity * 0.13) % 1.2);
  src.stop(now + spec.noiseDur + 0.015);

  // Subtle sole resonance knock for hard surfaces (wood, asphalt, cobble, tile)
  if (spec.toneHz !== null) {
    const osc = ctx.createOscillator();
    const tg = ctx.createGain();
    osc.type = surface === "wood" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(spec.toneHz * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(spec.toneHz * 0.52, now + spec.toneDur);
    tg.gain.setValueAtTime(spec.toneAmp * sprintMult, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + spec.toneDur);
    osc.connect(tg);
    tg.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + spec.toneDur + 0.012);
  }

  // Wet puddle splash harmonic when walking on rain-soaked outdoor surfaces
  if (wetness > 0.25 && (surface === "asphalt" || surface === "cobble" || surface === "grass")) {
    const wSrc = ctx.createBufferSource();
    wSrc.buffer = noise;
    const wf = ctx.createBiquadFilter();
    wf.type = "highpass";
    wf.frequency.setValueAtTime(2600, now);
    const wg = ctx.createGain();
    const wAmp = 0.018 * wetness * sprintMult;
    wg.gain.setValueAtTime(wAmp, now + 0.004);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    wSrc.connect(wf);
    wf.connect(wg);
    wg.connect(ctx.destination);
    wSrc.start(now + 0.004, (stepParity * 0.27) % 1.1);
    wSrc.stop(now + 0.078);
  }
}
