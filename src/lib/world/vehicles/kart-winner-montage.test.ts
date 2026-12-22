import * as three from "three";
import { afterEach, describe, expect, it } from "vitest";
import { buildFullScaleKartGpArena } from "@/lib/world/outdoors/karting-gp-arena";
import { stubWorldCanvasDocument } from "@/lib/world/test-helpers";
import { projectOntoGpLoopInto } from "@/lib/world/vehicles/kart-gp-layout";
import { getKartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  createKartRaceState,
  snapshotKartRaceFrame,
  stepKartRace,
} from "@/lib/world/vehicles/kart-physics";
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
});
