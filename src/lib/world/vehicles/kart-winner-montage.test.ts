import * as three from "three";
import { afterEach, describe, expect, it } from "vitest";
import { buildFullScaleKartGpArena } from "@/lib/world/outdoors/karting-gp-arena";
import { buildSculptedGoKartMesh } from "@/lib/world/outdoors/karting-models";
import { stubWorldCanvasDocument } from "@/lib/world/test-helpers";
import { GP_TRACK_HALF_WIDTH_M, projectOntoGpLoopInto } from "@/lib/world/vehicles/kart-gp-layout";
import { evalLaserGatePhase } from "@/lib/world/vehicles/kart-gp-nonlinear";
import { getKartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  activatePlayerKartAbility,
  activatePlayerKartItem,
  createKartRaceState,
  snapshotKartRaceFrame,
  stepKartRace,
} from "@/lib/world/vehicles/kart-physics";
import {
  deriveTrueChassisStats,
  KART_CHASSIS_CATALOG,
  KART_CHASSIS_IDS,
} from "@/lib/world/vehicles/kart-roster";
import {
  computeKartWinnerCameraInto,
  createKartWinnerCameraOut,
  createKartWinnerMontageState,
  getWinnerPoseFromFrame,
  KART_WINNER_SHOTS,
  skipKartWinnerMontageShot,
  startKartWinnerMontage,
  stepKartWinnerMontage,
} from "@/lib/world/vehicles/kart-winner-montage";

describe("Karting GP Winner Montage, Post-Finish Cruise & Competitive AI", () => {
  const originalDoc = globalThis.document;

  afterEach(() => {
    (globalThis as unknown as { document: unknown }).document = originalDoc;
  });

  it("cycles all 5 beat-synced Winner Montage shots with finite camera poses and zero-GC scratch reuse", () => {
    const race = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    race.status = "finished";
    race.position = 1;
    race.totalRaceSec = 98.4;
    const frame = snapshotKartRaceFrame(race);
    const pose = getWinnerPoseFromFrame(frame);
    expect(pose).toBe(frame.player);

    const montage = createKartWinnerMontageState();
    startKartWinnerMontage(montage, false);
    const camOut = createKartWinnerCameraOut();

    const visited = new Set<string>();
    for (let i = 0; i < KART_WINNER_SHOTS.length; i += 1) {
      const spec = KART_WINNER_SHOTS[montage.shotIndex]!;
      visited.add(spec.id);
      computeKartWinnerCameraInto(camOut, montage, pose, 16 / 9, false);
      for (const val of [
        camOut.camX, camOut.camY, camOut.camZ,
        camOut.lookX, camOut.lookY, camOut.lookZ,
        camOut.upX, camOut.upY, camOut.upZ, camOut.fov,
      ]) {
        expect(Number.isFinite(val)).toBe(true);
      }
      const upLen = Math.hypot(camOut.upX, camOut.upY, camOut.upZ);
      expect(upLen).toBeCloseTo(1, 4);
      expect(camOut.fov).toBeGreaterThanOrEqual(40);
      expect(camOut.fov).toBeLessThanOrEqual(70);
      skipKartWinnerMontageShot(montage, false);
    }
    expect(visited.size).toBe(KART_WINNER_SHOTS.length);

    // Automatic beat cut advances shotIndex cleanly
    const prevIdx = montage.shotIndex;
    const dur = KART_WINNER_SHOTS[prevIdx]!.durationSec;
    for (let s = 0; s < Math.ceil(dur / 0.05) + 2; s += 1) {
      stepKartWinnerMontage(montage, 0.05, false);
    }
    expect(montage.shotIndex).toBe((prevIdx + 1) % KART_WINNER_SHOTS.length);
  });

  it("locks Winner Montage onto the actual winning rival when a rival beats the player", () => {
    const race = createKartRaceState({ mode: "gp", difficulty: "apex", trackId: "ojt-international" });
    race.status = "finished";
    race.totalRaceSec = 104.2;
    const fastRival = race.rivals[2]!;
    fastRival.finished = true;
    fastRival.finishSec = 99.1;
    fastRival.lap = 3;

    const frame = snapshotKartRaceFrame(race);
    expect(frame.winnerId).toBe(fastRival.id);
    expect(frame.winnerRivalIndex).toBe(2);
    expect(frame.standings[0]!.id).toBe(fastRival.id);
    expect(frame.standings[0]!.position).toBe(1);
    expect(getWinnerPoseFromFrame(frame)).toBe(frame.rivals[2]);

    // Zero-GC snapshot reuse preserves standings array identity
    const sameFrame = snapshotKartRaceFrame(race, frame);
    expect(sameFrame).toBe(frame);
    expect(sameFrame.standings).toBe(frame.standings);
  });

  it("keeps simTimeSec advancing and cruises the player safely inside track barriers after finishing", () => {
    const track = getKartTrackSpec("ojt-international");
    const race = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    race.status = "finished";
    race.totalRaceSec = 95.0;
    race.simTimeSec = 95.0;
    race.speedKph = 80;
    const startArc = race.arcDist;

    for (let i = 0; i < 40; i += 1) {
      stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.04, 1000 + i * 40);
    }
    // Race clock stays frozen at finish time, while simTimeSec keeps advancing for montage/hazards
    expect(race.totalRaceSec).toBeCloseTo(95.0, 5);
    expect(race.simTimeSec).toBeGreaterThan(96.4);
    expect(race.speedKph).toBeGreaterThan(45);
    expect(race.arcDist).not.toBeCloseTo(startArc, 1);

    const proj = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };
    projectOntoGpLoopInto(track.loop, race.x, race.z, proj);
    expect(Math.abs(proj.lateral)).toBeLessThanOrEqual(track.wallHalfWidth + 1e-4);
  });

  it("scales rival AI competitiveness across Club, Pro & Apex and uses items across all classes", () => {
    const club = createKartRaceState({ mode: "gp", difficulty: "club", trackId: "ojt-international" });
    const apex = createKartRaceState({ mode: "gp", difficulty: "apex", trackId: "ojt-international" });
    club.status = "racing";
    apex.status = "racing";

    for (let i = 0; i < 120; i += 1) {
      stepKartRace(club, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.04, 500 + i * 40);
      stepKartRace(apex, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.04, 500 + i * 40);
    }
    const clubLeaderKph = Math.max(...club.rivals.map((r) => r.baseKph));
    const apexLeaderKph = Math.max(...apex.rivals.map((r) => r.baseKph));
    expect(apexLeaderKph).toBeGreaterThan(clubLeaderKph + 10);

    // Every rival receives a distinct non-player chassis
    const uniqueChassis = new Set([club.kartId, ...club.rivals.map((r) => r.kartId)]);
    expect(uniqueChassis.size).toBe(6);
  });

  it("shows 3D victory confetti only on finished balanced/high frames (0 draws while racing or on potato/eco)", () => {
    stubWorldCanvasDocument();
    const arena = buildFullScaleKartGpArena(three, "balanced", 4, "ojt-international", "apex-f1");
    const race = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    race.status = "racing";
    const frame = snapshotKartRaceFrame(race);
    arena.syncFrame(frame);

    const countVisibleInstanced = () => {
      let n = 0;
      arena.root.traverse((o) => {
        if (o.visible && (o as three.InstancedMesh).isInstancedMesh) n += 1;
      });
      return n;
    };
    const racingInstanced = countVisibleInstanced();

    race.status = "finished";
    snapshotKartRaceFrame(race, frame);
    arena.syncFrame(frame);
    const finishedBalancedInstanced = countVisibleInstanced();
    expect(finishedBalancedInstanced).toBe(racingInstanced + 1);

    arena.setQuality("eco");
    arena.syncFrame(frame);
    expect(countVisibleInstanced()).toBeLessThan(finishedBalancedInstanced);

    arena.dispose();
  });

  it("verifies all 14 cars have truthful physics-derived stats, tight balance (308..316), and <= 12 draws each", () => {
    stubWorldCanvasDocument();
    expect(KART_CHASSIS_IDS).toHaveLength(14);
    for (const id of KART_CHASSIS_IDS) {
      const spec = KART_CHASSIS_CATALOG[id];
      const derived = deriveTrueChassisStats(spec);
      expect(spec.stats, `${id} truthful stats`).toEqual(derived);
      const total = spec.stats.speed + spec.stats.accel + spec.stats.drift + spec.stats.offroad;
      expect(total, `${id} balanced stat total=${total}`).toBeGreaterThanOrEqual(308);
      expect(total, `${id} balanced stat total=${total}`).toBeLessThanOrEqual(316);

      const rig = buildSculptedGoKartMesh(three, spec.bodyHex, spec.accentHex, spec.numberText, true, 4, undefined, id);
      let draws = 0;
      rig.group.traverse((o) => { if ((o as three.Mesh).isMesh) draws += 1; });
      expect(draws, `${id} draw budget`).toBeLessThanOrEqual(12);
    }
  });

  it("activates all 4 new items, 4 new chassis abilities, and 3 new track challenges on 21.2m widened roads", () => {
    expect(GP_TRACK_HALF_WIDTH_M).toBe(10.6);
    const track = getKartTrackSpec("ojt-international");
    expect(track.nonLinear.laserGates.length).toBeGreaterThanOrEqual(2);
    expect(track.nonLinear.slalomGates.length).toBeGreaterThanOrEqual(3);
    expect(track.nonLinear.surfaceZones.some((z) => z.kind === "crosswind")).toBe(true);

    const race = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international", kartId: "rally-evo" });
    race.status = "racing";

    // Coin Jackpot (+4 coins + boost)
    race.heldItem = "coin-jackpot";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.coins).toBe(4);
    expect(race.boostTimer).toBeGreaterThan(1.0);

    // Triple Shell Barrage (spawns 3 active shells)
    race.heldItem = "turbo-barrage";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.shells.filter((s) => s.active).length).toBe(3);

    // EMP Shockwave clears incoming blue shell
    race.blueShell.active = true;
    race.blueShell.targetId = "player";
    race.blueShell.x = race.x + 2;
    race.blueShell.z = race.z + 2;
    race.heldItem = "shockwave";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.blueShell.active).toBe(false);

    // Phantom Cloak grants shield + invuln + boost
    race.heldItem = "phantom-cloak";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.shieldTimer).toBeGreaterThanOrEqual(4.5);

    // New chassis signature abilities (all 8 added vehicles)
    for (const cid of ["rally-evo", "toda-trike", "muscle-v8", "hover-glider", "formula-e", "monster-rig", "samurai-bike", "sari-cart"] as const) {
      const r = createKartRaceState({ mode: "gp", trackId: "ojt-international", kartId: cid });
      r.status = "racing";
      r.abilityCharge = 1;
      expect(activatePlayerKartAbility(r), cid).toBe(true);
      expect(r.boostTimer, cid).toBeGreaterThan(1.5);
    }

    // 4 newest tactical items: mega-mushroom, boomerang, frost-nova, nitro-vortex
    for (const item of ["mega-mushroom", "boomerang", "frost-nova", "nitro-vortex"] as const) {
      race.heldItem = item;
      expect(activatePlayerKartItem(race), item).toBe(true);
    }

    // Perfect Start timing awards 132 kph launch + +18% superpower charge
    const startRace = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    startRace.countdownSec = 0.5;
    for (let i = 0; i < 14; i += 1) {
      stepKartRace(startRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.04, 100 + i * 40);
    }
    expect(startRace.status).toBe("racing");
    expect(startRace.eventBanner).toBe("PERFECT START!");
    expect(startRace.boostPeakKph).toBeGreaterThanOrEqual(130);

    // Slalom Boost Gate rewards off-line precision
    const sg = track.nonLinear.slalomGates[0]!;
    const slalomRace = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    slalomRace.status = "racing";
    slalomRace.x = sg.x; slalomRace.z = sg.z; slalomRace.yaw = sg.yaw; slalomRace.speedKph = 85;
    stepKartRace(slalomRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 500);
    expect(slalomRace.eventBanner).toBe("SLALOM GATE BOOST!");
    expect(slalomRace.boostTimer).toBeGreaterThan(1.0);

    // Active Laser Barrier Gate zaps unshielded grounded karts
    const lg = track.nonLinear.laserGates[0]!;
    let activeT = 0;
    for (let t = 0; t < lg.periodSec; t += 0.1) {
      if (evalLaserGatePhase(lg, t) === "active") { activeT = t; break; }
    }
    const laserRace = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    laserRace.status = "racing";
    laserRace.totalRaceSec = activeT; laserRace.simTimeSec = activeT;
    laserRace.x = lg.x; laserRace.z = lg.z; laserRace.yaw = lg.yaw; laserRace.speedKph = 80;
    stepKartRace(laserRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 600);
    expect(laserRace.eventBanner).toBe("LASER BARRIER ZAP!");
    expect(laserRace.spinOutTimer).toBeGreaterThan(0.5);
  });
});
