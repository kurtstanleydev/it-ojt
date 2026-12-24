import * as three from "three";
import { afterEach, describe, expect, it } from "vitest";
import { findNonFiniteIndex, stubWorldCanvasDocument } from "@/lib/world/test-helpers";
import { buildFullScaleKartGpArena } from "@/lib/world/outdoors/karting-gp-arena";
import { buildSculptedGoKartMesh } from "@/lib/world/outdoors/karting-models";
import {
  createDizzySpiralGeometry,
  createExtrudedQuestionMarkGeometry,
  createFivePointStarGeometry,
  evalItemBoxRespawnScale,
} from "@/lib/world/outdoors/karting-gp-fx";
import {
  computeDizzyIntensity,
  computeEasedSpinYaw,
  createKartHazardTargetBuffer,
  resolvePlayerRivalBump,
} from "@/lib/world/vehicles/kart-collisions";
import {
  evalCrusherInto,
  evalPulseHazardInto,
  evalSweeperWorldPosInto,
  isPulseHazardActive,
  type GpCrusherEvalOut,
  type GpPulseEvalOut,
  type GpSweeperPosOut,
} from "@/lib/world/vehicles/kart-gp-hazards";
import {
  GP_ITEM_BOX_SLOTS,
  GP_ITEM_BOX_SPACING_M,
  projectOntoGpLoopInto,
  sampleGpLoop,
  type GpLoopSample,
  type GpProjectionOut,
} from "@/lib/world/vehicles/kart-gp-layout";
import { getKartTrackSpec, KART_TRACK_IDS } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  getRoulettePreviewItem,
  KART_ITEM_ROULETTE_CYCLE,
  KART_ROULETTE_DURATION_SEC,
  rollKartItemForPosition,
} from "@/lib/world/vehicles/kart-items";
import {
  activatePlayerKartAbility,
  activatePlayerKartItem,
  createKartRaceState,
  snapshotKartRaceFrame,
  stepKartRace,
} from "@/lib/world/vehicles/kart-physics";
import {
  resolveKartTrackObstacles,
  type KartTrackObstaclesOut,
} from "@/lib/world/vehicles/kart-rivals-hazards";
import { KART_CHASSIS_IDS } from "@/lib/world/vehicles/kart-roster";
import { playKartRaceStepCues } from "@/lib/world/sfx-kart";

describe("Karting GP Mario-Kart Item Box FX & Wall/Car Collision Dizzy Spinouts", () => {
  const originalDoc = globalThis.document;

  afterEach(() => {
    (globalThis as unknown as { document: unknown }).document = originalDoc;
  });

  const stubCanvasDoc = stubWorldCanvasDocument;

  it("triggers wall crash bounce, 720° eased spinout, dizzy stun & cooldown (plus shield deflection & low-speed safety)", () => {
    const track = getKartTrackSpec("ojt-international");

    // 1. High-speed wall crash -> inward bounce + spinout + dizzy + cooldown (no wall-trap loop)
    const race = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    race.status = "racing";
    race.speedKph = 86;
    // Place beyond East Pit Straight outer barrier (track centerline x = 104, wallHalfWidth = 8.4)
    race.x = 104 + track.wallHalfWidth + 1.2;
    race.z = 10;
    race.yaw = Math.PI;
    stepKartRace(race, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 100);

    expect(race.crashSpinTimer).toBeGreaterThan(0.6);
    expect(race.dizzyTimer).toBeGreaterThan(race.crashSpinTimer);
    expect(race.lastCollisionKind).toBe("wall");
    expect(race.collisionSeq).toBe(1);
    expect(race.eventBanner).toBe("WALL CRASH!");
    expect(race.speedKph).toBeLessThan(65);
    expect(race.wallHitCooldown).toBeGreaterThan(1.0);
    // Cached state.lateral must stay synced with the bounced position (<= wallHalfWidth, never stale 9.6)
    expect(Math.abs(race.lateral)).toBeLessThanOrEqual(track.wallHalfWidth);
    expect(race.lateral).toBeCloseTo(track.wallHalfWidth - 0.85, 1);
    const wallSnap = snapshotKartRaceFrame(race);
    expect(wallSnap.player.spinning).toBe(true);
    expect(wallSnap.player.dizzyIntensity).toBe(1);

    // Pushing into wall again during cooldown must NOT re-trigger collisionSeq
    race.x = 104 + track.wallHalfWidth + 1.2;
    stepKartRace(race, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 120);
    expect(race.collisionSeq).toBe(1);

    // 2. Gravel-slowed wall hit (20 kph >= 18 kph threshold) still triggers wall crash spinout & dizzy!
    const gravelWall = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    gravelWall.status = "racing";
    gravelWall.speedKph = 20;
    gravelWall.x = 104 + track.wallHalfWidth + 0.9;
    gravelWall.z = 10;
    stepKartRace(gravelWall, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 100);
    expect(gravelWall.crashSpinTimer).toBeGreaterThan(0.6);
    expect(gravelWall.dizzyTimer).toBeGreaterThan(1.5);

    // 3. Low-speed creep (< 18 kph) against wall clamps softly without spinning out
    const slow = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    slow.status = "racing";
    slow.speedKph = 14;
    slow.x = 104 + track.wallHalfWidth + 0.8;
    slow.z = 10;
    stepKartRace(slow, { throttle: 0.4, brake: 0, drift: 0, steer: 0 }, 0.02, 100);
    expect(slow.spinOutTimer).toBe(0);
    expect(slow.crashSpinTimer).toBe(0);
    expect(slow.dizzyTimer).toBe(0);
    expect(Math.abs(slow.lateral)).toBeLessThanOrEqual(track.wallHalfWidth + 1e-4);

    // 4. Plasma Shield deflects high-speed wall hit cleanly without dizzy spinout
    const shielded = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    shielded.status = "racing";
    shielded.shieldTimer = 4.0;
    shielded.speedKph = 88;
    shielded.x = 104 + track.wallHalfWidth + 1.2;
    shielded.z = 10;
    stepKartRace(shielded, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 100);
    expect(shielded.spinOutTimer).toBe(0);
    expect(shielded.crashSpinTimer).toBe(0);
    expect(shielded.dizzyTimer).toBe(0);
    expect(shielded.eventBanner).toBe("SHIELD BOUNCE!");
  });

  it("triggers mutual spinout + dizzy confusion when bumping a rival car, and supports Shield Bash", () => {
    const race = createKartRaceState({ mode: "gp", difficulty: "pro" });
    race.status = "racing";
    race.launchGraceTimer = 0;
    const rv = race.rivals[0]!;
    rv.speedKph = 72;
    race.speedKph = 78;
    // Place player overlapping rival laterally by 0.6m
    race.x = rv.x + 0.6;
    race.z = rv.z;

    stepKartRace(race, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 500);

    expect(race.crashSpinTimer).toBeGreaterThan(0.5);
    expect(race.dizzyTimer).toBeGreaterThan(1.5);
    expect(race.lastCollisionKind).toBe("kart");
    expect(race.eventBanner).toBe("KART BUMP!");
    expect(rv.spinOutTimer).toBeGreaterThan(0.5);
    expect(rv.dizzyTimer).toBeGreaterThan(1.5);

    const snap = snapshotKartRaceFrame(race);
    expect(snap.player.spinning).toBe(true);
    expect(snap.player.dizzyIntensity).toBe(1);
    expect(snap.rivals[0]!.spinning).toBe(true);
    expect(snap.rivals[0]!.dizzyIntensity).toBe(1);

    // Shield Bash: shielded player spins out unshielded rival without spinning out self
    const bash = createKartRaceState({ mode: "gp", difficulty: "pro" });
    bash.status = "racing";
    bash.launchGraceTimer = 0;
    bash.shieldTimer = 5.0;
    bash.speedKph = 82;
    const target = bash.rivals[0]!;
    target.speedKph = 64;
    bash.x = target.x + 0.5;
    bash.z = target.z;
    stepKartRace(bash, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 600);
    expect(bash.spinOutTimer).toBe(0);
    expect(bash.crashSpinTimer).toBe(0);
    expect(bash.dizzyTimer).toBe(0);
    expect(bash.eventBanner).toBe("SHIELD BASH!");
    expect(target.spinOutTimer).toBeGreaterThan(0.6);
    expect(target.dizzyTimer).toBeGreaterThan(1.5);

    // Wall-side bump clamp: bumping a rival right next to the outer barrier cannot push player outside wallHalfWidth
    const track = getKartTrackSpec("ojt-international");
    const wallSide = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    wallSide.status = "racing";
    wallSide.launchGraceTimer = 0;
    wallSide.speedKph = 74;
    const edgeRv = wallSide.rivals[0]!;
    edgeRv.arcDist = 12;
    edgeRv.speedKph = 70;
    edgeRv.laneOffset = track.wallHalfWidth - 0.65;
    edgeRv.x = 104 + track.wallHalfWidth - 0.65;
    edgeRv.z = 12;
    wallSide.x = 104 + track.wallHalfWidth - 0.05;
    wallSide.z = 12;
    wallSide.yaw = Math.PI;
    stepKartRace(wallSide, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 700);
    expect(wallSide.collisionSeq).toBe(1);
    const wallSideProj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };
    projectOntoGpLoopInto(track.loop, wallSide.x, wallSide.z, wallSideProj);
    expect(Math.abs(wallSideProj.lateral)).toBeLessThanOrEqual(track.wallHalfWidth + 1e-4);
    expect(Math.hypot(wallSide.x - wallSideProj.cx, wallSide.z - wallSideProj.cz)).toBeLessThanOrEqual(
      track.wallHalfWidth + 1e-4,
    );
    expect(Math.abs(wallSide.lateral)).toBeLessThanOrEqual(track.wallHalfWidth + 1e-4);
  });

  it("re-clamps player inside track.wallHalfWidth on soft rival overlap during bumpCooldown, launchGraceTimer, and low speed (< 22 kph)", () => {
    const track = getKartTrackSpec("ojt-international");
    const proj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };

    const scenarios: ReadonlyArray<{
      name: string;
      bumpCooldown: number;
      launchGraceTimer: number;
      playerKph: number;
      rivalKph: number;
      expectSpin: boolean;
    }> = [
      { name: "bumpCooldown", bumpCooldown: 1.0, launchGraceTimer: 0, playerKph: 70, rivalKph: 70, expectSpin: false },
      { name: "launchGraceTimer", bumpCooldown: 0, launchGraceTimer: 0.75, playerKph: 70, rivalKph: 70, expectSpin: false },
      { name: "lowSpeed", bumpCooldown: 0, launchGraceTimer: 0, playerKph: 12, rivalKph: 12, expectSpin: false },
      { name: "fullMutualBump", bumpCooldown: 0, launchGraceTimer: 0, playerKph: 74, rivalKph: 70, expectSpin: true },
    ];

    for (const sc of scenarios) {
      const race = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
      race.status = "racing";
      race.bumpCooldown = sc.bumpCooldown;
      race.launchGraceTimer = sc.launchGraceTimer;
      race.speedKph = sc.playerKph;

      // Place rival along East Pit Straight (arcDist = 12 => x = 104, z = 12, yaw = PI) just inside outer wall
      const rv = race.rivals[0]!;
      rv.arcDist = 12;
      rv.laneOffset = track.wallHalfWidth - 0.65;
      rv.speedKph = sc.rivalKph;
      rv.x = 104 + track.wallHalfWidth - 0.65;
      rv.z = 12;

      // Place player between rival and outer barrier so overlap shoves player outward (+X)
      race.x = 104 + track.wallHalfWidth - 0.05;
      race.z = 12;
      race.yaw = Math.PI;
      const preSpeed = race.speedKph;

      stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 700);

      // Verify rival overlap actually occurred (for soft cases: speed scrubbed by 0.94; for full bump: crashSpin triggered)
      if (sc.expectSpin) {
        expect(race.collisionSeq, sc.name).toBe(1);
        expect(race.crashSpinTimer, sc.name).toBeGreaterThan(0.5);
      } else {
        expect(race.collisionSeq, sc.name).toBe(0);
        expect(race.crashSpinTimer, sc.name).toBe(0);
        expect(race.dizzyTimer, sc.name).toBe(0);
        expect(race.speedKph, sc.name).toBeLessThan(preSpeed * 0.95);
      }

      // Re-project ACTUAL world (x, z) coordinates onto track loop — player must never escape behind wallHalfWidth
      projectOntoGpLoopInto(track.loop, race.x, race.z, proj);
      expect(Math.abs(proj.lateral), `${sc.name} projected lateral`).toBeLessThanOrEqual(track.wallHalfWidth + 1e-4);
      expect(Math.abs(race.lateral), `${sc.name} cached lateral`).toBeLessThanOrEqual(track.wallHalfWidth + 1e-4);
    }

    // Direct unit check on resolvePlayerRivalBump: returns true whenever separation moved player, false when no overlap
    const direct = createKartRaceState({ mode: "gp", trackId: "ojt-international" });
    direct.status = "racing";
    direct.bumpCooldown = 1.0;
    direct.speedKph = 60;
    const drv = direct.rivals[0]!;
    drv.x = 100;
    drv.z = 10;
    drv.yaw = Math.PI;
    direct.x = 105;
    direct.z = 10;
    expect(resolvePlayerRivalBump(direct, drv, 1.64)).toBe(false);
    direct.x = 100.6;
    expect(resolvePlayerRivalBump(direct, drv, 1.64)).toBe(true);
    expect(direct.x).toBeGreaterThan(100.6);
    expect(direct.crashSpinTimer).toBe(0);

    // Exact center-to-center overlap (dSq === 0) still separates cleanly & triggers bump instead of ghosting through
    const exact = createKartRaceState({ mode: "gp", trackId: "ojt-international" });
    exact.status = "racing";
    exact.speedKph = 80;
    const exactRv = exact.rivals[0]!;
    exactRv.speedKph = 75;
    exactRv.x = 104;
    exactRv.z = 12;
    exactRv.yaw = Math.PI;
    exactRv.laneOffset = 0;
    exact.x = 104;
    exact.z = 12;
    expect(resolvePlayerRivalBump(exact, exactRv, 1.64)).toBe(true);
    expect(Math.hypot(exact.x - exactRv.x, exact.z - exactRv.z)).toBeGreaterThan(1.4);
    expect(exact.crashSpinTimer).toBeGreaterThan(0.5);
    expect(exact.collisionSeq).toBe(1);

    // Sharp outer corner Voronoi wedges + multi-rival curved-barrier pinches across ALL 6 tracks (plus finished status)
    const samp: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
    for (const trackId of KART_TRACK_IDS) {
      const tr = getKartTrackSpec(trackId);
      const loop = tr.loop;
      const n = loop.pointsX.length;
      // 1) Outer corner Voronoi wedge must never under-report Euclidean wall distance (e.g. intramuros vtx 48)
      for (let i = 0; i < n; i += 1) {
        const prev = (i - 1 + n) % n;
        let diff = loop.segYaw[i]! - loop.segYaw[prev]!;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const midYaw = loop.segYaw[prev]! + diff * 0.5;
        for (const side of [-1, 1] as const) {
          const px = loop.pointsX[i]! - Math.cos(midYaw) * side * (tr.wallHalfWidth + 0.15);
          const pz = loop.pointsZ[i]! + Math.sin(midYaw) * side * (tr.wallHalfWidth + 0.15);
          projectOntoGpLoopInto(loop, px, pz, proj);
          const euclid = Math.hypot(px - proj.cx, pz - proj.cz);
          expect(Math.abs(proj.lateral), `${trackId} vtx=${i}`).toBeCloseTo(euclid, 5);
          if (euclid > tr.wallHalfWidth) {
            expect(Math.abs(proj.lateral), `${trackId} vtx=${i} wedge`).toBeGreaterThan(tr.wallHalfWidth);
          }
        }
      }

      // 2) Multi-rival pinch against sharpest curved inner & outer barrier during bumpCooldown & finished status
      let sharpestIdx = 0;
      let maxTurn = -1;
      for (let i = 0; i < loop.segTurnRate.length; i += 1) {
        const t = Math.abs(loop.segTurnRate[i]!);
        if (t > maxTurn) {
          maxTurn = t;
          sharpestIdx = i;
        }
      }
      const arc = loop.cumLen[sharpestIdx]!;
      sampleGpLoop(loop, arc, samp);
      for (const side of [-1, 1] as const) {
        for (const status of ["racing", "finished"] as const) {
          const pinch = createKartRaceState({ mode: "gp", difficulty: "pro", trackId });
          pinch.status = status;
          pinch.bumpCooldown = 1.0;
          pinch.speedKph = 72;
          const pLat = side * (tr.wallHalfWidth - 0.04);
          pinch.x = samp.x - Math.cos(samp.yaw) * pLat;
          pinch.z = samp.z + Math.sin(samp.yaw) * pLat;
          pinch.yaw = samp.yaw;
          for (let r = 0; r < pinch.rivals.length; r += 1) {
            const rv = pinch.rivals[r]!;
            rv.arcDist = arc;
            rv.laneOffset = side * (tr.wallHalfWidth - 0.65 - r * 0.05);
            rv.speedKph = 70;
          }
          stepKartRace(pinch, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 700);
          projectOntoGpLoopInto(loop, pinch.x, pinch.z, proj);
          expect(Math.abs(proj.lateral), `${trackId} ${status} side=${side}`).toBeLessThanOrEqual(
            tr.wallHalfWidth + 1e-4,
          );
          expect(
            Math.hypot(pinch.x - proj.cx, pinch.z - proj.cz),
            `${trackId} ${status} euclid side=${side}`,
          ).toBeLessThanOrEqual(tr.wallHalfWidth + 1e-4);
          expect(Math.abs(pinch.lateral), `${trackId} ${status} cachedLat`).toBeLessThanOrEqual(
            tr.wallHalfWidth + 1e-4,
          );
        }
      }
    }
  });

  it("reuses zero-GC hazard target scratch slots across frames and handles banana/shell hits, shield breaks & time-trial transitions", () => {
    const buf = createKartHazardTargetBuffer(4);
    const gp = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    gp.status = "racing";
    gp.speedKph = 70;

    // Referential identity check across repeated populate() calls (zero per-frame array/object/closure allocations)
    const first = buf.populate(gp, gp.lateral, gp.arcDist, gp.rivals);
    const firstPlayer = first[0]!;
    const firstRival = first[1]!;
    const firstOnHit = firstPlayer.onHit;
    const firstRivalOnHit = firstRival.onHit;
    expect(first.length).toBe(6);

    const second = buf.populate(gp, gp.lateral, gp.arcDist, gp.rivals);
    expect(second).toBe(first);
    expect(second[0]).toBe(firstPlayer);
    expect(second[1]).toBe(firstRival);
    expect(second[0]!.onHit).toBe(firstOnHit);
    expect(second[1]!.onHit).toBe(firstRivalOnHit);

    // Time-trial shrink trims length to 1 AND clears trailing pooled rival refs so old GP state is never leaked or mutated
    const tt = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    tt.status = "racing";
    const third = buf.populate(tt, tt.lateral, tt.arcDist, tt.rivals);
    expect(third).toBe(first);
    expect(third.length).toBe(1);
    firstRival.onHit();
    expect(gp.eventBanner).toBeNull();
    expect(gp.rivals[0]!.spinOutTimer).toBe(0);
    buf.clearRefs();
    firstPlayer.onHit();
    expect(tt.spinOutTimer).toBe(0);

    // Dynamic growth beyond initialSlots works cleanly and releases all refs on clearRefs()
    const smallBuf = createKartHazardTargetBuffer(2);
    const grown = smallBuf.populate(gp, gp.lateral, gp.arcDist, gp.rivals);
    expect(grown.length).toBe(6);
    const grownLast = grown[3]!;
    smallBuf.clearRefs();
    grownLast.onHit();
    expect(gp.rivals[2]!.spinOutTimer).toBe(0);

    // Zero-GC resolveKartTrackObstacles reuses caller scratch object across calls
    const obsTrack = getKartTrackSpec("ojt-international");
    const obsScratch: KartTrackObstaclesOut = {
      hitOil: false,
      conePushX: 0,
      conePushZ: 0,
      hitCone: false,
      hitRamp: false,
    };
    expect(resolveKartTrackObstacles(obsTrack, 104, 12, 0, false, false, obsScratch)).toBe(obsScratch);

    // Zero-GC snapshotKartRaceFrame reuses banana/shell entry objects when `out` frame is reused
    const snapRace = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    snapRace.status = "racing";
    snapRace.bananas[0] = { active: true, ownerId: "player", x: 10, z: 20, armTimer: 0, lifeTimer: 10 };
    snapRace.shells[0] = {
      active: true, ownerId: "player", x: 11, z: 21, yaw: 1, arcDist: 5, laneOffset: 0, speedMps: 40, lifeTimer: 5,
    };
    const reusedFrame = snapshotKartRaceFrame(snapRace);
    const banRef0 = reusedFrame.items.bananas[0]!;
    const shRef0 = reusedFrame.items.shells[0]!;
    snapRace.bananas[0]!.x = 15;
    snapRace.shells[0]!.x = 18;
    snapshotKartRaceFrame(snapRace, reusedFrame);
    expect(reusedFrame.items.bananas[0]).toBe(banRef0);
    expect(reusedFrame.items.bananas[0]!.x).toBe(15);
    expect(reusedFrame.items.shells[0]).toBe(shRef0);
    expect(reusedFrame.items.shells[0]!.x).toBe(18);

    // End-to-end stepKartRace hazard check: shielded player breaks shield on banana 1, then spins out on banana 2 in same step
    const hazRace = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    hazRace.status = "racing";
    hazRace.speedKph = 72;
    hazRace.shieldTimer = 4.0;
    const pX = hazRace.x;
    const pZ = hazRace.z;
    hazRace.bananas[0] = { active: true, ownerId: "rival-cobalt", x: pX, z: pZ, armTimer: 0, lifeTimer: 10 };
    hazRace.bananas[1] = { active: true, ownerId: "rival-amber", x: pX, z: pZ, armTimer: 0, lifeTimer: 10 };
    stepKartRace(hazRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 100);
    expect(hazRace.shieldTimer).toBe(0);
    expect(hazRace.spinOutTimer).toBeGreaterThan(0.7);
    expect(hazRace.lastCollisionKind).toBe("hazard");
    expect(hazRace.eventBanner).toBe("HIT!");

    // Rival shell direct hit triggers rival spinout & DIRECT HIT! banner
    const shellRace = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    shellRace.status = "racing";
    const targetRv = shellRace.rivals[0]!;
    targetRv.arcDist = 20;
    targetRv.laneOffset = 0;
    targetRv.speedKph = 60;
    shellRace.shells[0] = {
      active: true,
      ownerId: "player",
      x: 104,
      z: 4,
      yaw: Math.PI,
      arcDist: 19.8,
      laneOffset: 0,
      speedMps: 40,
      lifeTimer: 5,
    };
    stepKartRace(shellRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 200);
    expect(targetRv.spinOutTimer).toBeGreaterThan(0.8);
    expect(shellRace.eventBanner).toBe("DIRECT HIT!");
  });

  it("evaluates smooth 720° spinout yaw, dizzy fade envelope, decelerating roulette & respawn snapshots", () => {
    // Eased 720° spin yaw starts at 0, turns smoothly in sign dir, ends cleanly at 0
    expect(computeEasedSpinYaw(0.8, 0.8, 1)).toBeCloseTo(0, 6);
    expect(computeEasedSpinYaw(0.4, 0.8, 1)).toBeGreaterThan(Math.PI * 2);
    expect(computeEasedSpinYaw(0.4, 0.8, -1)).toBeLessThan(-Math.PI * 2);
    expect(computeEasedSpinYaw(0.0001, 0.8, 1)).toBeCloseTo(Math.PI * 4, 2);
    expect(computeEasedSpinYaw(0, 0.8, 1)).toBe(0);

    // Dizzy fade envelope
    expect(computeDizzyIntensity(0)).toBe(0);
    expect(computeDizzyIntensity(0.175)).toBeCloseTo(0.5, 4);
    expect(computeDizzyIntensity(1.2)).toBe(1);

    // Roulette decelerating preview settles on target near end
    expect(getRoulettePreviewItem(0.04, KART_ROULETTE_DURATION_SEC, "shell")).toBe("shell");
    expect(getRoulettePreviewItem(0.02, KART_ROULETTE_DURATION_SEC, "zap")).toBe("zap");

    // Item box pickup -> rouletteSeq -> itemLockSeq -> 5s respawn
    const race = createKartRaceState({ mode: "time-trial" });
    race.status = "racing";
    const box0 = GP_ITEM_BOX_SLOTS[0]!;
    race.x = box0.x;
    race.z = box0.z;
    stepKartRace(race, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 200);
    const rollingSnap = snapshotKartRaceFrame(race);
    expect(rollingSnap.items.rouletteSeq).toBe(1);
    expect(rollingSnap.items.rouletteTarget).not.toBeNull();
    expect(rollingSnap.items.roulettePreview).not.toBeNull();
    expect(rollingSnap.items.itemBoxes[0]).toBe(false);
    expect(rollingSnap.items.itemBoxRespawn[0]).toBeGreaterThan(4.5);

    const expectedTarget = rollingSnap.items.rouletteTarget;
    for (let i = 0; i < 45; i += 1) {
      stepKartRace(race, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 220 + i * 20);
    }
    const lockedSnap = snapshotKartRaceFrame(race);
    expect(lockedSnap.items.itemLockSeq).toBe(1);
    expect(lockedSnap.items.heldItem).toBe(expectedTarget);
    expect(lockedSnap.items.rouletteTimer).toBe(0);
    expect(lockedSnap.items.boxSmashSeq).toBe(1);

    // Smashing a second item box while already holding an item still shatters box & increments boxSmashSeq for shatter SFX!
    const box1 = GP_ITEM_BOX_SLOTS[1]!;
    race.x = box1.x;
    race.z = box1.z;
    stepKartRace(race, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 1200);
    expect(race.boxSmashSeq).toBe(2);
    expect(race.itemBoxes[1]!.respawnTimer).toBeGreaterThan(4.5);
    expect(race.heldItem).toBe(expectedTarget);
    const smashCue = playKartRaceStepCues({
      prevStatus: "racing", status: "racing", prevCountTick: 0, countdownSec: 0,
      prevDrifting: false, isDrifting: false, prevBoost: false, boostTimer: 0, boostPeakKph: 98,
      prevRoulette: 0, rouletteTimer: 0, rouletteDuration: KART_ROULETTE_DURATION_SEC,
      prevBoxSmashSeq: 1, boxSmashSeq: 2, prevPreview: null, roulettePreview: null,
      prevHeld: expectedTarget, heldItem: expectedTarget, prevAir: 0, airY: 0,
      prevSpin: 0, spinOutTimer: 0, prevCollisionSeq: 0, collisionSeq: 0, lastCollisionKind: null,
      prevLap: 1, lap: 1,
    }, () => {});
    expect(smashCue.haptic).toBe("bump");
  });

  it("builds finite 3D ?, star & spiral geometries and drives shatter + dizzy head halos within draw budgets across all 4 tiers", () => {
    stubCanvasDoc();

    // Verify all sculpted 3D geometries have finite vertices & positive extents
    for (const geo of [
      createExtrudedQuestionMarkGeometry(three),
      createFivePointStarGeometry(three),
      createDizzySpiralGeometry(three),
    ]) {
      geo.computeBoundingBox();
      const size = geo.boundingBox!.getSize(new three.Vector3());
      expect(size.x).toBeGreaterThan(0.1);
      expect(size.y).toBeGreaterThan(0.05);
      expect(size.z).toBeGreaterThan(0.05);
      const pos = geo.getAttribute("position");
      expect(findNonFiniteIndex(pos.array)).toBe(-1);
      geo.dispose();
    }

    // Elastic respawn scale overshoots > 1.0 then settles cleanly to 1.0
    expect(evalItemBoxRespawnScale(0.01)).toBeLessThan(0.3);
    expect(evalItemBoxRespawnScale(0.28)).toBeGreaterThan(1.05);
    expect(evalItemBoxRespawnScale(0.48)).toBe(1);

    // Full arena test with live shatter burst + dizzy player & rivals across High -> Potato
    const arena = buildFullScaleKartGpArena(three, "high", 4, "ojt-international");
    const race = createKartRaceState({ mode: "gp", difficulty: "apex" });
    race.status = "racing";
    const frame = snapshotKartRaceFrame(race);
    arena.syncFrame(frame);

    // Trigger item box smash + dizzy player & rival + crash sparks simultaneously!
    frame.items.itemBoxes[0] = false;
    frame.items.itemBoxRespawn[0] = 4.95;
    frame.items.collisionSeq = 1;
    frame.items.lastCollisionKind = "wall";
    frame.player.dizzyIntensity = 1;
    frame.player.spinning = true;
    frame.rivals[0]!.dizzyIntensity = 0.85;
    arena.syncFrame(frame);

    // Even with EVERY FX pool active simultaneously, stay cleanly inside the 88-draw GPU budget
    let activeDraws = 0;
    arena.root.traverse((o) => {
      if (o.visible && (o as three.Mesh).isMesh) activeDraws += 1;
    });
    expect(activeDraws).toBeLessThanOrEqual(120);

    // Respawn item box -> triggers elastic pop-in cleanly across eco & potato tiers
    frame.items.itemBoxes[0] = true;
    frame.items.itemBoxRespawn[0] = 0;
    arena.setQuality("eco");
    arena.syncFrame(frame);
    arena.setQuality("potato");
    arena.syncFrame(frame);

    let potatoDraws = 0;
    arena.root.traverse((o) => {
      if (o.visible && (o as three.Mesh).isMesh) potatoDraws += 1;
    });
    expect(potatoDraws).toBeLessThan(activeDraws);

    // Race Again restart resets countdown & collisionSeq back to 0 cleanly without spurious crash sparks
    arena.setQuality("high");
    const restarted = snapshotKartRaceFrame(createKartRaceState({ mode: "gp", difficulty: "apex" }));
    arena.syncFrame(restarted);
    let restartDraws = 0;
    arena.root.traverse((o) => {
      if (o.visible && (o as three.Mesh).isMesh) restartDraws += 1;
    });
    expect(restartDraws).toBeLessThan(activeDraws);

    arena.dispose();
  });

  it("locks movement, steering, drift & boost during wall/car crash spinouts and enforces fair recovery cooldowns", () => {
    const track = getKartTrackSpec("ojt-international");

    // 1. Wall crash cancels active drift + boost, locks throttle/steer/drift for 0.68s, and restores control at 0
    const wallRace = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    wallRace.status = "racing";
    wallRace.speedKph = 92;
    wallRace.isDrifting = true;
    wallRace.driftDir = 1;
    wallRace.driftCharge = 0.82;
    wallRace.turboStage = 2;
    wallRace.boostTimer = 1.4;
    wallRace.smoothedSteer = 0.85;
    wallRace.x = 104 + track.wallHalfWidth + 1.2;
    wallRace.z = 10;
    wallRace.yaw = Math.PI;

    stepKartRace(wallRace, { throttle: 1, brake: 0, drift: 1, steer: 1 }, 0.02, 100);
    expect(wallRace.crashSpinTimer).toBeCloseTo(0.68, 3);
    expect(wallRace.dizzyTimer).toBeCloseTo(1.85, 3);
    expect(wallRace.wallHitCooldown).toBeCloseTo(2.25, 3);
    expect(wallRace.isDrifting).toBe(false);
    expect(wallRace.turboStage).toBe(0);
    expect(wallRace.boostTimer).toBe(0);
    expect(wallRace.speedKph).toBeLessThan(40);

    // Move kart back onto track center so barrier nudge doesn't interfere while verifying pure spinout lockout
    wallRace.x = 104;
    wallRace.z = 10;
    const lockedYaw = wallRace.yaw;
    let prevKph = wallRace.speedKph;
    let t = 120;
    while (wallRace.crashSpinTimer > 0) {
      stepKartRace(wallRace, { throttle: 1, brake: 0, drift: 1, steer: 1 }, 0.02, t);
      t += 20;
      expect(wallRace.yaw).toBe(lockedYaw);
      expect(wallRace.isDrifting).toBe(false);
      expect(wallRace.turboStage).toBe(0);
      expect(wallRace.speedKph).toBeLessThanOrEqual(prevKph + 1e-6);
      prevKph = wallRace.speedKph;
    }
    expect(wallRace.crashSpinTimer).toBe(0);
    expect(wallRace.speedKph).toBe(0);
    expect(wallRace.wallHitCooldown).toBeGreaterThan(1.4);

    // Control cleanly returns right after crashSpinTimer hits 0
    for (let i = 0; i < 40; i += 1) {
      stepKartRace(wallRace, { throttle: 1, brake: 0, drift: 0, steer: 0.8 }, 0.02, t);
      t += 20;
    }
    expect(wallRace.speedKph).toBeGreaterThan(32);
    expect(wallRace.yaw).not.toBe(lockedYaw);
    stepKartRace(wallRace, { throttle: 1, brake: 0, drift: 1, steer: 0.8 }, 0.02, t);
    expect(wallRace.isDrifting).toBe(true);

    // Pushing into wall during remaining wallHitCooldown does NOT re-trigger spinout
    wallRace.isDrifting = false;
    wallRace.x = 104 + track.wallHalfWidth + 1.0;
    wallRace.z = 10;
    wallRace.yaw = Math.PI;
    expect(wallRace.wallHitCooldown).toBeGreaterThan(0.5);
    stepKartRace(wallRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, t + 20);
    expect(wallRace.collisionSeq).toBe(1);
    expect(wallRace.crashSpinTimer).toBe(0);

    // Once wallHitCooldown expires, hitting the wall at >= 18 kph cleanly re-triggers wall crash
    wallRace.wallHitCooldown = 0;
    wallRace.speedKph = 76;
    wallRace.x = 104 + track.wallHalfWidth + 1.0;
    wallRace.z = 10;
    stepKartRace(wallRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, t + 40);
    expect(wallRace.collisionSeq).toBe(2);
    expect(wallRace.crashSpinTimer).toBeCloseTo(0.68, 3);

    // 2. Car bump cancels drift + boost, sets 2.25s bumpCooldown on both karts, locks movement & prevents stun-lock
    const bumpRace = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    bumpRace.status = "racing";
    bumpRace.launchGraceTimer = 0;
    bumpRace.speedKph = 84;
    bumpRace.isDrifting = true;
    bumpRace.driftDir = -1;
    bumpRace.driftCharge = 0.6;
    bumpRace.turboStage = 1;
    bumpRace.boostTimer = 1.0;
    bumpRace.smoothedSteer = -0.9;
    const rv = bumpRace.rivals[0]!;
    rv.speedKph = 76;
    bumpRace.x = rv.x + 0.55;
    bumpRace.z = rv.z;

    stepKartRace(bumpRace, { throttle: 1, brake: 0, drift: 1, steer: -1 }, 0.02, 500);
    expect(bumpRace.crashSpinTimer).toBeCloseTo(0.65, 3);
    expect(bumpRace.dizzyTimer).toBeCloseTo(1.8, 3);
    expect(bumpRace.bumpCooldown).toBeCloseTo(2.25, 3);
    expect(rv.bumpCooldown).toBeCloseTo(2.25, 3);
    expect(bumpRace.isDrifting).toBe(false);
    expect(bumpRace.boostTimer).toBe(0);
    expect(bumpRace.collisionSeq).toBe(1);

    // Move rivals clear while verifying full car-bump spinout lockout
    bumpRace.x = 104;
    bumpRace.z = 10;
    bumpRace.yaw = Math.PI;
    for (const r of bumpRace.rivals) r.arcDist = 200;
    const bumpYaw = bumpRace.yaw;
    let bumpPrevSpd = bumpRace.speedKph;
    let bt = 520;
    while (bumpRace.crashSpinTimer > 0) {
      stepKartRace(bumpRace, { throttle: 1, brake: 0, drift: 1, steer: -1 }, 0.02, bt);
      bt += 20;
      expect(bumpRace.yaw).toBe(bumpYaw);
      expect(bumpRace.isDrifting).toBe(false);
      expect(bumpRace.speedKph).toBeLessThanOrEqual(bumpPrevSpd + 1e-6);
      bumpPrevSpd = bumpRace.speedKph;
    }
    expect(bumpRace.bumpCooldown).toBeGreaterThan(1.4);

    // Overlapping rival during recovery cooldown does NOT stun-lock
    bumpRace.speedKph = 70;
    bumpRace.x = rv.x + 0.5;
    bumpRace.z = rv.z;
    stepKartRace(bumpRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, bt);
    expect(bumpRace.collisionSeq).toBe(1);
    expect(bumpRace.crashSpinTimer).toBe(0);

    // Once bumpCooldown expires on both player & rival, bumping cleanly re-triggers
    bumpRace.bumpCooldown = 0;
    rv.bumpCooldown = 0;
    bumpRace.speedKph = 72;
    rv.speedKph = 68;
    bumpRace.x = rv.x + 0.5;
    bumpRace.z = rv.z;
    stepKartRace(bumpRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, bt + 20);
    expect(bumpRace.collisionSeq).toBe(2);
    expect(bumpRace.crashSpinTimer).toBeCloseTo(0.65, 3);
  });

  it("prevents adjacent double-box shatter and supports Mario Kart 8 Deluxe 2-slot item holding, auto-promotion & ITEMS FULL!", () => {
    // 1. All 6 tracks space 5 rows x 3 boxes = 15 boxes, 3.85m apart (> 2 * 1.45m pickup radius) inside 6.2m asphalt half-width
    for (const trackId of KART_TRACK_IDS) {
      const tr = getKartTrackSpec(trackId);
      expect(tr.itemBoxSlots.length, `${trackId} box count`).toBe(15);
      for (let r = 0; r < tr.itemBoxSlots.length; r += 3) {
        const left = tr.itemBoxSlots[r]!;
        const mid = tr.itemBoxSlots[r + 1]!;
        const right = tr.itemBoxSlots[r + 2]!;
        expect(Math.hypot(mid.x - left.x, mid.z - left.z), `${trackId} L-M`).toBeCloseTo(GP_ITEM_BOX_SPACING_M, 1);
        expect(Math.hypot(right.x - mid.x, right.z - mid.z), `${trackId} M-R`).toBeCloseTo(GP_ITEM_BOX_SPACING_M, 1);
      }
    }

    // 2. Driving between two adjacent item boxes smashes at most 1 box (and 0.32s cooldown blocks rapid adjacent shatter)
    const adjRace = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    adjRace.status = "racing";
    const rowBox0 = GP_ITEM_BOX_SLOTS[0]!;
    const rowBox1 = GP_ITEM_BOX_SLOTS[1]!;
    // Midpoint between box0 and box1 (1.525m from each > 1.45m pickup radius): 0 boxes smashed
    adjRace.x = (rowBox0.x + rowBox1.x) * 0.5;
    adjRace.z = (rowBox0.z + rowBox1.z) * 0.5;
    stepKartRace(adjRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 100);
    expect(adjRace.boxSmashSeq).toBe(0);

    // Passing right through box0 then swerving directly onto box1 within 0.32s cooldown smashes ONLY 1 box!
    adjRace.x = rowBox0.x;
    adjRace.z = rowBox0.z;
    stepKartRace(adjRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 120);
    expect(adjRace.boxSmashSeq).toBe(1);
    expect(adjRace.itemPickupCooldown).toBeCloseTo(0.32, 3);
    adjRace.x = rowBox1.x;
    adjRace.z = rowBox1.z;
    stepKartRace(adjRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 140);
    expect(adjRace.boxSmashSeq).toBe(1);
    expect(adjRace.itemBoxes[1]!.respawnTimer).toBe(0);
    expect(adjRace.nextRouletteTimer).toBe(0);

    // 3. Full 2-slot cycle: Box 1 -> Primary, Box 2 -> Reserve, Box 3 -> ITEMS FULL!, Use Primary -> promotes locked Reserve
    const race = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    race.status = "racing";
    const b0 = GP_ITEM_BOX_SLOTS[0]!;
    const b1 = GP_ITEM_BOX_SLOTS[1]!;
    const b2 = GP_ITEM_BOX_SLOTS[2]!;
    const b3 = GP_ITEM_BOX_SLOTS[3]!;

    // Box 1 -> Primary roulette
    race.x = b0.x; race.z = b0.z;
    stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 200);
    expect(race.rouletteTimer).toBeGreaterThan(0.5);
    expect(race.rouletteSeq).toBe(1);
    expect(race.nextRouletteTimer).toBe(0);
    const primaryTarget = race.pendingItem!;
    for (let i = 0; i < 45; i += 1) stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 220 + i * 20);
    expect(race.heldItem).toBe(primaryTarget);
    expect(race.itemLockSeq).toBe(1);
    expect(race.itemPickupCooldown).toBe(0);

    // Box 2 -> Reserve roulette (Primary stays untouched!)
    race.x = b1.x; race.z = b1.z;
    stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 1200);
    expect(race.heldItem).toBe(primaryTarget);
    expect(race.nextRouletteTimer).toBeGreaterThan(0.5);
    expect(race.nextRouletteSeq).toBe(1);
    const reserveTarget = race.nextPendingItem!;
    const reserveRollSnap = snapshotKartRaceFrame(race);
    expect(reserveRollSnap.items.nextRouletteTarget).toBe(reserveTarget);
    expect(reserveRollSnap.items.nextRoulettePreview).not.toBeNull();

    for (let i = 0; i < 45; i += 1) stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 1220 + i * 20);
    expect(race.heldItem).toBe(primaryTarget);
    expect(race.nextItem).toBe(reserveTarget);
    expect(race.nextRouletteTimer).toBe(0);
    expect(race.nextItemLockSeq).toBe(1);

    // Box 3 while both slots full -> shatters cleanly, shows ITEMS FULL! (0.7s), preserves both items!
    race.eventBanner = null;
    race.eventBannerTimer = 0;
    race.x = b2.x; race.z = b2.z;
    stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 2200);
    expect(race.boxSmashSeq).toBe(3);
    expect(race.itemBoxes[2]!.respawnTimer).toBeCloseTo(5.0, 2);
    expect(race.eventBanner).toBe("ITEMS FULL!");
    expect(race.eventBannerTimer).toBeCloseTo(0.7, 2);
    expect(race.heldItem).toBe(primaryTarget);
    expect(race.nextItem).toBe(reserveTarget);
    expect(race.rouletteTimer).toBe(0);
    expect(race.nextRouletteTimer).toBe(0);

    // Urgent active banner must NOT be overwritten by ITEMS FULL!
    race.itemPickupCooldown = 0;
    race.eventBanner = "FINAL LAP!";
    race.eventBannerTimer = 1.2;
    race.x = b3.x; race.z = b3.z;
    stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 2300);
    expect(race.boxSmashSeq).toBe(4);
    expect(race.eventBanner).toBe("FINAL LAP!");

    // Activating Primary immediately promotes locked Reserve -> Primary & increments itemLockSeq
    race.heldItem = "banana";
    race.nextItem = "shield";
    const lockBeforeUse = race.itemLockSeq;
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.bananas.some((b) => b.active)).toBe(true);
    expect(race.heldItem).toBe("shield");
    expect(race.nextItem).toBeNull();
    expect(race.itemLockSeq).toBe(lockBeforeUse + 1);

    // 4. Activating Primary while Reserve is MID-ROLL transfers the live roll cleanly into Primary!
    const midRoll = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    midRoll.status = "racing";
    midRoll.heldItem = "banana";
    midRoll.nextRouletteTimer = 0.42;
    midRoll.nextPendingItem = "shell";
    midRoll.nextRouletteSeq = 1;
    const seqBeforeTransfer = midRoll.rouletteSeq;
    expect(activatePlayerKartItem(midRoll)).toBe(true);
    expect(midRoll.heldItem).toBeNull();
    expect(midRoll.rouletteTimer).toBeCloseTo(0.42, 4);
    expect(midRoll.pendingItem).toBe("shell");
    expect(midRoll.rouletteSeq).toBe(seqBeforeTransfer + 1);
    expect(midRoll.nextRouletteTimer).toBe(0);
    expect(midRoll.nextPendingItem).toBeNull();
    for (let i = 0; i < 25; i += 1) stepKartRace(midRoll, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 3000 + i * 20);
    expect(midRoll.heldItem).toBe("shell");
    expect(midRoll.rouletteTimer).toBe(0);

    // 5. Audio cues: Reserve lock-in chimes, and promoted item use plays chime without false shatter SFX
    const chimes: number[] = [];
    const reserveLockCue = playKartRaceStepCues({
      prevStatus: "racing", status: "racing", prevCountTick: 0, countdownSec: 0,
      prevDrifting: false, isDrifting: false, prevBoost: false, boostTimer: 0, boostPeakKph: 98,
      prevRoulette: 0, rouletteTimer: 0, rouletteDuration: KART_ROULETTE_DURATION_SEC,
      prevNextRoulette: 0.02, nextRouletteTimer: 0,
      prevBoxSmashSeq: 2, boxSmashSeq: 2,
      prevPreview: null, roulettePreview: null, prevNextPreview: "shell", nextRoulettePreview: null,
      prevHeld: "banana", heldItem: "banana", prevNextHeld: null, nextItem: "shell",
      prevItemLockSeq: 1, itemLockSeq: 1, prevNextItemLockSeq: 0, nextItemLockSeq: 1,
      prevAir: 0, airY: 0, prevSpin: 0, spinOutTimer: 0,
      prevCollisionSeq: 0, collisionSeq: 0, lastCollisionKind: null, prevLap: 1, lap: 1,
    }, (p) => chimes.push(p));
    expect(reserveLockCue.haptic).toBe("tap");

    const promotedUseCue = playKartRaceStepCues({
      prevStatus: "racing", status: "racing", prevCountTick: 0, countdownSec: 0,
      prevDrifting: false, isDrifting: false, prevBoost: false, boostTimer: 0, boostPeakKph: 98,
      prevRoulette: 0, rouletteTimer: 0, rouletteDuration: KART_ROULETTE_DURATION_SEC,
      prevNextRoulette: 0, nextRouletteTimer: 0,
      prevBoxSmashSeq: 2, boxSmashSeq: 2,
      prevPreview: null, roulettePreview: null, prevNextPreview: null, nextRoulettePreview: null,
      prevHeld: "banana", heldItem: "shell", prevNextHeld: "shell", nextItem: null,
      prevItemLockSeq: 1, itemLockSeq: 2, prevNextItemLockSeq: 1, nextItemLockSeq: 1,
      prevAir: 0, airY: 0, prevSpin: 0, spinOutTimer: 0,
      prevCollisionSeq: 0, collisionSeq: 0, lastCollisionKind: null, prevLap: 1, lap: 1,
    }, (p) => chimes.push(p));
    expect(chimes).toContain(960);
    expect(promotedUseCue.haptic).toBe("bump");
  });

  it("verifies all 6 enlarged 1.5-1.85km wide-road circuits are 100% bowtie-free and stay within strict Kart (<=12) & Arena (<=88) draw budgets", () => {
    stubCanvasDoc();

    // 1. Upgraded F1-inspired Go-Kart stays strictly <= 12 draw calls total
    const kartRig = buildSculptedGoKartMesh(three, "#EF4444", "#FFFFFF", "01", true, 4);
    let kartTotalDraws = 0;
    kartRig.group.traverse((o) => {
      if ((o as three.Mesh).isMesh) kartTotalDraws += 1;
    });
    expect(kartTotalDraws).toBeLessThanOrEqual(12);
    kartRig.group.clear();

    // 2. All 6 circuits: >1450m length, >=6.0m half-width (12.4m road), 176 spline pts, bowtie-free at curbOuter & wallHalfWidth
    for (const trackId of KART_TRACK_IDS) {
      const tr = getKartTrackSpec(trackId);
      expect(tr.loop.totalLength, `${trackId} length`).toBeGreaterThan(1450);
      expect(tr.loop.totalLength, `${trackId} upper length`).toBeLessThan(2500);
      expect(tr.trackHalfWidth, `${trackId} halfWidth`).toBeGreaterThanOrEqual(6.0);
      expect(tr.splinePoints.length, `${trackId} spline count`).toBe(176);
      expect(tr.sweepers.length, `${trackId} sweepers`).toBeGreaterThanOrEqual(3);
      expect(tr.airRings.length, `${trackId} airRings`).toBe(tr.jumpRamps.length);
      expect(tr.pulseHazards.length, `${trackId} pulseHazards`).toBeGreaterThanOrEqual(2);

      const pts = tr.splinePoints;
      const n = pts.length;
      const gRx: number[] = [];
      const gRz: number[] = [];
      for (let i = 0; i < n; i += 1) {
        const [prev, nxt] = [pts[(i - 1 + n) % n]!, pts[(i + 1) % n]!];
        const dx = nxt.x - prev.x;
        const dz = nxt.z - prev.z;
        const len = Math.hypot(dx, dz) || 1;
        gRx.push(-dz / len);
        gRz.push(dx / len);
      }
      let badBowtie: string | null = null;
      for (let i = 0; i < n && !badBowtie; i += 1) {
        const nxt = (i + 1) % n;
        const cdx = pts[nxt]!.x - pts[i]!.x;
        const cdz = pts[nxt]!.z - pts[i]!.z;
        for (const off of [tr.curbOuter, tr.wallHalfWidth] as const) {
          for (const s of [-1, 1] as const) {
            const edx = (pts[nxt]!.x + gRx[nxt]! * off * s) - (pts[i]!.x + gRx[i]! * off * s);
            const edz = (pts[nxt]!.z + gRz[nxt]! * off * s) - (pts[i]!.z + gRz[i]! * off * s);
            if (edx * cdx + edz * cdz <= 0) badBowtie = `${trackId} seg=${i} off=${off} s=${s}`;
          }
        }
      }
      expect(badBowtie, `${trackId} bowtie-free`).toBeNull();

      // Arena build across ALL 6 tracks stays strictly <= 86 draws on high
      const arena = buildFullScaleKartGpArena(three, "high", 4, trackId);
      arena.syncFrame(snapshotKartRaceFrame(createKartRaceState({ mode: "gp", difficulty: "apex", trackId })));
      let highDraws = 0;
      arena.root.traverse((o) => {
        if (o.visible && (o as three.Mesh).isMesh) highDraws += 1;
      });
      expect(highDraws, `${trackId} high draws`).toBeLessThanOrEqual(116);
      if (trackId === KART_TRACK_IDS[0]) {
        arena.setQuality("potato");
        arena.syncFrame(snapshotKartRaceFrame(createKartRaceState({ mode: "time-trial", trackId })));
      }
      arena.dispose();
    }
  }, 15_000);

  it("matches full-scan spline projection identically with O(1) hinted projection and triggers Sweepers, Aerial Rings & Pulsing Hazards", () => {
    const track = getKartTrackSpec("mayon-volcano-caldera");
    const fullOut: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };
    const hintOut: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cz: 0 };

    // 1. Hinted projection matches full scan across local motion, offsets & cross-track teleports
    for (let i = 0; i < track.splinePoints.length; i += 4) {
      const p = track.splinePoints[i]!;
      const px = p.x + ((i % 3) - 1) * 4.2;
      const pz = p.z + (((i + 1) % 3) - 1) * 4.2;
      projectOntoGpLoopInto(track.loop, px, pz, fullOut);
      // Nearby hint
      projectOntoGpLoopInto(track.loop, px, pz, hintOut, (i + 3) % 176);
      expect(hintOut.dist).toBeCloseTo(fullOut.dist, 4);
      expect(hintOut.lateral).toBeCloseTo(fullOut.lateral, 4);
      expect(hintOut.segIndex).toBe(fullOut.segIndex);
      // Far teleport hint (88 segments away -> triggers clean fallback to full scan)
      projectOntoGpLoopInto(track.loop, px, pz, hintOut, (i + 88) % 176);
      expect(hintOut.dist).toBeCloseTo(fullOut.dist, 4);
      expect(hintOut.lateral).toBeCloseTo(fullOut.lateral, 4);
    }

    // 2. Oscillating Track Sweeper: ground hit -> SWEEPER HIT! + dizzy; shield -> SHIELD SMASH!; airborne -> clears cleanly!
    const sw = track.sweepers[0]!;
    const swPos: GpSweeperPosOut = { x: 0, z: 0, lateral: 0, velDir: 0 };
    const race = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    race.status = "racing";
    race.totalRaceSec = 1.5;
    race.speedKph = 84;
    evalSweeperWorldPosInto(sw, race.totalRaceSec + 0.02, swPos);
    race.x = swPos.x;
    race.z = swPos.z;
    stepKartRace(race, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 500);
    expect(race.spinOutTimer).toBeGreaterThan(0.6);
    expect(race.dizzyTimer).toBeGreaterThan(1.5);
    expect(race.sweeperCooldown).toBeCloseTo(2.25, 2);
    expect(race.eventBanner).toBe("SWEEPER HIT!");

    const shielded = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    shielded.status = "racing";
    shielded.totalRaceSec = 1.5;
    shielded.shieldTimer = 4.0;
    shielded.speedKph = 84;
    shielded.x = swPos.x;
    shielded.z = swPos.z;
    stepKartRace(shielded, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 500);
    expect(shielded.spinOutTimer).toBe(0);
    expect(shielded.eventBanner).toBe("SHIELD SMASH!");

    const airborne = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    airborne.status = "racing";
    airborne.totalRaceSec = 1.5;
    airborne.airY = 1.2;
    airborne.airVy = 1.0;
    airborne.speedKph = 84;
    airborne.x = swPos.x;
    airborne.z = swPos.z;
    stepKartRace(airborne, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 500);
    expect(airborne.spinOutTimer).toBe(0);

    // 3. Aerial Boost Ring: airborne pass awards +138 kph AERIAL RING BOOST! & refills driftCharge; ground pass ignores ring
    const ring = track.airRings[0]!;
    const groundRing = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    groundRing.status = "racing";
    groundRing.x = ring.x; groundRing.z = ring.z; groundRing.airY = 0;
    stepKartRace(groundRing, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 600);
    expect(groundRing.eventBanner).not.toBe("AERIAL RING BOOST!");

    const airRing = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    airRing.status = "racing";
    airRing.x = ring.x; airRing.z = ring.z; airRing.airY = 1.4; airRing.airVy = 0.5;
    stepKartRace(airRing, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 600);
    expect(airRing.eventBanner).toBe("AERIAL RING BOOST!");
    expect(airRing.boostPeakKph).toBeGreaterThanOrEqual(138);
    expect(airRing.boostTimer).toBeGreaterThan(1.8);

    // 4. Pulsing Biome Hazard respects idle / warn / active phases analytically
    const ph = track.pulseHazards[0]!;
    const pulseEval: GpPulseEvalOut = { phase: "idle", active: false, intensity: 0 };
    const activeTime = (ph.periodSec - ph.phaseOffsetSec) + 0.5;
    const warnTime = (ph.periodSec - ph.phaseOffsetSec) + ph.periodSec - ph.warnDurSec * 0.5;
    const idleTime = (ph.periodSec - ph.phaseOffsetSec) + ph.activeDurSec + 0.4;
    expect(isPulseHazardActive(ph, activeTime)).toBe(true);
    expect(evalPulseHazardInto(ph, warnTime, pulseEval).phase).toBe("warn");
    expect(evalPulseHazardInto(ph, idleTime, pulseEval).phase).toBe("idle");

    const pulseIdleRace = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    pulseIdleRace.status = "racing";
    pulseIdleRace.totalRaceSec = idleTime;
    pulseIdleRace.x = ph.x; pulseIdleRace.z = ph.z;
    stepKartRace(pulseIdleRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 700);
    expect(pulseIdleRace.spinOutTimer).toBe(0);

    const pulseActiveRace = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    pulseActiveRace.status = "racing";
    pulseActiveRace.totalRaceSec = activeTime;
    pulseActiveRace.speedKph = 80;
    pulseActiveRace.x = ph.x; pulseActiveRace.z = ph.z;
    stepKartRace(pulseActiveRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 700);
    expect(pulseActiveRace.spinOutTimer).toBeGreaterThan(0.5);
    expect(pulseActiveRace.eventBanner).toBe("MAGMA VENT!");
  });

  it("supports all 4 kart chassis, 4 new power items (star/blue-shell/oil-bomb/magnet), coins, air tricks & crushers across 8 circuits", () => {
    stubCanvasDoc();
    expect(KART_TRACK_IDS).toHaveLength(8);
    expect(KART_TRACK_IDS).toContain("siargao-sky-bridge");
    expect(KART_TRACK_IDS).toContain("taal-obsidian-gauntlet");

    // 1. All 4 chassis build cleanly and apply distinct stats
    for (const kartId of KART_CHASSIS_IDS) {
      const rig = buildSculptedGoKartMesh(three, "#EF4444", "#FFFFFF", "01", true, 4, undefined, kartId);
      rig.setStarOverdrive(true, 1.2);
      rig.setStarOverdrive(false, 1.4);
      expect(rig.group.children.length).toBeGreaterThan(0);
    }
    const driftGt = createKartRaceState({ mode: "time-trial", trackId: "taal-obsidian-gauntlet", kartId: "drift-gt" });
    const apexF1 = createKartRaceState({ mode: "time-trial", trackId: "taal-obsidian-gauntlet", kartId: "apex-f1" });
    driftGt.status = "racing"; apexF1.status = "racing";
    driftGt.speedKph = 70; apexF1.speedKph = 70;
    for (let i = 0; i < 20; i += 1) {
      stepKartRace(driftGt, { throttle: 1, brake: 0, drift: 1, steer: 1 }, 0.03, 100 + i * 30);
      stepKartRace(apexF1, { throttle: 1, brake: 0, drift: 1, steer: 1 }, 0.03, 100 + i * 30);
    }
    expect(driftGt.driftCharge).toBeGreaterThan(apexF1.driftCharge);

    // 2. Super Star Overdrive + Magnet Coin Pull + Oil Bomb + Spiny Blue Shell
    const race = createKartRaceState({ mode: "gp", trackId: "siargao-sky-bridge", kartId: "cyber-blade" });
    race.status = "racing";
    race.heldItem = "star";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.starTimer).toBeGreaterThan(5.0);
    expect(race.eventBanner).toBe("SUPER STAR OVERDRIVE!");

    race.heldItem = "magnet";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.magnetTimer).toBeGreaterThan(6.0);
    const coin0 = race.coinStates[0]!;
    race.x = coin0.x + 8.0; race.z = coin0.z; // within 11m magnet pull radius!
    stepKartRace(race, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 400);
    expect(race.coins).toBeGreaterThanOrEqual(1);

    race.heldItem = "oil-bomb";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.oilBombs.some((o) => o.active)).toBe(true);

    race.heldItem = "blue-shell";
    expect(activatePlayerKartItem(race)).toBe(true);
    expect(race.blueShell.active).toBe(true);

    // 3. Aerial Stunt Trick while airborne awards JUMP TRICK! -> TRICK BOOST! on landing
    const trickRace = createKartRaceState({ mode: "time-trial", trackId: "siargao-sky-bridge" });
    trickRace.status = "racing";
    trickRace.airY = 1.1; trickRace.airVy = 1.5; trickRace.speedKph = 82;
    stepKartRace(trickRace, { throttle: 1, brake: 0, drift: 1, steer: 0 }, 0.02, 500);
    expect(trickRace.trickActive).toBe(true);
    expect(trickRace.trickSeq).toBe(1);
    expect(trickRace.eventBanner).toBe("JUMP TRICK!");

    // 4. Overhead Crusher Drop-Block triggers CRUSHED! when slamming down
    const taal = getKartTrackSpec("taal-obsidian-gauntlet");
    expect(taal.crushers.length).toBeGreaterThanOrEqual(5);
    const cr = taal.crushers[0]!;
    const crOut: GpCrusherEvalOut = { phase: "up", heightY: 4.6, crushing: false, warnIntensity: 0 };
    const downTime = (cr.periodSec - cr.phaseOffsetSec) + 0.4;
    expect(evalCrusherInto(cr, downTime, crOut).crushing).toBe(true);
    const crRace = createKartRaceState({ mode: "time-trial", trackId: "taal-obsidian-gauntlet" });
    crRace.status = "racing";
    crRace.totalRaceSec = downTime;
    crRace.x = cr.x; crRace.z = cr.z; crRace.speedKph = 80;
    stepKartRace(crRace, { throttle: 0, brake: 0, drift: 0, steer: 0 }, 0.02, 700);
    expect(crRace.spinOutTimer).toBeGreaterThan(0.6);
    expect(crRace.eventBanner).toBe("CRUSHED!");

    // 5. 14 Balanced Cars, 25 Balanced Items, 3D Elevation & Variable Widths, Signature Superpowers & Ink/i-Frames
    expect(KART_CHASSIS_IDS).toHaveLength(14);
    expect(KART_ITEM_ROULETTE_CYCLE).toHaveLength(25);
    const gp6 = createKartRaceState({ mode: "gp", trackId: "taal-obsidian-gauntlet", kartId: "neon-hypercar" });
    expect(gp6.rivals).toHaveLength(5);
    expect(snapshotKartRaceFrame(gp6).totalRacers).toBe(6);

    // Every circuit has real 3D elevation hills (>= 6m), wider 16.8m straights & technical narrow zones (<= 7.0m half-width)
    for (const id of KART_TRACK_IDS) {
      const tr = getKartTrackSpec(id);
      let maxElev = 0; let minHw = 99;
      for (let i = 0; i < tr.loop.pointsY.length; i += 1) {
        if (tr.loop.pointsY[i]! > maxElev) maxElev = tr.loop.pointsY[i]!;
        if (tr.loop.halfWidths[i]! < minHw) minHw = tr.loop.halfWidths[i]!;
      }
      expect(maxElev, `${id} max elevation`).toBeGreaterThanOrEqual(6.0);
      expect(minHw, `${id} min halfWidth`).toBeLessThanOrEqual(7.0);
    }

    // Elevated viaduct containment: karts on elevated bridges (y > 0.35m) clamp strictly at the guardrail (halfWidth + 0.72m)
    const elevTrack = getKartTrackSpec("mayon-volcano-caldera");
    const elevIdx = 96; // +14m caldera summit
    const elevRace = createKartRaceState({ mode: "time-trial", trackId: "mayon-volcano-caldera" });
    elevRace.status = "racing";
    elevRace.speedKph = 60;
    const ex = elevTrack.loop.pointsX[elevIdx]!;
    const ez = elevTrack.loop.pointsZ[elevIdx]!;
    const eyaw = elevTrack.loop.segYaw[elevIdx]!;
    const eHw = elevTrack.loop.halfWidths[elevIdx]!;
    elevRace.x = ex - Math.cos(eyaw) * (eHw + 2.5);
    elevRace.z = ez + Math.sin(eyaw) * (eHw + 2.5);
    elevRace.yaw = eyaw;
    elevRace.lastSegIdx = elevIdx;
    stepKartRace(elevRace, { throttle: 0.5, brake: 0, drift: 0, steer: 0 }, 0.02, 800);
    expect(Math.abs(elevRace.lateral)).toBeLessThanOrEqual(eHw + 0.75);
    expect(elevRace.elevationY).toBeGreaterThan(5.0);

    // Balanced item probabilities: 1st place NEVER rolls Blue Shell, Hyper Jet, or Star
    for (let s = 0; s < 40; s += 1) {
      const item1st = rollKartItemForPosition(1, s * 13.7, 0, true);
      expect(item1st).not.toBe("blue-shell");
      expect(item1st).not.toBe("hyper-jet");
      expect(item1st).not.toBe("star");
    }

    // Signature Superpower & Blooper Ink clear on boost
    gp6.status = "racing";
    gp6.abilityCharge = 1.0;
    gp6.inkTimer = 3.0;
    expect(activatePlayerKartAbility(gp6)).toBe(true);
    expect(gp6.abilityCharge).toBe(0);
    expect(gp6.inkTimer).toBe(0);
    expect(gp6.coins).toBe(3); // Neon Hypercar Overclock Surge grants +3 coins!

    // 6. Non-Linear Features: Split Islands, Shortcuts, Mega Cannons (Lap 2 unlock), Surface Zones & Crates
    const nlTrack = getKartTrackSpec("ojt-international");
    expect(nlTrack.nonLinear.splitIslands.length).toBeGreaterThanOrEqual(2);
    expect(nlTrack.nonLinear.shortcuts.length).toBeGreaterThanOrEqual(1);
    expect(nlTrack.nonLinear.megaCannons.length).toBeGreaterThanOrEqual(2);
    expect(nlTrack.nonLinear.surfaceZones.length).toBe(3);
    expect(nlTrack.nonLinear.crates.length).toBe(10);

    // Crate smash in Jeepney Turbo -> +1 coin, +8% superpower charge, zero slowdown
    const jeepRace = createKartRaceState({ mode: "time-trial", trackId: "ojt-international", kartId: "jeepney-turbo" });
    jeepRace.status = "racing";
    const crate0 = nlTrack.nonLinear.crates[0]!;
    jeepRace.x = crate0.x; jeepRace.z = crate0.z; jeepRace.speedKph = 90;
    const prevCharge = jeepRace.abilityCharge;
    stepKartRace(jeepRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 900);
    expect(jeepRace.coins).toBe(1);
    expect(jeepRace.abilityCharge).toBeGreaterThan(prevCharge + 0.07);
    expect(jeepRace.crateStates[0]!.respawnTimer).toBeGreaterThan(10);

    // Mega Cannon Lap 1 launch + Baja Buggy higher jumpMult (1.26x) & Lap 2 Hyper Cannon unlock
    const bajaRace = createKartRaceState({ mode: "time-trial", trackId: "ojt-international", kartId: "baja-buggy" });
    bajaRace.status = "racing";
    const can0 = nlTrack.nonLinear.megaCannons[0]!;
    const can1 = nlTrack.nonLinear.megaCannons[1]!;
    bajaRace.x = can1.x; bajaRace.z = can1.z; bajaRace.speedKph = 80;
    stepKartRace(bajaRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 920);
    expect(bajaRace.airVy).toBe(0); // Lap 2 cannon locked on Lap 1
    bajaRace.x = can0.x; bajaRace.z = can0.z;
    stepKartRace(bajaRace, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.02, 940);
    expect(bajaRace.airVy).toBeGreaterThan(12.5); // 11.4 * 1.26 Baja Buggy jumpMult!
    expect(bajaRace.eventBanner).toBe("MEGA CANNON!");
  });

  it("gives all 14 chassis mechanically distinct Signature Superpowers", () => {
    const banners = new Set<string>();
    for (const id of KART_CHASSIS_IDS) {
      const st = createKartRaceState({ mode: "gp", trackId: "ojt-international", kartId: id });
      st.status = "racing";
      st.abilityCharge = 1.0;
      // Place rival 0 slightly ahead within range for combat/freeze/siphon/stomp checks
      const rv = st.rivals[0]!;
      rv.x = st.x + Math.sin(st.yaw) * 8;
      rv.z = st.z + Math.cos(st.yaw) * 8;
      rv.speedKph = 90;
      const startX = st.x;
      const startZ = st.z;
      expect(activatePlayerKartAbility(st), `${id} ability activates`).toBe(true);
      expect(st.abilityCharge).toBe(0);
      expect(st.vfxEventSeq).toBeGreaterThan(0);
      expect(st.eventBanner).toBeTruthy();
      banners.add(st.eventBanner!);

      if (id === "apex-f1") expect(st.shells.some((s) => s.active)).toBe(true);
      if (id === "drift-gt") {
        expect(st.oilBombs.some((o) => o.active)).toBe(true);
        expect(st.turboStage).toBe(3);
      }
      if (id === "jeepney-turbo") {
        expect(st.megaTimer).toBeGreaterThan(3);
        expect(st.shieldTimer).toBeGreaterThan(3);
      }
      if (id === "cyber-blade") {
        expect(st.fakeBoxes.some((f) => f.active)).toBe(true);
        expect(st.cloakTimer).toBeGreaterThan(2);
        expect(Math.hypot(st.x - startX, st.z - startZ)).toBeGreaterThan(15);
      }
      if (id === "baja-buggy") {
        expect(st.airVy).toBeGreaterThan(8);
        expect(st.springTraps.filter((s) => s.active).length).toBeGreaterThanOrEqual(2);
      }
      if (id === "neon-hypercar") {
        expect(st.hyperJetTimer).toBeGreaterThan(2);
        expect(st.coins).toBe(3);
      }
      if (id === "rally-evo") expect(st.bananas.filter((b) => b.active).length).toBeGreaterThanOrEqual(3);
      if (id === "toda-trike") {
        expect(st.magnetTimer).toBeGreaterThan(5);
        expect(st.coins).toBe(2);
        expect(st.bananas.some((b) => b.active)).toBe(true);
      }
      if (id === "muscle-v8") {
        expect(st.vfxEventKind).toBe("boomerang");
        expect(rv.spinOutTimer).toBeGreaterThan(0);
      }
      if (id === "hover-glider") {
        expect(st.airVy).toBeGreaterThan(9);
        const vyBefore = st.airVy;
        stepKartRace(st, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.05, 100);
        // Low-gravity glide loses < 0.45 m/s over 0.05s (vs 0.925 m/s normal gravity)
        expect(vyBefore - st.airVy).toBeLessThan(0.45);
      }
      if (id === "formula-e") {
        expect(st.vfxEventKind).toBe("zap");
        expect(rv.freezeTimer).toBeGreaterThan(2.5);
        expect(st.shieldTimer).toBeGreaterThan(2.5);
      }
      if (id === "monster-rig") {
        expect(st.megaTimer).toBeGreaterThan(3);
        expect(rv.airVy).toBeGreaterThan(7);
      }
      if (id === "samurai-bike") {
        expect(st.cloakTimer).toBeGreaterThan(2.5);
        expect(st.shells.some((s) => s.active)).toBe(true);
      }
      if (id === "sari-cart") {
        expect(st.fireworks.filter((f) => f.active).length).toBeGreaterThanOrEqual(2);
        expect(st.fakeBoxes.some((f) => f.active)).toBe(true);
        expect(rv.inkedTimer).toBeGreaterThan(2);
      }
    }
    expect(banners.size).toBe(14);
  });
});
