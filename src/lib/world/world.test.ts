import { describe, expect, it } from "vitest";
import {
  applyGymAction,
  buildGymMinigameResult,
  computeGymRank,
  createGymSimState,
  getGymMinigameByStationId,
  GYM_MINIGAME_LIST,
  JABILI_MINIGAME_LIST,
  releaseGymHold,
  scoreSweetSpot,
  SEVEN_EVELYN_MINIGAME_LIST,
  stepGymSim,
} from "@/lib/world/gym-minigames";
import {
  aabbFromRect,
  circleHitbox,
  SpatialHitboxGrid,
} from "@/lib/world/hitboxes";
import {
  buildJabiliLayoutData,
  JABILI_META,
} from "@/lib/world/interiors/jabili";
import {
  buildMobyGymLayoutData,
  MOBY_GYM_META,
} from "@/lib/world/interiors/moby-gym";
import {
  buildSevenEvelynLayoutData,
  SEVEN_EVELYN_META,
} from "@/lib/world/interiors/seven-evelyn";
import {
  AVATAR_RADIUS,
  buildDeskSlots,
  buildStaticColliders,
  buildWorldHitboxGrid,
  computeDeskTier,
  findNearestInteractable,
  getGroundElevation,
  GROUND_Y,
  isOnInteriorExitMat,
  isShopZoneId,
  JABILI_INTERIOR_BOUNDS,
  MOBY_GYM_INTERIOR_BOUNDS,
  OFFICE_FLOOR_Y,
  pickOjtFortune,
  resolveAvatarMovement,
  resolveInteriorMovement,
  SEVEN_EVELYN_INTERIOR_BOUNDS,
  SHOP_INTERIOR_BOUNDS,
  SHOP_INTERIOR_WORLD_BOUNDS,
  toInteriorWorldBounds,
  WORLD_ZONES,
} from "@/lib/world/layout";
import { getSkyPalette, resolveSkyPhaseFromHour } from "@/lib/world/sky";
import { from3dX, from3dZ, to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldMemberSnapshot } from "@/lib/world/types";

function makeMember(
  id: string,
  hours: number,
  required = 486,
): WorldMemberSnapshot {
  return {
    id,
    fullName: `Intern ${id}`,
    firstName: `Intern`,
    avatarUrl: null,
    headline: "IT Intern",
    role: "member",
    totalRenderedHours: hours,
    requiredHours: required,
    percentComplete: Math.min(100, (hours / required) * 100),
    deskTier: computeDeskTier(hours, required),
    shiftStatus: "clocked_in",
    todayTimeIn: "08:00",
    todayTimeOut: null,
    todayBreakMinutes: 60,
    todayDayStatus: "regular",
    todayRenderedHours: 0,
    todaySummary: "",
    loggedDaysCount: 10,
  };
}

describe("world desk tiers & layout", () => {
  it("computes progressive desk gear tiers from rendered hours", () => {
    expect(computeDeskTier(0, 486)).toBe(0);
    expect(computeDeskTier(55, 486)).toBe(1);
    expect(computeDeskTier(160, 486)).toBe(2);
    expect(computeDeskTier(320, 486)).toBe(3);
    expect(computeDeskTier(486, 486)).toBe(4);
    expect(computeDeskTier(510, 486)).toBe(4);
  });

  it("provisions at least 4 desks for small cohorts and maps members cleanly", () => {
    const solo = buildDeskSlots([makeMember("u1", 100)]);
    expect(solo).toHaveLength(4);
    expect(solo[0]?.memberId).toBe("u1");
    expect(solo[1]?.memberId).toBeNull();

    const fullTeam = buildDeskSlots(
      Array.from({ length: 10 }, (_, idx) => makeMember(`u${idx}`, idx * 50)),
    );
    expect(fullTeam).toHaveLength(10);
    expect(fullTeam[9]?.memberId).toBe("u9");
  });

  it("blocks movement through walls and desk colliders while allowing wall-sliding", () => {
    const desks = buildDeskSlots([makeMember("u1", 80)]);
    const colliders = buildStaticColliders(desks);

    // Pushing into cottage north wall clamps cleanly outside collider
    const clampedTop = resolveAvatarMovement(700, 130, 12, -50, colliders);
    expect(clampedTop.x).toBe(712);
    expect(clampedTop.y).toBeGreaterThanOrEqual(120);

    // Pushing directly into desk 0 blocks Y while allowing X slide (and stays clear of desk edge)
    const desk0 = desks[0]!;
    const hitDesk = resolveAvatarMovement(
      desk0.seatX,
      desk0.y + desk0.h + 18,
      10,
      -30,
      colliders,
    );
    expect(hitDesk.x).toBeCloseTo(desk0.seatX + 10, 1);
    expect(hitDesk.y).toBeGreaterThanOrEqual(desk0.y + desk0.h - 2 + AVATAR_RADIUS - 0.1);
  });

  it("slides smoothly around circular hitboxes, depenetrates cleanly, and keeps all interact points unobstructed", () => {
    const members = Array.from({ length: 12 }, (_, i) => makeMember(`u${i}`, i * 45));
    const desks = buildDeskSlots(members);
    const grid = buildWorldHitboxGrid(desks);

    // Every zone interactPoint and every desk interact point must be 100% collision-free!
    for (const zone of WORLD_ZONES) {
      expect(
        grid.overlapsCircle(zone.interactPoint.x, zone.interactPoint.y, AVATAR_RADIUS),
        `Zone ${zone.id} interactPoint overlaps a hitbox`,
      ).toBe(false);
    }
    for (const desk of desks) {
      expect(
        grid.overlapsCircle(desk.interactX, desk.interactY, AVATAR_RADIUS),
        `Desk ${desk.index} interact point overlaps a hitbox`,
      ).toBe(false);
    }

    // Smooth curved deflection around circular Wishing Pond at (900, 818), r = 74
    const pondSlide = resolveAvatarMovement(940, 728, -5, 25, grid);
    expect(Math.hypot(pondSlide.x - 900, pondSlide.y - 818)).toBeGreaterThanOrEqual(
      74 + AVATAR_RADIUS - 0.5,
    );

    // Iterative depenetration: avatar trapped inside an interior obstacle gets cleanly ejected!
    const rackGrid = new SpatialHitboxGrid(
      [aabbFromRect(-4.73, 0.07, 1.76, 1.52), circleHitbox(3.85, -1.65, 0.26)],
      SHOP_INTERIOR_WORLD_BOUNDS,
      2.0,
    );
    const ejected = resolveInteriorMovement(-3.4, 0.8, 0.1, 0, rackGrid);
    expect(rackGrid.overlapsCircle(ejected.x, ejected.z, 0.35)).toBe(false);
  });

  it("detects nearest interactable zone and teammate desk accurately", () => {
    const member = makeMember("u1", 200);
    const desks = buildDeskSlots([member]);
    const map = new Map([[member.id, member]]);

    const coffee = WORLD_ZONES.find((z) => z.id === "coffee-bar")!;
    const nearCoffee = findNearestInteractable(
      coffee.interactPoint.x,
      coffee.interactPoint.y,
      desks,
      map,
    );
    expect(nearCoffee?.kind).toBe("zone");
    expect(nearCoffee?.id).toBe("coffee-bar");

    const nearDesk = findNearestInteractable(
      desks[0]!.seatX,
      desks[0]!.seatY,
      desks,
      map,
    );
    expect(nearDesk?.kind).toBe("desk");
    expect(nearDesk?.id).toBe("u1");
  });
});

describe("world Manila sky phases", () => {
  it("maps Asia/Manila decimal hours to dawn, day, uwian, and night", () => {
    expect(resolveSkyPhaseFromHour(6.5)).toBe("dawn");
    expect(resolveSkyPhaseFromHour(11.0)).toBe("day");
    expect(resolveSkyPhaseFromHour(17.0)).toBe("uwian");
    expect(resolveSkyPhaseFromHour(21.5)).toBe("night");
    expect(resolveSkyPhaseFromHour(3.0)).toBe("night");
  });

  it("returns night flag and luminous 3D lighting params accurately for explicit preview moods", () => {
    const night = getSkyPalette("night");
    const day = getSkyPalette("day");
    expect(night.isNight).toBe(true);
    expect(night.pendantIntensity).toBeGreaterThan(day.pendantIntensity);
    expect(night.lanternIntensity).toBeGreaterThan(day.lanternIntensity);
    expect(night.ambientIntensity).toBeGreaterThanOrEqual(0.5);
    expect(day.isNight).toBe(false);
    expect(getSkyPalette("uwian").label).toContain("Sunset");
  });

  it("round-trips 2D logical coordinates to 3D meters cleanly, walks out to plaza, and computes ground height", () => {
    expect(from3dX(to3dX(900))).toBeCloseTo(900, 4);
    expect(from3dZ(to3dZ(620))).toBeCloseTo(620, 4);
    expect(pickOjtFortune(0).length).toBeGreaterThan(10);

    // Ground height cleanly matches indoor cottage deck vs outdoor grass
    expect(getGroundElevation(900, 300)).toBe(OFFICE_FLOOR_Y);
    expect(getGroundElevation(900, 900)).toBe(GROUND_Y);

    // Central south doorway (x=900) allows walking smoothly from cottage out to the plaza!
    const colliders = buildStaticColliders(buildDeskSlots([makeMember("u1", 100)]));
    const steppedOut = resolveAvatarMovement(900, 575, 0, 35, colliders);
    expect(steppedOut.y).toBe(610);

    // All 4 town landmarks and utility zones exist in WORLD_ZONES
    const ids = new Set(WORLD_ZONES.map((z) => z.id));
    expect(ids.has("whiteboard")).toBe(true);
    expect(ids.has("mailbox")).toBe(true);
    expect(ids.has("gym")).toBe(true);
    expect(ids.has("jabili")).toBe(true);
    expect(ids.has("starsbak")).toBe(true);
    expect(ids.has("seven-evelyn")).toBe(true);
    expect(isShopZoneId("jabili")).toBe(true);
    expect(isShopZoneId("starsbak")).toBe(true);
    expect(isShopZoneId("seven-evelyn")).toBe(true);
    expect(isShopZoneId("gym")).toBe(true);
    expect(isShopZoneId("coffee-bar")).toBe(false);
  });

  it("resolves Animal Crossing shop interior movement, counter collisions, and exit doorway mat", () => {
    const counterCollider = [{ x: -3.2, y: -2.95, w: 6.4, h: 2.05 }];
    // Blocked from walking through the service counter while sliding sideways cleanly
    const againstCounter = resolveInteriorMovement(0, -0.5, 0.8, -1.5, counterCollider);
    expect(againstCounter.x).toBeCloseTo(0.8, 3);
    expect(againstCounter.z).toBeGreaterThan(-0.9);

    // Clamps cleanly within room walls
    const clampedWall = resolveInteriorMovement(5.0, 0, 2.0, 0, []);
    expect(clampedWall.x).toBe(SHOP_INTERIOR_BOUNDS.maxX);

    // Detects stepping onto the glowing South Exit Welcome Mat
    expect(isOnInteriorExitMat(0, SHOP_INTERIOR_BOUNDS.exitThresholdZ + 0.05)).toBe(true);
    expect(isOnInteriorExitMat(3.5, SHOP_INTERIOR_BOUNDS.exitThresholdZ + 0.05)).toBe(false);
    expect(isOnInteriorExitMat(0, SHOP_INTERIOR_BOUNDS.spawnZ)).toBe(false);
  });

  it("validates expanded Moby Gym hitboxes, unobstructed turf/stations, and branding", () => {
    expect(MOBY_GYM_META.title).toBe("Moby Gym");
    expect(WORLD_ZONES.find((z) => z.id === "gym")?.label).toBe("Enter Moby Gym");

    const { hitboxes, stations } = buildMobyGymLayoutData();
    const grid = new SpatialHitboxGrid(
      hitboxes,
      toInteriorWorldBounds(MOBY_GYM_INTERIOR_BOUNDS),
      2.0,
    );

    // Spawn point & all 12 interactive stations (9 workout machines + seat + counter + exit) must be collision-free!
    expect(stations).toHaveLength(12);
    const workoutStations = stations.filter((s) => s.kind === "workout");
    expect(workoutStations).toHaveLength(GYM_MINIGAME_LIST.length);
    expect(stations.some((s) => s.label === "Barbell Bench Press")).toBe(true);
    expect(stations.some((s) => s.label === "Incline Dumbbell Press")).toBe(true);
    expect(stations.some((s) => s.label === "Seated Dumbbell Bicep Curls")).toBe(true);
    expect(
      grid.overlapsCircle(
        MOBY_GYM_INTERIOR_BOUNDS.spawnX,
        MOBY_GYM_INTERIOR_BOUNDS.spawnZ,
        0.36,
      ),
    ).toBe(false);
    for (const st of stations) {
      expect(
        grid.overlapsCircle(st.interactX, st.interactZ, 0.36),
        `Moby Gym station ${st.id} interact point overlaps hitbox`,
      ).toBe(false);
      if (st.unseatX !== undefined && st.unseatZ !== undefined) {
        expect(
          grid.overlapsCircle(st.unseatX, st.unseatZ, 0.36),
          `Moby Gym station ${st.id} unseat point overlaps hitbox`,
        ).toBe(false);
      }
      if (st.kind === "workout") {
        const spec = getGymMinigameByStationId(st.id);
        expect(spec?.id, `Missing mini-game spec for ${st.id}`).toBe(st.minigameId);
      }
    }

    // Center sprint turf walkway under the Cable Crossover bridge (x=0, z=4.5 -> -3.5) is clear
    const underBridge = resolveInteriorMovement(
      0,
      -1.0,
      0,
      -2.2,
      grid,
      0.36,
      MOBY_GYM_INTERIOR_BOUNDS,
    );
    expect(underBridge.z).toBeCloseTo(-3.2, 3);

    // Moby Gym expanded exit mat triggers cleanly at south doorway
    expect(
      isOnInteriorExitMat(0, MOBY_GYM_INTERIOR_BOUNDS.exitThresholdZ + 0.05, MOBY_GYM_INTERIOR_BOUNDS),
    ).toBe(true);
    expect(
      isOnInteriorExitMat(0, MOBY_GYM_INTERIOR_BOUNDS.spawnZ, MOBY_GYM_INTERIOR_BOUNDS),
    ).toBe(false);
  });

  it("scores and simulates all Wii-style Moby Gym mini-game mechanics cleanly", () => {
    expect(scoreSweetSpot(0.5, 0.5, 0.1, 0.23)).toBe("perfect");
    expect(scoreSweetSpot(0.68, 0.5, 0.1, 0.23)).toBe("good");
    expect(scoreSweetSpot(0.95, 0.5, 0.1, 0.23)).toBe("miss");
    expect(computeGymRank(92)).toBe("S");
    expect(computeGymRank(72)).toBe("A");
    expect(computeGymRank(45)).toBe("B");

    const sampleRes = buildGymMinigameResult("squat-bench", 96.4, "5/5 reps");
    expect(sampleRes.rank).toBe("S");
    expect(sampleRes.scorePercent).toBe(96);
    expect(sampleRes.title).toBe("Barbell Bench Press");
    expect(sampleRes.activityText).toContain("Moby Gym");
    expect(buildGymMinigameResult("incline-db-press", 90, "5/5 reps").title).toBe(
      "Incline Dumbbell Press",
    );

    // 1. Timing reps (Olympic Squat/Bench) completes in 5 perfect center hits -> S Rank
    const squat = createGymSimState("squat-bench");
    let squatDone: ReturnType<typeof applyGymAction> = {};
    for (let i = 0; i < 5; i += 1) {
      squat.gauge = 0.5;
      squatDone = applyGymAction(squat, "space");
    }
    expect(squatDone.finished?.rank).toBe("S");
    expect(squatDone.finished?.scorePercent).toBe(100);

    // 2. Sprint dash (Turf Prowler Sled) advances trackProgress to 1.0 across 22 alternating strides
    const sled = createGymSimState("turf-sled");
    let sledDone: ReturnType<typeof applyGymAction> = {};
    for (let i = 0; i < 22; i += 1) {
      sledDone = applyGymAction(sled, i % 2 === 0 ? "left" : "right");
    }
    expect(sled.trackProgress).toBe(1);
    expect(sledDone.finished?.rank).toBe("S");

    // 3. Hold & release (Concept2 Row) peaks in sweet spot and completes after 5 sets
    const row = createGymSimState("ergo-row");
    let rowDone: ReturnType<typeof releaseGymHold> = {};
    for (let i = 0; i < 5; i += 1) {
      row.holding = true;
      row.gauge = 0.8;
      rowDone = releaseGymHold(row);
    }
    expect(rowDone.finished?.rank).toBe("S");

    // 4. Balance hold (Mobility stretch) finishes cleanly when timer expires
    const stretch = createGymSimState("mobility-stretch");
    stretch.elapsed = 8.98;
    stretch.inZoneSec = 8.1;
    const stretchDone = stepGymSim(stretch, 0.05);
    expect(stretchDone.finished?.rank).toBe("S");
  });

  it("validates expanded Jabili flagship hitboxes, unobstructed stations, promenade, and mini-games", () => {
    expect(JABILI_META.title).toBe("Jabili");
    expect(JABILI_META.keeperName).toBe("Chef Bee");

    const { hitboxes, stations } = buildJabiliLayoutData();
    const grid = new SpatialHitboxGrid(
      hitboxes,
      toInteriorWorldBounds(JABILI_INTERIOR_BOUNDS),
      2.0,
    );

    // 12 interactive stations (6 mini-game stations + 4 dining/party seats + counter + exit)
    expect(stations).toHaveLength(12);
    const minigameStations = stations.filter((s) => s.kind === "workout");
    expect(minigameStations).toHaveLength(JABILI_MINIGAME_LIST.length);
    expect(stations.some((s) => s.label === "Chickenjoy Fryer Drop")).toBe(true);
    expect(stations.some((s) => s.label === "Unli Gravy Pour")).toBe(true);
    expect(stations.some((s) => s.label === "Yumburger Grill Flip")).toBe(true);
    expect(stations.some((s) => s.label === "Self-Order Rush")).toBe(true);
    expect(stations.some((s) => s.label === "Tray Balance Delivery")).toBe(true);
    expect(stations.some((s) => s.label === "Jabili Bee Dance-Off")).toBe(true);

    // Spawn point & every station interact/unseat point must be 100% collision-free!
    expect(
      grid.overlapsCircle(
        JABILI_INTERIOR_BOUNDS.spawnX,
        JABILI_INTERIOR_BOUNDS.spawnZ,
        0.36,
      ),
    ).toBe(false);
    for (const st of stations) {
      expect(
        grid.overlapsCircle(st.interactX, st.interactZ, 0.36),
        `Jabili station ${st.id} interact point overlaps hitbox`,
      ).toBe(false);
      if (st.unseatX !== undefined && st.unseatZ !== undefined) {
        expect(
          grid.overlapsCircle(st.unseatX, st.unseatZ, 0.36),
          `Jabili station ${st.id} unseat point overlaps hitbox`,
        ).toBe(false);
      }
      if (st.kind === "workout") {
        const spec = getGymMinigameByStationId(st.id);
        expect(spec?.id, `Missing mini-game spec for ${st.id}`).toBe(st.minigameId);
        expect(spec?.shopId).toBe("jabili");
      }
    }

    // Center dining promenade from south entrance to north counter is completely unobstructed!
    const promenade = resolveInteriorMovement(
      0,
      4.5,
      0,
      -7.8,
      grid,
      0.36,
      JABILI_INTERIOR_BOUNDS,
    );
    expect(promenade.z).toBeCloseTo(-3.3, 2);

    // Jabili exit mat triggers cleanly at south doorway
    expect(
      isOnInteriorExitMat(0, JABILI_INTERIOR_BOUNDS.exitThresholdZ + 0.05, JABILI_INTERIOR_BOUNDS),
    ).toBe(true);
    expect(
      isOnInteriorExitMat(0, JABILI_INTERIOR_BOUNDS.spawnZ, JABILI_INTERIOR_BOUNDS),
    ).toBe(false);

    // Simulate Jabili Fryer Drop (timing-reps) & Unli Gravy Pour (hold-release) -> "at Jabili"
    const fryer = createGymSimState("jabili-fryer");
    let fryerDone: ReturnType<typeof applyGymAction> = {};
    for (let i = 0; i < 5; i += 1) {
      fryer.gauge = 0.5;
      fryerDone = applyGymAction(fryer, "space");
    }
    expect(fryerDone.finished?.rank).toBe("S");
    expect(fryerDone.finished?.activityText).toContain("at Jabili");
    expect(fryerDone.finished?.summary).toContain("batches");

    const gravy = createGymSimState("jabili-gravy");
    let gravyDone: ReturnType<typeof releaseGymHold> = {};
    for (let i = 0; i < 5; i += 1) {
      gravy.holding = true;
      gravy.gauge = 0.8;
      gravyDone = releaseGymHold(gravy);
    }
    expect(gravyDone.finished?.rank).toBe("S");
    expect(gravyDone.finished?.summary).toContain("saucers");
  });

  it("validates expanded Seven Evelyn hitboxes, unobstructed aisles/stations, and mini-games", () => {
    expect(SEVEN_EVELYN_META.title).toBe("Seven Evelyn");
    expect(SEVEN_EVELYN_META.keeperName).toBe("Kuya Jun");

    const { hitboxes, stations } = buildSevenEvelynLayoutData();
    const grid = new SpatialHitboxGrid(
      hitboxes,
      toInteriorWorldBounds(SEVEN_EVELYN_INTERIOR_BOUNDS),
      2.0,
    );

    // 11 interactive stations (6 mini-games + 3 dining/bar seats + counter + exit)
    expect(stations).toHaveLength(11);
    const minigameStations = stations.filter((s) => s.kind === "workout");
    expect(minigameStations).toHaveLength(SEVEN_EVELYN_MINIGAME_LIST.length);
    expect(stations.some((s) => s.label === "Slurpee Mountain Swirl")).toBe(true);
    expect(stations.some((s) => s.label === "Siopao Steamer Grab")).toBe(true);
    expect(stations.some((s) => s.label === "City Café Foam Froth")).toBe(true);
    expect(stations.some((s) => s.label === "CLiQQ Bills & Load Rush")).toBe(true);
    expect(stations.some((s) => s.label === "Barcode Scanner Rush")).toBe(true);
    expect(stations.some((s) => s.label === "Midnight Chiller Balance")).toBe(true);

    expect(
      grid.overlapsCircle(
        SEVEN_EVELYN_INTERIOR_BOUNDS.spawnX,
        SEVEN_EVELYN_INTERIOR_BOUNDS.spawnZ,
        0.36,
      ),
    ).toBe(false);
    for (const st of stations) {
      expect(
        grid.overlapsCircle(st.interactX, st.interactZ, 0.36),
        `Seven Evelyn station ${st.id} interact point overlaps hitbox`,
      ).toBe(false);
      if (st.unseatX !== undefined && st.unseatZ !== undefined) {
        expect(
          grid.overlapsCircle(st.unseatX, st.unseatZ, 0.36),
          `Seven Evelyn station ${st.id} unseat point overlaps hitbox`,
        ).toBe(false);
      }
      if (st.kind === "workout") {
        const spec = getGymMinigameByStationId(st.id);
        expect(spec?.id, `Missing mini-game spec for ${st.id}`).toBe(st.minigameId);
        expect(spec?.shopId).toBe("seven-evelyn");
      }
    }

    // Center convenience store boulevard from south entrance to north checkout counter is clear!
    const boulevard = resolveInteriorMovement(
      0,
      4.5,
      0,
      -7.8,
      grid,
      0.36,
      SEVEN_EVELYN_INTERIOR_BOUNDS,
    );
    expect(boulevard.z).toBeCloseTo(-3.3, 2);

    // West snack aisle between Gondola A and Gondola B (x = -5.05) is cleanly walkable!
    const aisleWalk = resolveInteriorMovement(
      -5.05,
      2.2,
      0,
      -4.6,
      grid,
      0.36,
      SEVEN_EVELYN_INTERIOR_BOUNDS,
    );
    expect(aisleWalk.z).toBeCloseTo(-2.4, 2);

    // Exit mat triggers cleanly at south doorway
    expect(
      isOnInteriorExitMat(
        0,
        SEVEN_EVELYN_INTERIOR_BOUNDS.exitThresholdZ + 0.05,
        SEVEN_EVELYN_INTERIOR_BOUNDS,
      ),
    ).toBe(true);

    // Simulate Slurpee Mountain Swirl (hold-release) & Barcode Scanner Rush (alternating-rhythm)
    const slurpee = createGymSimState("sev-slurpee");
    let slurpeeDone: ReturnType<typeof releaseGymHold> = {};
    for (let i = 0; i < 5; i += 1) {
      slurpee.holding = true;
      slurpee.gauge = 0.8;
      slurpeeDone = releaseGymHold(slurpee);
    }
    expect(slurpeeDone.finished?.rank).toBe("S");
    expect(slurpeeDone.finished?.activityText).toContain("at Seven Evelyn");
    expect(slurpeeDone.finished?.summary).toContain("cups");

    const scan = createGymSimState("sev-checkout");
    let scanDone: ReturnType<typeof applyGymAction> = {};
    for (let i = 0; i < 10; i += 1) {
      scanDone = applyGymAction(scan, i % 2 === 0 ? "left" : "right");
    }
    expect(scanDone.finished?.rank).toBe("S");
    expect(scanDone.finished?.summary).toContain("scans");
  });
});
