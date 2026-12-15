import { describe, expect, it } from "vitest";
import {
  applyGymAction,
  buildGymMinigameResult,
  computeGymRank,
  createGymSimState,
  getGymMinigameByStationId,
  GYM_MINIGAME_LIST,
  releaseGymHold,
  scoreSweetSpot,
  stepGymSim,
} from "@/lib/world/gym-minigames";
import {
  addCliqqSlip,
  addItemToBasket,
  buyStarsbakMerch,
  checkoutSevenEvelyn,
  claimJabiliOrder,
  clearClaygoTray,
  computeJabiliItemPrice,
  computeStarsbakDrinkPrice,
  consumeTableItem,
  createInitialStoreSession,
  deriveStoreCarryVisual,
  finishMicrowaveHeat,
  formatJabiliItemNote,
  JABILI_LOGO_IMAGE,
  misspellStarsbakName,
  pickUpFromTable,
  placeCarriedOnTable,
  pumpJabiliGravy,
  STARSBAK_LOGO_IMAGE,
  STARSBAK_MERCH_ITEMS,
  STORE_CATALOG,
  submitJabiliOrder,
  submitStarsbakOrder,
  toggleStarsbakCondiment,
  toggleStarsbakLaptop,
  withdrawAtmCash,
} from "@/lib/world/store-experience";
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
  buildStarsbakLayoutData,
  STARSBAK_META,
} from "@/lib/world/interiors/starsbak";
import {
  AVATAR_RADIUS,
  BASKETBALL_COURT_POS,
  BIKER_TAMBAYAN_POS,
  buildDeskSlots,
  buildStaticColliders,
  buildWorldHitboxGrid,
  CAMPFIRE_POS,
  computeDeskTier,
  DRIFT_ARENA_POS,
  EXPRESS_LANES,
  findNearestInteractable,
  getGroundElevation,
  getWorldDistrictName,
  GROUND_Y,
  isOnInteriorExitMat,
  isShopZoneId,
  JABILI_INTERIOR_BOUNDS,
  JEEPNEY_ROUTE_STOPS,
  JEEPNEY_TERMINAL_POS,
  MOBY_GYM_INTERIOR_BOUNDS,
  MOTO_BAY_STALLS,
  OFFICE_FLOOR_Y,
  OFFICE_TOP,
  OUTDOOR_WORLD_BOUNDS,
  OUTER_LAMP_COORDS,
  PETRO_STATION_POS,
  pickOjtFortune,
  POSTE_COORDS,
  resolveAvatarMovement,
  resolveInteriorMovement,
  ROAD_LANES,
  SEVEN_EVELYN_INTERIOR_BOUNDS,
  SHOP_CENTERS,
  SHOP_EXTERIOR_SCALES,
  SHOP_INTERIOR_BOUNDS,
  SHOP_INTERIOR_WORLD_BOUNDS,
  STARSBAK_INTERIOR_BOUNDS,
  STUDIO_LOUNGE_UNSEAT,
  STUDIO_OX,
  STUDIO_OY,
  toInteriorWorldBounds,
  TOWN_CENTER_X,
  TRAFFIC_SIGN_SPECS,
  TRAFFIC_SIGNAL_COORDS,
  VINTAGE_LAMP_COORDS,
  WISHING_POND_POS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  WORLD_ZONES,
} from "@/lib/world/layout";
import {
  generateNpcReplyToMessage,
  NPC_CONVERSATION_SCRIPTS,
  TOWN_NPC_SPECS,
} from "@/lib/world/npc/town-npc-dialogs";
import { WorldPathfinder } from "@/lib/world/pathfinding";
import {
  applyRemoteMovePayload,
  computeShopSpawnOffset,
  createRemoteAvatarFromMove,
  reconcilePresenceState,
} from "@/lib/world/realtime-helpers";
import {
  JEEP_CAPSULE_HALF_LEN,
  JEEP_CAPSULE_RADIUS,
  MOTO_CAPSULE_HALF_LEN,
  MOTO_CAPSULE_RADIUS,
} from "@/lib/world/vehicles/vehicle-hitboxes";
import { getSkyPalette, resolveSkyPhaseFromHour } from "@/lib/world/sky";
import { getRimLightParams } from "@/lib/world/three-graphics";
import {
  createKamoteMotorcycleSpec,
  generateRandomMotorcycleFleet,
  MOTORCYCLE_MODEL_SPECS,
} from "@/lib/world/outdoors/street-motorcycles";
import { getIntersectionSignalPhase } from "@/lib/world/outdoors/street-traffic-signs";
import {
  KAMOTE_RED_LIGHT_TAUNTS,
  pickConflictScript,
} from "@/lib/world/outdoors/traffic-conflicts";
import {
  buildRoadLoopPath,
  EXPRESS_OUTER_CCW_LOOP,
  EXPRESS_OUTER_CW_LOOP,
  INNER_DISTRICT_CW_LOOP,
  OUTER_RING_CCW_LOOP,
  OUTER_RING_CW_LOOP,
  sampleRoadLoop,
  shouldHoldAtSignalStop,
  TOWN_ROAD_LOOP,
} from "@/lib/world/outdoors/vehicle-traffic";
import { from3dX, from3dZ, to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldMemberSnapshot } from "@/lib/world/types";
import {
  createInitialMotoDrivetrain,
  MOTO_DRIVETRAIN_SPECS,
  setMotoDriveMode,
  shiftMotoGear,
  stepMotoDrivetrain,
  toggleMotoFeature,
  toggleMotoHighBeam,
  toggleMotoShiftAssist,
  toggleMotoSignal,
} from "@/lib/world/vehicles/motorcycle-physics";
import {
  normalizeWorldControlSettings,
  resolveControlSlotCoords,
} from "@/lib/world/control-settings";
import { createCurvedTorsoGeometry } from "@/lib/world/avatar/avatar-body-meshes";
import { createAllSculptedHeadGeos } from "@/lib/world/avatar/avatar-head-sculpt";
import { turnedProfile } from "@/lib/world/model-geometry";
import * as THREE from "three";
import {
  resolveRidingMotorcycleCollisions,
  resolveWalkingVehicleCollisions,
} from "@/lib/world/vehicles/vehicle-hitboxes";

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

  it("provisions at least 8 desks for small cohorts and honors preferredDeskIndex cleanly", () => {
    const solo = buildDeskSlots([makeMember("u1", 100)]);
    expect(solo).toHaveLength(8);
    expect(solo[0]?.memberId).toBe("u1");
    expect(solo[1]?.memberId).toBeNull();

    const customDesk = buildDeskSlots([
      { ...makeMember("u1", 100), preferredDeskIndex: 4 },
      makeMember("u2", 80),
    ]);
    expect(customDesk[4]?.memberId).toBe("u1");
    expect(customDesk[0]?.memberId).toBe("u2");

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
    const clampedTop = resolveAvatarMovement(700 + STUDIO_OX, OFFICE_TOP + 20, 12, -50, colliders);
    expect(clampedTop.x).toBe(712 + STUDIO_OX);
    expect(clampedTop.y).toBeGreaterThanOrEqual(OFFICE_TOP + 10);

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

    // Smooth curved deflection around circular Wishing Pond at WISHING_POND_POS, r = 74
    const pondSlide = resolveAvatarMovement(
      WISHING_POND_POS.x + 40,
      WISHING_POND_POS.y - 90,
      -5,
      25,
      grid,
    );
    expect(
      Math.hypot(pondSlide.x - WISHING_POND_POS.x, pondSlide.y - WISHING_POND_POS.y),
    ).toBeGreaterThanOrEqual(74 + AVATAR_RADIUS - 0.5);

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
    expect(night.ambientIntensity).toBeGreaterThanOrEqual(0.2);
    expect(night.ambientIntensity).toBeLessThan(0.45);
    expect(night.exposure).toBeLessThanOrEqual(1.0);
    expect(day.exposure).toBeLessThanOrEqual(0.9);
    expect(day.isNight).toBe(false);
    expect(getSkyPalette("uwian").label).toContain("Sunset");
  });

  it("round-trips 2D logical coordinates to 3D meters cleanly, walks out to plaza, and computes ground height", () => {
    expect(WORLD_WIDTH).toBe(8400);
    expect(WORLD_HEIGHT).toBe(5800);
    expect(from3dX(to3dX(TOWN_CENTER_X))).toBeCloseTo(TOWN_CENTER_X, 4);
    expect(from3dZ(to3dZ(920))).toBeCloseTo(920, 4);
    expect(pickOjtFortune(0).length).toBeGreaterThan(10);

    // Ground height cleanly matches indoor cottage deck vs outdoor grass
    expect(getGroundElevation(TOWN_CENTER_X, 300 + STUDIO_OY)).toBe(OFFICE_FLOOR_Y);
    expect(getGroundElevation(TOWN_CENTER_X, 1100)).toBe(GROUND_Y);

    // Central south doorway (TOWN_CENTER_X) allows walking smoothly from cottage out to the plaza!
    const colliders = buildStaticColliders(buildDeskSlots([makeMember("u1", 100)]));
    const steppedOut = resolveAvatarMovement(TOWN_CENTER_X, 575 + STUDIO_OY, 0, 35, colliders);
    expect(steppedOut.y).toBe(610 + STUDIO_OY);

    // East Studio archway (y: 340..465) lets players walk directly into the attached Playroom Wing!
    const intoPlayroom = resolveAvatarMovement(2090, 400, 60, 0, colliders);
    expect(intoPlayroom.x).toBe(2150);
    expect(getGroundElevation(2200, 400)).toBe(OFFICE_FLOOR_Y);

    // All town landmarks, Playroom game tables, and utility zones exist in WORLD_ZONES
    const ids = new Set(WORLD_ZONES.map((z) => z.id));
    expect(ids.has("whiteboard")).toBe(true);
    expect(ids.has("mailbox")).toBe(true);
    expect(ids.has("playroom-uno")).toBe(true);
    expect(ids.has("playroom-ttt")).toBe(true);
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

    // Spawn point & all 13 interactive stations (9 workouts + Boxing Ring + seat + counter + exit) must be collision-free!
    expect(stations).toHaveLength(13);
    expect(stations.some((s) => s.id === "gym-boxing-ring")).toBe(true);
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

    // Central grand walkway from South Entrance (x=0, z=4.5) straight to Reception (z=-3.5) is 100% clear
    const receptionWalk = resolveInteriorMovement(
      0,
      4.5,
      0,
      -8.0,
      grid,
      0.36,
      MOBY_GYM_INTERIOR_BOUNDS,
    );
    expect(receptionWalk.z).toBeCloseTo(-3.5, 3);

    // Wide East Boxing Arena archway (z=0, x=2.0 -> 10.0) is 100% unobstructed by cardio/bag!
    const arenaWalk = resolveInteriorMovement(
      2.0,
      0,
      8.0,
      0,
      grid,
      0.36,
      MOBY_GYM_INTERIOR_BOUNDS,
    );
    expect(arenaWalk.x).toBeCloseTo(10.0, 3);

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

  it("validates expanded Jabili flagship roleplay hitboxes, dining tables, and full order-to-CLAYGO loop", () => {
    expect(JABILI_META.title).toBe("Jabili");
    expect(JABILI_META.keeperName).toBe("Chef Bee");

    const { hitboxes, stations } = buildJabiliLayoutData();
    const grid = new SpatialHitboxGrid(
      hitboxes,
      toInteriorWorldBounds(JABILI_INTERIOR_BOUNDS),
      2.0,
    );

    // 11 authentic roleplay stations (5 experience stations + 4 dining seats w/ tables + counter + exit, zero arcade workouts!)
    expect(stations).toHaveLength(11);
    expect(stations.some((s) => s.kind === "workout")).toBe(false);
    expect(stations.some((s) => s.experienceAction === "jabili-kiosk")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "jabili-claim")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "jabili-gravy")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "jabili-photo")).toBe(true);
    const seats = stations.filter((s) => s.kind === "seat");
    expect(seats).toHaveLength(4);
    for (const seat of seats) {
      expect(seat.tableX).toBeTypeOf("number");
      expect(seat.tableY).toBeTypeOf("number");
      expect(seat.tableZ).toBeTypeOf("number");
    }

    expect(
      grid.overlapsCircle(JABILI_INTERIOR_BOUNDS.spawnX, JABILI_INTERIOR_BOUNDS.spawnZ, 0.36),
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
    }

    const promenade = resolveInteriorMovement(0, 4.5, 0, -7.8, grid, 0.36, JABILI_INTERIOR_BOUNDS);
    expect(promenade.z).toBeCloseTo(-3.3, 2);
    expect(
      isOnInteriorExitMat(0, JABILI_INTERIOR_BOUNDS.exitThresholdZ + 0.05, JABILI_INTERIOR_BOUNDS),
    ).toBe(true);

    // End-to-end Jabili Kiosk -> Claim Tray -> Pump Unli Gravy -> Sit & Eat -> CLAYGO Return
    let jab = createInitialStoreSession("jabili", 500);
    const ordered = submitJabiliOrder(
      jab,
      [
        { itemId: "jab-2pc", qty: 1 },
        { itemId: "jab-coke-float", qty: 1 },
      ],
      "dine-in",
      1000,
    );
    expect(ordered.error).toBeUndefined();
    expect(ordered.order?.orderNumber).toBe(108);
    expect(ordered.state.walletBalance).toBe(500 - 165 - 59);
    // Placing a second order before claiming the pending one is blocked cleanly
    const blockedSecond = submitJabiliOrder(
      ordered.state,
      [{ itemId: "jab-pie", qty: 1 }],
      "dine-in",
      1200,
    );
    expect(blockedSecond.order).toBeNull();
    expect(blockedSecond.error).toContain("#108");
    jab = claimJabiliOrder(ordered.state);
    expect(jab.pendingOrder).toBeNull();
    expect(deriveStoreCarryVisual(jab).carry).toBe("jabili-tray");

    jab = pumpJabiliGravy(jab);
    expect(jab.gravySaucers).toBe(1);
    expect(jab.carriedItems[0]?.hasExtraGravy).toBe(true);

    jab = placeCarriedOnTable(jab);
    expect(jab.carriedItems).toHaveLength(0);
    expect(jab.tableItems).toHaveLength(2);
    // Eat all bites of 2pc Chickenjoy & sip all Coke Float
    for (const item of [...jab.tableItems]) {
      for (let b = 0; b < item.maxBites; b += 1) {
        const bite = consumeTableItem(jab, item.uid);
        expect(bite).not.toBeNull();
        jab = bite!.state;
      }
    }
    expect(jab.tableItems).toHaveLength(0);
    expect(jab.hasEmptyTray).toBe(true);
    jab = pickUpFromTable(jab);
    expect(deriveStoreCarryVisual(jab).carry).toBe("jabili-empty-tray");
    jab = clearClaygoTray(jab);
    expect(deriveStoreCarryVisual(jab).carry).toBeNull();
  });

  it("validates expanded Seven Evelyn roleplay hitboxes, aisles, basket/CLiQQ/ATM/microwave/dining loop", () => {
    expect(SEVEN_EVELYN_META.title).toBe("Seven Evelyn");
    expect(SEVEN_EVELYN_META.keeperName).toBe("Kuya Jun");

    const { hitboxes, stations } = buildSevenEvelynLayoutData();
    const grid = new SpatialHitboxGrid(
      hitboxes,
      toInteriorWorldBounds(SEVEN_EVELYN_INTERIOR_BOUNDS),
      2.0,
    );

    // 15 authentic 24/7 convenience-store stations (10 experience stations + 3 dining seats + checkout + exit)
    expect(stations).toHaveLength(15);
    expect(stations.some((s) => s.kind === "workout")).toBe(false);
    expect(stations.some((s) => s.experienceAction === "sev-slurpee")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "sev-microwave")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "sev-cliqq")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "sev-atm")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "sev-claygo")).toBe(true);
    const seats = stations.filter((s) => s.kind === "seat");
    expect(seats).toHaveLength(3);
    for (const seat of seats) {
      expect(seat.tableX).toBeTypeOf("number");
      expect(seat.tableY).toBeTypeOf("number");
      expect(seat.tableZ).toBeTypeOf("number");
    }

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
    }

    const boulevard = resolveInteriorMovement(0, 4.5, 0, -7.8, grid, 0.36, SEVEN_EVELYN_INTERIOR_BOUNDS);
    expect(boulevard.z).toBeCloseTo(-3.3, 2);
    const aisleWalk = resolveInteriorMovement(-5.05, 2.2, 0, -4.6, grid, 0.36, SEVEN_EVELYN_INTERIOR_BOUNDS);
    expect(aisleWalk.z).toBeCloseTo(-2.4, 2);

    // End-to-end Seven Evelyn: Basket -> CLiQQ Slip -> ATM Cash Withdraw -> Checkout -> Microwave -> Eat -> CLAYGO
    let sev = createInitialStoreSession("seven-evelyn", 100);
    sev = addItemToBasket(sev, "sev-sisig");
    sev = addItemToBasket(sev, "sev-slurpee-cup", { note: "Blue Raspberry", flavorHex: "#38BDF8" });
    expect(deriveStoreCarryVisual(sev).carry).toBe("sev-basket");
    const withSlip = addCliqqSlip(sev, "E-Load", "Globe Load", 50);
    sev = withSlip.state;
    expect(withSlip.slip.refCode).toMatch(/^CLQ-/);

    // Total is 55 + 45 + 50 = 150 > 100 -> blocked cleanly until ATM withdrawal!
    expect(checkoutSevenEvelyn(sev).error).toContain("ATM");
    sev = withdrawAtmCash(sev, 500);
    expect(sev.walletBalance).toBe(600);

    const paid = checkoutSevenEvelyn(sev);
    expect(paid.error).toBeUndefined();
    expect(paid.totalPaid).toBe(150);
    expect(paid.itemCount).toBe(2);
    expect(paid.slipCount).toBe(1);
    sev = paid.state;
    expect(deriveStoreCarryVisual(sev).carry).toBe("sev-bag");

    // Microwave Sisig Busog Meal so eating gives hot-meal reaction!
    const sisig = sev.carriedItems.find((i) => i.itemId === "sev-sisig")!;
    expect(sisig.needsMicrowave).toBe(true);
    expect(sisig.isHeated).toBe(false);
    sev = finishMicrowaveHeat(sev, sisig.uid);
    sev = placeCarriedOnTable(sev);
    const firstBite = consumeTableItem(sev, sisig.uid);
    expect(firstBite?.speech).toContain("Piping-hot");
  });

  it("validates expanded Starsbak flagship hitboxes, seating tables, and full barista-to-laptop-CLAYGO loop", () => {
    expect(STARSBAK_META.title).toBe("Starsbak");
    expect(STARSBAK_META.keeperName).toBe("Barista Bea");

    const { hitboxes, stations } = buildStarsbakLayoutData();
    const grid = new SpatialHitboxGrid(
      hitboxes,
      toInteriorWorldBounds(STARSBAK_INTERIOR_BOUNDS),
      2.0,
    );

    // 11 authentic café stations (4 experience stations + 5 third-place seats w/ tables + counter + exit)
    expect(stations).toHaveLength(11);
    expect(stations.some((s) => s.kind === "workout")).toBe(false);
    expect(stations.some((s) => s.experienceAction === "starsbak-pastry")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "starsbak-pickup")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "starsbak-merch")).toBe(true);
    expect(stations.some((s) => s.experienceAction === "starsbak-condiment")).toBe(true);
    const seats = stations.filter((s) => s.kind === "seat");
    expect(seats).toHaveLength(5);
    for (const seat of seats) {
      expect(seat.tableX).toBeTypeOf("number");
      expect(seat.tableY).toBeTypeOf("number");
      expect(seat.tableZ).toBeTypeOf("number");
    }

    expect(
      grid.overlapsCircle(
        STARSBAK_INTERIOR_BOUNDS.spawnX,
        STARSBAK_INTERIOR_BOUNDS.spawnZ,
        0.36,
      ),
    ).toBe(false);
    for (const st of stations) {
      expect(
        grid.overlapsCircle(st.interactX, st.interactZ, 0.36),
        `Starsbak station ${st.id} interact point overlaps hitbox`,
      ).toBe(false);
      if (st.unseatX !== undefined && st.unseatZ !== undefined) {
        expect(
          grid.overlapsCircle(st.unseatX, st.unseatZ, 0.36),
          `Starsbak station ${st.id} unseat point overlaps hitbox`,
        ).toBe(false);
      }
    }

    // Both wide flanking aisles around the central live-edge Community Table are 100% clear!
    const westAisle = resolveInteriorMovement(
      -3.35,
      4.5,
      0,
      -7.8,
      grid,
      0.36,
      STARSBAK_INTERIOR_BOUNDS,
    );
    expect(westAisle.z).toBeCloseTo(-3.3, 2);
    const eastAisle = resolveInteriorMovement(
      3.55,
      4.5,
      0,
      -7.8,
      grid,
      0.36,
      STARSBAK_INTERIOR_BOUNDS,
    );
    expect(eastAisle.z).toBeCloseTo(-3.3, 2);
    expect(
      isOnInteriorExitMat(0, STARSBAK_INTERIOR_BOUNDS.exitThresholdZ + 0.05, STARSBAK_INTERIOR_BOUNDS),
    ).toBe(true);

    // End-to-end Starsbak: Buy Tumbler (-₱10) -> Custom Grande Oat +Shot Order -> Claim -> Condiment -> Laptop Dining -> CLAYGO
    expect(misspellStarsbakName("Kurt")).toBe("Qort");
    let sb = createInitialStoreSession("starsbak", 1000);
    const tumblerBuy = buyStarsbakMerch(sb, "sb-tumbler");
    expect(tumblerBuy.error).toBeUndefined();
    sb = tumblerBuy.state;
    expect(sb.hasByoTumbler).toBe(true);
    expect(sb.walletBalance).toBe(1000 - 295);

    const customLattePrice = computeStarsbakDrinkPrice(175, "Grande", "Oat", true, sb.hasByoTumbler);
    expect(customLattePrice).toBe(175 + 20 + 30 + 35 - 10);

    const crafted = submitStarsbakOrder(
      sb,
      [
        {
          itemId: "sb-spanish-latte",
          qty: 1,
          note: "Grande · Oat · +Shot",
          unitPriceOverride: customLattePrice,
        },
        { itemId: "sb-croissant", qty: 1, note: "Warmed" },
      ],
      "Qort",
      "dine-in",
      2000,
    );
    expect(crafted.error).toBeUndefined();
    expect(crafted.order?.cupName).toBe("Qort");
    // Second pending order blocked until Hand-Off claim
    expect(
      submitStarsbakOrder(crafted.state, [{ itemId: "sb-croissant", qty: 1 }], "Qort", "dine-in", 2100).error,
    ).toContain("Qort");

    sb = claimJabiliOrder(crafted.state);
    expect(deriveStoreCarryVisual(sb).carry).toBe("starsbak-tray");
    sb = toggleStarsbakCondiment(sb, "Caramel Drizzle");
    sb = placeCarriedOnTable(sb);
    sb = toggleStarsbakLaptop(sb);
    expect(sb.isLaptopOpen).toBe(true);

    const latte = sb.tableItems.find((i) => i.itemId === "sb-spanish-latte")!;
    const sip = consumeTableItem(sb, latte.uid);
    expect(sip?.speech).toContain("Caramel Drizzle");
    sb = sip!.state;

    // Finish remaining sips & croissant bites -> empty tray -> CLAYGO return
    for (const item of [...sb.tableItems]) {
      for (let b = 0; b < item.remainingBites; b += 1) {
        const step = consumeTableItem(sb, item.uid);
        if (step) sb = step.state;
      }
    }
    expect(sb.tableItems).toHaveLength(0);
    expect(sb.hasEmptyTray).toBe(true);
    sb = pickUpFromTable(sb);
    expect(deriveStoreCarryVisual(sb).carry).toBe("starsbak-empty-tray");
    sb = clearClaygoTray(sb);
    expect(deriveStoreCarryVisual(sb).carry).toBeNull();
  });

  it("verifies kiosk product images, Jabili meal customization, Starsbak multi-shot/toppings, and CLiQQ E-Pins", () => {
    // Every store product, merch item & brand logo maps cleanly to a local WebP asset
    expect(JABILI_LOGO_IMAGE).toBe("/images/world/logos/jabili-logo.webp");
    expect(STARSBAK_LOGO_IMAGE).toBe("/images/world/logos/starsbak-logo.webp");
    for (const item of STORE_CATALOG) {
      expect(item.image).toMatch(/^\/images\/world\/products\/[a-z0-9-]+\.webp$/);
    }
    for (const merch of STARSBAK_MERCH_ITEMS) {
      expect(merch.image).toMatch(/^\/images\/world\/products\/[a-z0-9-]+\.webp$/);
    }

    // Jabili 1:1 customization pricing & note formatting
    const spicyValue = computeJabiliItemPrice(92, {
      spice: "Spicy",
      mealType: "Value Meal",
      drinkUpgrade: "Pineapple Juice",
      addons: ["extra-gravy", "extra-rice"],
    });
    expect(spicyValue).toBe(92 + 5 + 30 + 15 + 15 + 32);
    expect(
      formatJabiliItemNote({
        spice: "Spicy",
        mealType: "Value Meal",
        drinkUpgrade: "Pineapple Juice",
        addons: ["extra-gravy"],
      }),
    ).toBe("Spicy · Value Meal (Pineapple Juice) · +Extra Gravy");

    // Starsbak multi-shot & toppings customization
    const ventiDouble = computeStarsbakDrinkPrice(
      175,
      "Venti",
      "Oat",
      true,
      true,
      2,
      ["whip", "caramel-drizzle", "less-sweet"],
    );
    expect(ventiDouble).toBe(175 + 35 + 30 + 70 + 20 + 20 - 10);

    // CLiQQ E-Pins barcode slip generation
    const sev = createInitialStoreSession("seven-evelyn", 1000);
    const { state: withPin, slip } = addCliqqSlip(
      sev,
      "E-Pins",
      "Mobile Legends · 284 Diamonds (0192)",
      250,
    );
    expect(slip.service).toBe("E-Pins");
    expect(slip.refCode).toMatch(/^CLQ-\d+$/);
    const paid = checkoutSevenEvelyn(withPin);
    expect(paid.error).toBeUndefined();
    expect(paid.totalPaid).toBe(250);
    expect(paid.slipCount).toBe(1);
  });

  it("keeps all 4 flagship shopfront avenues, studio porch exit, and boulevard crossings unobstructed", () => {
    const desks = buildDeskSlots([makeMember("u1", 120)]);
    const grid = buildWorldHitboxGrid(desks);

    // Every shop approach point on its cobblestone avenue & interact point must be clear
    for (const shopId of ["gym", "seven-evelyn", "jabili", "starsbak"] as const) {
      const zone = WORLD_ZONES.find((z) => z.id === shopId);
      expect(zone, `Missing shop zone ${shopId}`).toBeDefined();
      expect(
        grid.overlapsCircle(zone!.interactPoint.x, zone!.interactPoint.y, AVATAR_RADIUS),
        `Shop ${shopId} interactPoint overlaps hitbox`,
      ).toBe(false);
    }

    // Walking straight from Studio doorway down across widened 260px North Blvd to Wishing Plaza is clear
    const studioWalk = resolveAvatarMovement(TOWN_CENTER_X, 710, 0, 540, grid);
    expect(studioWalk.y).toBeCloseTo(1250, 1);

    // Walking across South Ring Highway in front of Jabili and Starsbak is unobstructed
    const jabPass = resolveAvatarMovement(SHOP_CENTERS.jabili.x - 80, ROAD_LANES.southRingCenter, 160, 0, grid);
    expect(jabPass.x).toBeCloseTo(SHOP_CENTERS.jabili.x + 80, 1);
    const sbPass = resolveAvatarMovement(SHOP_CENTERS.starsbak.x - 80, ROAD_LANES.southRingCenter, 160, 0, grid);
    expect(sbPass.x).toBeCloseTo(SHOP_CENTERS.starsbak.x + 80, 1);
  });

  it("organizes the 7-OJT studio symmetrically with clear entrance, cross-aisle, north promenade, and lounge paths", () => {
    const sevenTeam = Array.from({ length: 7 }, (_, i) => makeMember(`ojt${i + 1}`, (i + 1) * 60));
    const desks = buildDeskSlots(sevenTeam);
    expect(desks).toHaveLength(8);

    // North Engineering Row (3 desks) & Front Twin Pods (2 West + 2 East) are bilaterally symmetric around studio axis
    const studioAxisX = 876 + STUDIO_OX;
    const northCenters = desks.slice(0, 3).map((d) => d.seatX);
    const frontCenters = desks.slice(3, 7).map((d) => d.seatX);
    expect((northCenters[0]! + northCenters[2]!) / 2).toBe(studioAxisX);
    expect(northCenters[1]).toBe(studioAxisX);
    expect((frontCenters[0]! + frontCenters[3]!) / 2).toBe(studioAxisX);
    expect((frontCenters[1]! + frontCenters[2]!) / 2).toBe(studioAxisX);

    const grid = buildWorldHitboxGrid(desks);

    // Central Entrance Promenade from South Doorway walks straight between Twin Pods to Mid-Aisle
    const entryWalk = resolveAvatarMovement(studioAxisX, 575 + STUDIO_OY, 0, -259, grid);
    expect(entryWalk.x).toBeCloseTo(studioAxisX, 1);
    expect(entryWalk.y).toBeCloseTo(316 + STUDIO_OY, 1);

    // Mid-Studio Cross-Aisle from West Standup Corner all the way to Server Ops Corridor
    const crossAisle = resolveAvatarMovement(460 + STUDIO_OX, 316 + STUDIO_OY, 820, 0, grid);
    expect(crossAisle.x).toBeCloseTo(1280 + STUDIO_OX, 1);
    expect(crossAisle.y).toBeCloseTo(316 + STUDIO_OY, 1);

    // North Wall Promenade from Corkboard to Expedition Map is clear
    const northPromenade = resolveAvatarMovement(702 + STUDIO_OX, 146 + STUDIO_OY, 354, 0, grid);
    expect(northPromenade.x).toBeCloseTo(1056 + STUDIO_OX, 1);
    expect(northPromenade.y).toBeCloseTo(146 + STUDIO_OY, 1);

    // Break Lounge unseat point is collision-free between the sofa and coffee table
    expect(
      grid.overlapsCircle(STUDIO_LOUNGE_UNSEAT.x, STUDIO_LOUNGE_UNSEAT.y, AVATAR_RADIUS),
    ).toBe(false);
  });

  it("provides tuned rim light & IBL environment intensity across all 4 Manila sky phases", () => {
    for (const phase of ["dawn", "day", "uwian", "night"] as const) {
      const rim = getRimLightParams(phase);
      expect(rim.intensity).toBeGreaterThanOrEqual(0.2);
      expect(rim.intensity).toBeLessThanOrEqual(0.45);
      expect(rim.envIntensity).toBeGreaterThanOrEqual(0.18);
      expect(rim.envIntensity).toBeLessThanOrEqual(0.45);
      expect(rim.position).toHaveLength(3);
    }
    expect(getRimLightParams("uwian").intensity).toBeGreaterThan(getRimLightParams("day").intensity);
  });

  it("keeps realistic town districts (Jeepney Terminal, Half-Court, Parking, Guardhouse, Seaside Boardwalks) navigable and 1:1 collision-safe", () => {
    const desks = buildDeskSlots([makeMember("u1", 120)]);
    const grid = buildWorldHitboxGrid(desks);

    // Jeepney Stop & Basketball Half-Court exist in WORLD_ZONES with clear interactPoints
    for (const zoneId of ["jeepney-stop", "basketball-court"] as const) {
      const zone = WORLD_ZONES.find((z) => z.id === zoneId);
      expect(zone, `Missing district zone ${zoneId}`).toBeDefined();
      expect(
        grid.overlapsCircle(zone!.interactPoint.x, zone!.interactPoint.y, AVATAR_RADIUS),
        `Zone ${zoneId} interactPoint overlaps hitbox`,
      ).toBe(false);
    }

    // Spacious Playable Half-Court floor is completely walkable across the key and perimeter
    const courtRun = resolveAvatarMovement(BASKETBALL_COURT_POS.x - 80, BASKETBALL_COURT_POS.y + 20, 160, 0, grid);
    expect(courtRun.x).toBeCloseTo(BASKETBALL_COURT_POS.x + 80, 1);

    // West & East South Seaside Waterfront Boardwalks are unobstructed along the promenade (y=2850)
    const westBoardwalk = resolveAvatarMovement(-200, 2850, 1400, 0, grid);
    expect(westBoardwalk.x).toBeCloseTo(1200, 1);
    const eastBoardwalk = resolveAvatarMovement(1900, 2850, 1400, 0, grid);
    expect(eastBoardwalk.x).toBeCloseTo(3300, 1);

    // Spacious widened 220px Inner Connectors between shops, transit & plaza are fully walkable
    const westAvenue = resolveAvatarMovement(ROAD_LANES.westInnerCenter, 1220, 0, 1100, grid);
    expect(westAvenue.y).toBeCloseTo(2320, 1);
    const eastAvenue = resolveAvatarMovement(ROAD_LANES.eastInnerCenter, 1220, 0, 1100, grid);
    expect(eastAvenue.y).toBeCloseTo(2320, 1);

    // Solid town props (Terminal Dispatch Island, NW Staff Sedan, NE Guardhouse, Waiting Shed) block clipping
    expect(grid.overlapsCircle(JEEPNEY_TERMINAL_POS.x, 1660, AVATAR_RADIUS)).toBe(true);
    expect(grid.overlapsCircle(740, 580, AVATAR_RADIUS)).toBe(true);
    expect(grid.overlapsCircle(2760, 660, AVATAR_RADIUS)).toBe(true);
    expect(grid.overlapsCircle(JEEPNEY_TERMINAL_POS.x, 1440, AVATAR_RADIUS)).toBe(true);
  });

  it("routes around studio walls, desks, fences, pond, buildings, and shop interiors with smooth string-pulled A* paths", () => {
    const sevenTeam = Array.from({ length: 7 }, (_, i) => makeMember(`ojt${i + 1}`, (i + 1) * 60));
    const desks = buildDeskSlots(sevenTeam);
    const grid = buildWorldHitboxGrid(desks);
    const pf = new WorldPathfinder(grid, OUTDOOR_WORLD_BOUNDS, 20, AVATAR_RADIUS);

    // 1. From Desk #0 inside OJT Studio all the way to every major outdoor landmark (must route out doorway!)
    const startDesk = desks[0]!;
    const targetIds = ["jabili", "starsbak", "gym", "seven-evelyn", "jeepney-stop", "basketball-court", "fountain"] as const;
    for (const id of targetIds) {
      const zone = WORLD_ZONES.find((z) => z.id === id)!;
      const path = pf.findPath(startDesk.interactX, startDesk.interactY, zone.interactPoint.x, zone.interactPoint.y);
      expect(path.length, `No path from studio desk to ${id}`).toBeGreaterThan(1);
      const last = path[path.length - 1]!;
      expect(Math.hypot(last.x - zone.interactPoint.x, last.y - zone.interactPoint.y)).toBeLessThan(2);

      // Every smoothed waypoint and segment is collision-free (no wall-clipping!)
      let prev = { x: startDesk.interactX, y: startDesk.interactY };
      for (const wp of path) {
        expect(grid.overlapsCircle(wp.x, wp.y, AVATAR_RADIUS)).toBe(false);
        expect(pf.hasClearLine(prev.x, prev.y, wp.x, wp.y), `Clipped segment to ${id}`).toBe(true);
        prev = wp;
      }
    }

    // 2. Clicking inside a solid obstacle (Wishing Pond center) snaps cleanly to the nearest walkable edge
    const pondSnap = pf.findPath(TOWN_CENTER_X, WISHING_POND_POS.y - 260, WISHING_POND_POS.x, WISHING_POND_POS.y);
    expect(pondSnap.length).toBeGreaterThanOrEqual(1);
    const pondEnd = pondSnap[pondSnap.length - 1]!;
    expect(grid.overlapsCircle(pondEnd.x, pondEnd.y, AVATAR_RADIUS)).toBe(false);
    expect(Math.hypot(pondEnd.x - WISHING_POND_POS.x, pondEnd.y - WISHING_POND_POS.y)).toBeLessThan(120);

    // 3. Shop Interior A* pathing (Moby Gym spawn around equipment to far rear stations!)
    const gymLayout = buildMobyGymLayoutData();
    const gymGrid = new SpatialHitboxGrid(
      gymLayout.hitboxes,
      toInteriorWorldBounds(MOBY_GYM_INTERIOR_BOUNDS),
      2.0,
    );
    const gymPf = new WorldPathfinder(
      gymGrid,
      toInteriorWorldBounds(MOBY_GYM_INTERIOR_BOUNDS),
      0.35,
      0.36,
    );
    for (const st of gymLayout.stations) {
      const iPath = gymPf.findPath(
        MOBY_GYM_INTERIOR_BOUNDS.spawnX,
        MOBY_GYM_INTERIOR_BOUNDS.spawnZ,
        st.interactX,
        st.interactZ,
      );
      expect(iPath.length, `No interior path to Moby Gym ${st.id}`).toBeGreaterThanOrEqual(1);
      const end = iPath[iPath.length - 1]!;
      expect(Math.hypot(end.x - st.interactX, end.y - st.interactZ)).toBeLessThan(0.1);
    }
  });

  it("validates 2-lane right-hand road loops, traffic signals, LTO signs, rideable motorcycles, and Bayan Jeepney stops", () => {
    const desks = buildDeskSlots([makeMember("u1", 120)]);
    const grid = buildWorldHitboxGrid(desks);

    // 1. All 12 Meralco postes, 12 vintage lamps, 4 traffic signals, and 12 LTO road signs have solid 1:1 colliders & keep zones clear
    expect(POSTE_COORDS).toHaveLength(12);
    expect(VINTAGE_LAMP_COORDS).toHaveLength(12);
    expect(TRAFFIC_SIGNAL_COORDS).toHaveLength(4);
    expect(TRAFFIC_SIGN_SPECS).toHaveLength(12);
    for (const p of POSTE_COORDS) {
      expect(grid.overlapsCircle(p.x, p.y, 4), `Poste (${p.x},${p.y}) missing collider`).toBe(true);
    }
    for (const l of VINTAGE_LAMP_COORDS) {
      expect(grid.overlapsCircle(l.x, l.y, 4), `Vintage lamp (${l.x},${l.y}) missing collider`).toBe(true);
    }
    for (const s of TRAFFIC_SIGNAL_COORDS) {
      expect(grid.overlapsCircle(s.x, s.y, 4), `Signal (${s.x},${s.y}) missing collider`).toBe(true);
    }
    for (const sign of TRAFFIC_SIGN_SPECS) {
      expect(grid.overlapsCircle(sign.x, sign.y, 4), `Sign (${sign.kind}) missing collider`).toBe(true);
    }
    for (const zone of WORLD_ZONES) {
      expect(
        grid.overlapsCircle(zone.interactPoint.x, zone.interactPoint.y, AVATAR_RADIUS),
        `Road prop overlaps zone ${zone.id} interactPoint`,
      ).toBe(false);
    }

    // 2. All 3 Right-Hand-Traffic closed road loops stay strictly inside bounds & collision-free (0 U-turns!)
    for (const waypoints of [OUTER_RING_CCW_LOOP, OUTER_RING_CW_LOOP, INNER_DISTRICT_CW_LOOP]) {
      const loop = buildRoadLoopPath(waypoints);
      expect(loop.totalLength).toBeGreaterThan(80);
      const sample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
      for (let i = 0; i < 64; i += 1) {
        sampleRoadLoop(loop, (loop.totalLength * i) / 64, sample);
        const wx = from3dX(sample.x);
        const wy = from3dZ(sample.z);
        expect(wx).toBeGreaterThan(OUTDOOR_WORLD_BOUNDS.minX);
        expect(wx).toBeLessThan(OUTDOOR_WORLD_BOUNDS.maxX);
        expect(wy).toBeGreaterThan(OUTDOOR_WORLD_BOUNDS.minY);
        expect(wy).toBeLessThan(OUTDOOR_WORLD_BOUNDS.maxY);
        expect(Math.hypot(wx - WISHING_POND_POS.x, wy - WISHING_POND_POS.y)).toBeGreaterThan(100);
        expect(Math.hypot(wx - CAMPFIRE_POS.x, wy - CAMPFIRE_POS.y)).toBeGreaterThan(100);
        expect(grid.overlapsCircle(wx, wy, AVATAR_RADIUS)).toBe(false);
      }
    }
    expect(TOWN_ROAD_LOOP).toBe(OUTER_RING_CCW_LOOP);

    // 3. Synchronized EW/NS traffic light phase never goes green simultaneously + stops vehicles at red stop bar
    for (let t = 0; t < 18; t += 0.5) {
      const ew = getIntersectionSignalPhase(t, "ew");
      const ns = getIntersectionSignalPhase(t, "ns");
      expect(ew === "green" && ns === "green").toBe(false);
    }
    const stopMarkers = [{ dist: 20, axis: "ew" as const }];
    expect(shouldHoldAtSignalStop(18.5, 100, stopMarkers, 12.0)).toBe(true); // EW RED at t=12s -> HOLD!
    expect(shouldHoldAtSignalStop(18.5, 100, stopMarkers, 3.0)).toBe(false); // EW GREEN at t=3s -> GO!

    // 4. All 6 sculpted vehicle specs (5 bikes + TODA Tricycle), all 8 rideable stalls, and all 9 Bayan Jeepney stops are valid & unobstructed
    for (const id of ["pcx", "aerox", "click160", "nmax", "sportsbike", "tricycle"] as const) {
      expect(MOTORCYCLE_MODEL_SPECS[id].displayName.length).toBeGreaterThan(4);
      expect(MOTORCYCLE_MODEL_SPECS[id].topSpeed).toBeGreaterThan(500);
    }
    expect(MOTO_BAY_STALLS).toHaveLength(8);
    for (const stall of MOTO_BAY_STALLS) {
      expect(
        grid.overlapsCircle(stall.wx, stall.wy, AVATAR_RADIUS),
        `Rideable bike stall ${stall.id} overlaps collider`,
      ).toBe(false);
    }
    expect(JEEPNEY_ROUTE_STOPS.length).toBeGreaterThanOrEqual(8);
    for (const stop of JEEPNEY_ROUTE_STOPS) {
      expect(
        grid.overlapsCircle(stop.dropX, stop.dropY, AVATAR_RADIUS),
        `Jeepney dropoff ${stop.id} overlaps collider`,
      ).toBe(false);
    }

    // 5. Randomized Philippine motorcycle fleet spans all 5 models + Move It / JoyRide / Angkas riders
    let seed = 42;
    const seededRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const fleet = generateRandomMotorcycleFleet(6, seededRng);
    expect(fleet).toHaveLength(6);
    const models = new Set(fleet.map((f) => f.model));
    expect(models.has("pcx")).toBe(true);
    expect(models.has("aerox")).toBe(true);
    expect(models.has("click160")).toBe(true);
    expect(models.has("nmax")).toBe(true);
    expect(models.has("sportsbike")).toBe(true);
    const riders = new Set(fleet.map((f) => f.rider));
    expect(riders.has("move-it")).toBe(true);
    expect(riders.has("joyride")).toBe(true);
    expect(riders.has("angkas")).toBe(true);
  });

  it("validates widened shops, living town NPCs, wide dialogs, contextual replies, and kamote street conflicts", () => {
    const desks = buildDeskSlots([makeMember("u1", 120)]);
    const grid = buildWorldHitboxGrid(desks);

    // 1. All 4 widened flagship shops have explicit proportional exterior scales (> 1.2x width)
    for (const shopId of ["gym", "seven-evelyn", "jabili", "starsbak"] as const) {
      expect(SHOP_EXTERIOR_SCALES[shopId].x).toBeGreaterThanOrEqual(1.24);
      expect(SHOP_EXTERIOR_SCALES[shopId].z).toBeGreaterThanOrEqual(1.24);
    }

    // 2. All 8 outdoor town NPCs spawn clear of hitboxes and carry rich ambient + greeting dialog banks
    expect(TOWN_NPC_SPECS).toHaveLength(8);
    const npcIds = new Set(TOWN_NPC_SPECS.map((n) => n.id));
    for (const npc of TOWN_NPC_SPECS) {
      expect(
        grid.overlapsCircle(npc.homeWx, npc.homeWy, AVATAR_RADIUS),
        `Town NPC ${npc.id} (${npc.homeWx},${npc.homeWy}) overlaps collider`,
      ).toBe(false);
      expect(npc.ambientLines.length).toBeGreaterThanOrEqual(6);
      expect(npc.greetLines.length).toBeGreaterThanOrEqual(3);
    }

    // 3. Every multi-turn NPC-to-NPC conversation references two distinct valid NPCs
    expect(NPC_CONVERSATION_SCRIPTS.length).toBeGreaterThanOrEqual(8);
    for (const sc of NPC_CONVERSATION_SCRIPTS) {
      expect(npcIds.has(sc.speakerA)).toBe(true);
      expect(npcIds.has(sc.speakerB)).toBe(true);
      expect(sc.speakerA).not.toBe(sc.speakerB);
      expect(sc.lineA.length).toBeGreaterThan(8);
      expect(sc.lineB.length).toBeGreaterThan(8);
    }

    // 4. Contextual player chat replies respond meaningfully across topics (kamote, jeep, jabili, coffee, court, fallback)
    const kamoteReply = generateNpcReplyToMessage("Officer Marco", "enforcer-marco", "may kamote rider na naman!", "day", 1);
    expect(kamoteReply.text.toLowerCase()).toMatch(/kamote|counterflow|helmet|intersection/);
    const jeepReply = generateNpcReplyToMessage("Kuya Bong", "barker-bong", "saan yung bayan jeep?", "day", 2);
    expect(jeepReply.text.toLowerCase()).toMatch(/jeep|bayan|ring|manong/);
    const foodReply = generateNpcReplyToMessage("Tricia", "tricia-jabili", "gutom na ako chickenjoy tayo", "day", 3);
    expect(foodReply.text.toLowerCase()).toMatch(/jabili|chickenjoy|gravy|busog/);
    const fallbackReply = generateNpcReplyToMessage("Ate Lorna", "ate-lorna", "random thoughts today", "uwian", 4);
    expect(fallbackReply.text.length).toBeGreaterThan(10);

    // 5. Kamote motorcycle specs & all 3 street conflict categories return valid lines
    const k0 = createKamoteMotorcycleSpec(0);
    const k1 = createKamoteMotorcycleSpec(1);
    expect(k0.rider).toBe("kamote");
    expect(k1.rider).toBe("kamote");
    expect(KAMOTE_RED_LIGHT_TAUNTS.length).toBeGreaterThanOrEqual(4);
    for (const kind of ["enforcer-bust", "jeep-clash", "rider-clash"] as const) {
      const sc = pickConflictScript(kind, 2);
      expect(sc.kind).toBe(kind);
      expect(sc.initiatorLine.length).toBeGreaterThan(8);
      expect(sc.kamoteReply.length).toBeGreaterThan(8);
      expect(sc.bystanderComment.length).toBeGreaterThan(8);
    }
  });

  it("simulates realistic motorcycle speeds, R15 6-speed manual shifter, NMAX Y-Shift, PCX ISS, and newly added prop hitboxes", () => {
    // 1. Real-life top speed ladder & specs across all 5 Philippine motorcycles + TODA Tricycle
    expect(MOTO_DRIVETRAIN_SPECS.tricycle.maxKph).toBe(78);
    expect(MOTO_DRIVETRAIN_SPECS.click160.maxKph).toBe(115);
    expect(MOTO_DRIVETRAIN_SPECS.pcx.maxKph).toBe(118);
    expect(MOTO_DRIVETRAIN_SPECS.nmax.maxKph).toBe(122);
    expect(MOTO_DRIVETRAIN_SPECS.aerox.maxKph).toBe(124);
    expect(MOTO_DRIVETRAIN_SPECS.sportsbike.maxKph).toBe(145);

    // 2. Yamaha R15M 6-Speed Manual Gearbox: hits Gear 1 cap, shifts 1->6, activates VVA, toggles TRACK & AUTO
    const r15 = createInitialMotoDrivetrain("sportsbike");
    expect(r15.autoShift).toBe(false);
    expect(r15.gear).toBe(1);
    for (let i = 0; i < 60; i += 1) {
      stepMotoDrivetrain(r15, { throttle: 1, brake: 0, steer: 0.4, dt: 0.04, nowMs: i * 40 });
    }
    expect(r15.speedKph).toBeGreaterThan(36);
    expect(r15.speedKph).toBeLessThanOrEqual(45);
    expect(r15.vvaActive).toBe(true);
    expect(r15.leanAngle).toBeLessThan(-0.1);
    expect(r15.steerAngle).toBeGreaterThan(0.05);

    for (let g = 2; g <= 6; g += 1) {
      const shifted = shiftMotoGear(r15, 1, g * 1000);
      expect(shifted.shifted).toBe(true);
      expect(r15.gear).toBe(g);
      for (let i = 0; i < 45; i += 1) {
        stepMotoDrivetrain(r15, { throttle: 1, brake: 0, steer: 0, dt: 0.04, nowMs: g * 1000 + i * 40 });
      }
    }
    expect(r15.speedKph).toBeGreaterThan(120);
    expect(toggleMotoFeature(r15)).toBe("R15 TRACK Mode");
    expect(toggleMotoShiftAssist(r15)).toBe("Auto Quick-Shift ON");

    // Hard braking causes front-fork nose-dive pitch (< 0) and decelerates sharply
    const brakeRes = stepMotoDrivetrain(r15, { throttle: 0, brake: 1, steer: 0, dt: 0.05, nowMs: 9000 });
    expect(brakeRes.hardBraking).toBe(true);
    expect(r15.pitchAngle).toBeLessThan(0);

    // 3. Honda PCX 160 Idling Stop System (ISS) + Turn Signal & High Beam toggles
    const pcx = createInitialMotoDrivetrain("pcx");
    for (let i = 0; i < 70; i += 1) {
      stepMotoDrivetrain(pcx, { throttle: 0, brake: 0, steer: 0, dt: 0.05, nowMs: i * 50 });
    }
    expect(pcx.issStandby).toBe(true);
    const wake = stepMotoDrivetrain(pcx, { throttle: 0.8, brake: 0, steer: 0, dt: 0.05, nowMs: 4000 });
    expect(wake.issWokeUp).toBe(true);
    expect(pcx.issStandby).toBe(false);
    expect(toggleMotoSignal(pcx, "left")).toBe("left");
    expect(toggleMotoHighBeam(pcx)).toBe(true);

    // 4. Yamaha NMAX 155 YECVT Y-Shift & T-MODE / S-MODE
    const nmax = createInitialMotoDrivetrain("nmax");
    expect(toggleMotoFeature(nmax)).toBe("NMAX S-MODE");
    expect(shiftMotoGear(nmax, -1, 1000).shifted).toBe(true);
    expect(nmax.yShiftLevel).toBe(1);

    // 5. Newly added static prop hitboxes block clipping cleanly across the whole map
    const grid = buildWorldHitboxGrid(buildDeskSlots([makeMember("u1", 120)]));
    expect(grid.overlapsCircle(CAMPFIRE_POS.x - 90, CAMPFIRE_POS.y - 78, 4)).toBe(true); // Campfire lantern post
    expect(grid.overlapsCircle(BASKETBALL_COURT_POS.x - 162, BASKETBALL_COURT_POS.y - 174, 4)).toBe(true); // NW Floodlight pole
    expect(grid.overlapsCircle(BASKETBALL_COURT_POS.x, BASKETBALL_COURT_POS.y + 278, 4)).toBe(true); // South Championship Hoop
    expect(grid.overlapsCircle(646, 1212, 4)).toBe(true); // Roadside fire hydrant
    expect(grid.overlapsCircle(460, 260, 6)).toBe(true); // Scenic NW campus grove tree
    expect(grid.overlapsCircle(2740, 260, 6)).toBe(true); // Scenic NE campus grove tree
    expect(grid.overlapsCircle(720, 2796, 4)).toBe(true); // Waterfront solar bollard
    expect(grid.overlapsCircle(800, 2914, 4)).toBe(true); // Southern cliff balustrade railing
  });

  it("validates expanded 8400x5800 urban city blueprint, wide boulevards, oriented vehicle hitboxes, and SPACEBAR handbrake drifting", () => {
    const grid = buildWorldHitboxGrid(buildDeskSlots([makeMember("u1", 120)]));

    // 1. Expanded 8400x5800 island dimensions, wide boulevards & expressway widths, and outer landmarks
    expect(WORLD_WIDTH).toBe(8400);
    expect(WORLD_HEIGHT).toBe(5800);
    expect(ROAD_LANES.northRingBottom - ROAD_LANES.northRingTop).toBe(260);
    expect(ROAD_LANES.southRingBottom - ROAD_LANES.southRingTop).toBe(260);
    expect(ROAD_LANES.westInnerRight - ROAD_LANES.westInnerLeft).toBe(220);
    expect(ROAD_LANES.eastInnerRight - ROAD_LANES.eastInnerLeft).toBe(220);
    expect(EXPRESS_LANES.northBottom - EXPRESS_LANES.northTop).toBe(300);
    expect(EXPRESS_LANES.southBottom - EXPRESS_LANES.southTop).toBe(300);
    expect(OUTER_LAMP_COORDS.length).toBeGreaterThanOrEqual(20);
    for (const lamp of OUTER_LAMP_COORDS) {
      expect(grid.overlapsCircle(lamp.x, lamp.y, 4)).toBe(true);
    }
    expect(grid.overlapsCircle(PETRO_STATION_POS.x, PETRO_STATION_POS.y + 115, 6)).toBe(true); // Petro-OJT kiosk
    expect(grid.overlapsCircle(DRIFT_ARENA_POS.x, DRIFT_ARENA_POS.y, 18)).toBe(false); // Wide open drift skidpad
    expect(grid.overlapsCircle(BIKER_TAMBAYAN_POS.x - 125, BIKER_TAMBAYAN_POS.y - 150, 6)).toBe(true); // Gazebo
    expect(getWorldDistrictName(PETRO_STATION_POS.x, PETRO_STATION_POS.y)).toBe("Petro-OJT 24/7");
    expect(getWorldDistrictName(DRIFT_ARENA_POS.x, DRIFT_ARENA_POS.y)).toBe("Motorpark Drift");
    expect(getWorldDistrictName(BIKER_TAMBAYAN_POS.x, BIKER_TAMBAYAN_POS.y)).toBe("Biker Tambayan");

    for (const waypoints of [EXPRESS_OUTER_CCW_LOOP, EXPRESS_OUTER_CW_LOOP]) {
      const loop = buildRoadLoopPath(waypoints);
      expect(loop.totalLength).toBeGreaterThan(360);
      const sample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
      for (let i = 0; i < 64; i += 1) {
        sampleRoadLoop(loop, (loop.totalLength * i) / 64, sample);
        const wx = from3dX(sample.x);
        const wy = from3dZ(sample.z);
        expect(wx).toBeGreaterThan(OUTDOOR_WORLD_BOUNDS.minX);
        expect(wx).toBeLessThan(OUTDOOR_WORLD_BOUNDS.maxX);
        expect(wy).toBeGreaterThan(OUTDOOR_WORLD_BOUNDS.minY);
        expect(wy).toBeLessThan(OUTDOOR_WORLD_BOUNDS.maxY);
        expect(grid.overlapsCircle(wx, wy, AVATAR_RADIUS)).toBe(false);
      }
    }

    // 2. Oriented Motorcycle & Jeepney hitboxes solidly block walking avatars AND riding motorcycles!
    const roadY = EXPRESS_LANES.northCenter;
    const parked = [{ id: "bike-1", wx: 1600, wy: roadY, yaw: 0, claimed: false }];
    const roaming = [{ id: "ai-1", wx: 1750, wy: roadY, yaw: Math.PI / 2, isKamote: true }];
    const jeep = { wx: 1950, wy: roadY, yaw: Math.PI / 2, carryingPlayer: false };

    const walkIntoParked = resolveWalkingVehicleCollisions(1600, roadY, AVATAR_RADIUS, parked, roaming, jeep);
    expect(walkIntoParked.bumped).toBe(true);
    expect(Math.hypot(walkIntoParked.x - 1600, walkIntoParked.y - roadY)).toBeGreaterThan(20);

    const walkIntoRoaming = resolveWalkingVehicleCollisions(1750, roadY, AVATAR_RADIUS, parked, roaming, jeep);
    expect(walkIntoRoaming.bumped).toBe(true);

    const walkIntoJeep = resolveWalkingVehicleCollisions(1950, roadY, AVATAR_RADIUS, parked, roaming, jeep);
    expect(walkIntoJeep.bumped).toBe(true);

    const rideIntoKamote = resolveRidingMotorcycleCollisions(
      1735,
      roadY,
      20,
      0,
      Math.PI / 2,
      "player-bike",
      grid,
      parked,
      roaming,
      jeep,
    );
    expect(rideIntoKamote.hitVehicle).toBe(true);
    expect(rideIntoKamote.hitKamote).toBe(true);

    // 3. SPACEBAR Handbrake Drift Physics: counter-steers, kicks tail slip angle, triggers TCS & decel pop!
    const r15 = createInitialMotoDrivetrain("sportsbike");
    r15.gear = 2;
    r15.speedKph = 62;
    r15.rpm = 9200;
    for (let i = 0; i < 18; i += 1) {
      stepMotoDrivetrain(r15, {
        throttle: 0.7,
        brake: 0,
        driftBrake: 1,
        steer: 1,
        dt: 0.04,
        nowMs: i * 40,
      });
    }
    expect(r15.isDrifting).toBe(true);
    expect(r15.driftAngle).toBeGreaterThan(0.2);
    expect(r15.driftIntensity).toBeGreaterThan(0.5);
    expect(r15.tcsIntervening).toBe(true);
    expect(r15.steerAngle).toBeLessThan(0); // Authentic counter-steer into the left slide!

    // Chopping throttle from high RPM emits exhaust decel pop
    const chop = stepMotoDrivetrain(r15, {
      throttle: 0,
      brake: 0,
      driftBrake: 0,
      steer: 0,
      dt: 0.04,
      nowMs: 1200,
    });
    expect(chop.decelPop).toBe(true);
  });

  it("syncs remote player jumps, shop interiors, and vehicles cleanly via realtime helpers", () => {
    const remoteMap = new Map();
    const { onlineIds, joinedIds } = reconcilePresenceState({
      state: {
        "user-2": [
          {
            userId: "user-2",
            fullName: "Juan Dela Cruz",
            firstName: "Juan",
            x: 1200,
            y: 900,
            facing: "down",
          },
        ],
      },
      currentUserId: "user-1",
      remoteMap,
      memberById: new Map(),
      onActivity: () => {},
      nowMs: 3000,
    });
    expect(onlineIds).toContain("user-2");
    expect(joinedIds).toEqual(["user-2"]);

    const peer = remoteMap.get("user-2")!;
    const jumpRes = applyRemoteMovePayload(
      peer,
      {
        x: 1220,
        y: 910,
        facing: "right",
        yaw: 1.57,
        jumpSeq: 1,
        jumpVy: 5.6,
        isSprinting: true,
        sittingAtDeskUserId: null,
        sittingSpot: null,
      },
      1000,
    );
    expect(jumpRes.triggeredJump).toBe(true);
    expect(peer.jumpVy).toBe(5.6);
    expect(peer.jumpSeq).toBe(1);
    expect(peer.isSprinting).toBe(true);

    // Duplicate jumpSeq should not double-trigger jump
    const dupRes = applyRemoteMovePayload(
      peer,
      {
        x: 1240,
        y: 910,
        facing: "right",
        jumpSeq: 1,
        sittingAtDeskUserId: null,
        sittingSpot: null,
      },
      1080,
    );
    expect(dupRes.triggeredJump).toBe(false);

    // Entering a shop snaps interior coordinates and updates activeShopId
    applyRemoteMovePayload(
      peer,
      {
        x: 1240,
        y: 910,
        facing: "up",
        activeShopId: "gym",
        interiorX: 1.2,
        interiorZ: 4.5,
        interiorSeated: false,
        sittingAtDeskUserId: null,
        sittingSpot: null,
      },
      1200,
    );
    expect(peer.activeShopId).toBe("gym");
    expect(peer.interiorX).toBe(1.2);
    expect(peer.interiorZ).toBe(4.5);

    // Exiting shop & mounting motorcycle syncs vehicle state
    applyRemoteMovePayload(
      peer,
      {
        x: 1600,
        y: 900,
        facing: "right",
        activeShopId: null,
        vehicleKind: "motorcycle-sport",
        vehicleModel: "sportsbike",
        vehicleLean: 0.25,
        vehicleSpeedNorm: 0.8,
        sittingAtDeskUserId: null,
        sittingSpot: null,
      },
      1400,
    );
    expect(peer.activeShopId).toBeNull();
    expect(peer.vehicleKind).toBe("motorcycle-sport");
    expect(peer.vehicleModel).toBe("sportsbike");

    // Existing peer entering a shop via presence:sync reconciles activeShopId & interior coords (shop visibility fix!)
    reconcilePresenceState({
      state: {
        "user-2": [
          {
            userId: "user-2",
            fullName: "Juan Dela Cruz",
            firstName: "Juan",
            x: 1600,
            y: 900,
            facing: "up",
            activeShopId: "jabili",
            interiorX: -0.46,
            interiorZ: 4.85,
            activeActivity: "kiosk",
          },
        ],
      },
      currentUserId: "user-1",
      remoteMap,
      memberById: new Map(),
      onActivity: () => {},
      nowMs: 3000,
    });
    expect(peer.activeShopId).toBe("jabili");
    expect(peer.interiorX).toBeCloseTo(-0.46, 3);
    expect(peer.interiorZ).toBeCloseTo(4.85, 3);
    expect(peer.activeActivity).toBe("kiosk");

    // Out-of-order move/peer_state before presence sync still materializes the peer cleanly
    const earlyPeer = createRemoteAvatarFromMove(
      "user-3",
      {
        x: 1500,
        y: 800,
        facing: "down",
        activeShopId: "starsbak",
        interiorX: 0.46,
        interiorZ: 4.6,
        activeActivity: "kiosk",
        sittingAtDeskUserId: null,
        sittingSpot: null,
      },
      new Map(),
      2000,
    );
    expect(earlyPeer.activeShopId).toBe("starsbak");
    expect(earlyPeer.activeActivity).toBe("kiosk");
    expect(Math.abs(computeShopSpawnOffset("user-3"))).toBeLessThanOrEqual(1.0);
  });

  it("enforces zero-GC resolveCircleMoveInto, expressway guardrails, calibrated vehicle capsules, and sideline hitboxes", () => {
    const grid = buildWorldHitboxGrid(buildDeskSlots([makeMember("u1", 100)]));
    // Zero-GC resolveCircleMoveInto matches resolveCircleMove identically
    const out = { x: 0, y: 0 };
    const allocRes = grid.resolveCircleMove(1600, EXPRESS_LANES.northTop + 10, 0, -60, AVATAR_RADIUS, OUTDOOR_WORLD_BOUNDS);
    grid.resolveCircleMoveInto(out, 1600, EXPRESS_LANES.northTop + 10, 0, -60, AVATAR_RADIUS, OUTDOOR_WORLD_BOUNDS);
    expect(out.x).toBeCloseTo(allocRes.x, 4);
    expect(out.y).toBeCloseTo(allocRes.y, 4);
    // North expressway guardrail prevents walking off the road edge at northTop - 28
    expect(out.y).toBeGreaterThan(EXPRESS_LANES.northTop - 28);

    // Basketball sideline cooler (-188, -30) and 3-ball rack (-188, +146) are solid obstacles
    expect(grid.overlapsCircle(BASKETBALL_COURT_POS.x - 188, BASKETBALL_COURT_POS.y - 30, 6)).toBe(true);
    expect(grid.overlapsCircle(BASKETBALL_COURT_POS.x - 188, BASKETBALL_COURT_POS.y + 146, 6)).toBe(true);

    // Calibrated 1:1 motorcycle & BAYAN Jeepney capsules
    expect(MOTO_CAPSULE_HALF_LEN).toBe(25);
    expect(MOTO_CAPSULE_RADIUS).toBe(13);
    expect(JEEP_CAPSULE_HALF_LEN).toBe(54);
    expect(JEEP_CAPSULE_RADIUS).toBe(33);
  });

  it("separates motorcycle Drive/Neutral/Reverse modes and Brake vs Drift physics cleanly", () => {
    const pcx = createInitialMotoDrivetrain("pcx");
    expect(pcx.driveMode).toBe("D");

    // 1. Neutral (N): free-revs RPM on throttle without moving forward
    expect(setMotoDriveMode(pcx, "N").changed).toBe(true);
    for (let i = 0; i < 15; i += 1) {
      stepMotoDrivetrain(pcx, { throttle: 1, brake: 0, driftBrake: 0, steer: 0, dt: 0.04, nowMs: i * 40 });
    }
    expect(pcx.speedKph).toBe(0);
    expect(pcx.rpm).toBeGreaterThan(5500);

    // 2. Reverse (R): Gas backs up smoothly; Brake stops cleanly
    expect(setMotoDriveMode(pcx, "R").changed).toBe(true);
    for (let i = 0; i < 12; i += 1) {
      stepMotoDrivetrain(pcx, { throttle: 1, brake: 0, driftBrake: 0, steer: 0, dt: 0.04, nowMs: 1000 + i * 40 });
    }
    expect(pcx.speedKph).toBeLessThan(-4);
    for (let i = 0; i < 12; i += 1) {
      stepMotoDrivetrain(pcx, { throttle: 0, brake: 1, driftBrake: 0, steer: 0, dt: 0.04, nowMs: 2000 + i * 40 });
    }
    expect(pcx.speedKph).toBe(0);

    // 3. Drive (D): Pure Brake stops at 0 without reversing or drifting; Reverse blocked at speed
    expect(setMotoDriveMode(pcx, "D").changed).toBe(true);
    pcx.speedKph = 50;
    expect(setMotoDriveMode(pcx, "R").changed).toBe(false);
    stepMotoDrivetrain(pcx, { throttle: 0, brake: 1, driftBrake: 0, steer: 1, dt: 0.05, nowMs: 3000 });
    expect(pcx.isDrifting).toBe(false);
    expect(pcx.braking).toBe(true);
    for (let i = 0; i < 40; i += 1) {
      stepMotoDrivetrain(pcx, { throttle: 0, brake: 1, driftBrake: 0, steer: 0, dt: 0.05, nowMs: 3100 + i * 50 });
    }
    expect(pcx.speedKph).toBe(0);

    // 4. Separate Drift input initiates drift slide while pure Brake did not
    pcx.speedKph = 52;
    for (let i = 0; i < 12; i += 1) {
      stepMotoDrivetrain(pcx, { throttle: 0.7, brake: 0, driftBrake: 1, steer: 1, dt: 0.04, nowMs: 6000 + i * 40 });
    }
    expect(pcx.isDrifting).toBe(true);
  });

  it("sculpts organic Kuba curved torso geometry and normalizes custom control layouts", () => {
    const baseTorso = turnedProfile(THREE, [
      [0, -0.24], [0.254, -0.24], [0.293, -0.213], [0.279, -0.14],
      [0.258, -0.055], [0.239, 0.03], [0.236, 0.095], [0.232, 0.154],
      [0.217, 0.202], [0.166, 0.236], [0, 0.24],
    ]);
    const kubaTorso = createCurvedTorsoGeometry(baseTorso, 1.0);
    const basePos = baseTorso.attributes.position!;
    const kubaPos = kubaTorso.attributes.position!;
    let maxBackArchDelta = 0;
    let maxCollarForwardDelta = 0;
    let maxWaistDelta = 0;
    for (let i = 0; i < basePos.count; i += 1) {
      const y = basePos.getY(i);
      const dz = kubaPos.getZ(i) - basePos.getZ(i);
      if (y <= -0.239) maxWaistDelta = Math.max(maxWaistDelta, Math.abs(dz));
      if (y > -0.1 && y < 0.14 && basePos.getZ(i) < -0.15) {
        maxBackArchDelta = Math.max(maxBackArchDelta, -dz);
      }
      if (y > 0.2) {
        maxCollarForwardDelta = Math.max(maxCollarForwardDelta, dz);
      }
    }
    // Waist stays anchored to hips/hem while mid-back curves outward and collar leans forward
    expect(maxWaistDelta).toBeLessThan(0.002);
    expect(maxBackArchDelta).toBeGreaterThan(0.045);
    expect(maxCollarForwardDelta).toBeGreaterThan(0.07);
    baseTorso.dispose();
    kubaTorso.dispose();

    // Custom controls normalization + left-handed mirroring & clamping
    const norm = normalizeWorldControlSettings({
      analogLocked: false,
      buttonScale: 1.8,
      controlOpacity: 0.1,
      leftHanded: true,
      motoSteerMode: "analog",
      customLayout: { stick: { dxPct: 99, dyPct: -99 } },
    });
    expect(norm.analogLocked).toBe(false);
    expect(norm.buttonScale).toBe(1.3);
    expect(norm.controlOpacity).toBe(0.45);
    expect(norm.customLayout?.stick).toEqual({ dxPct: 40, dyPct: -40 });
    const mirroredStick = resolveControlSlotCoords("stick", { ...norm, customLayout: {} });
    expect(mirroredStick.xPct).toBe(88);
  });

  it("sculpts vertex-deformed 3D head geometries for all 5 chin styles without altering the upper face", () => {
    const baseHead = new THREE.SphereGeometry(0.325, 30, 22);
    const geos = createAllSculptedHeadGeos(baseHead);
    expect(geos.normal).toBe(baseHead);

    const basePos = baseHead.attributes.position!;
    for (const style of ["crooked-left", "crooked-right", "long", "square"] as const) {
      const pos = geos[style].attributes.position!;
      let maxUpperDelta = 0;
      for (let i = 0; i < basePos.count; i += 1) {
        if (basePos.getY(i) >= 0) {
          maxUpperDelta = Math.max(
            maxUpperDelta,
            Math.abs(pos.getX(i) - basePos.getX(i)),
            Math.abs(pos.getY(i) - basePos.getY(i)),
            Math.abs(pos.getZ(i) - basePos.getZ(i)),
          );
        }
      }
      expect(maxUpperDelta, `Upper head shifted for ${style}`).toBe(0);
    }

    // Tabingi right shifts lower jaw +X while Tabingi left mirrors symmetrically -X
    let rightShiftAvg = 0;
    let leftShiftAvg = 0;
    let chinSamples = 0;
    const rPos = geos["crooked-right"].attributes.position!;
    const lPos = geos["crooked-left"].attributes.position!;
    for (let i = 0; i < basePos.count; i += 1) {
      if (basePos.getY(i) < -0.18 && basePos.getZ(i) > 0.08) {
        rightShiftAvg += rPos.getX(i) - basePos.getX(i);
        leftShiftAvg += lPos.getX(i) - basePos.getX(i);
        chinSamples += 1;
      }
    }
    expect(chinSamples).toBeGreaterThan(10);
    expect(rightShiftAvg / chinSamples).toBeGreaterThan(0.05);
    expect(leftShiftAvg / chinSamples).toBeLessThan(-0.05);

    // Mahaba Baba extends lower front chin cleanly downward
    const longPos = geos.long.attributes.position!;
    let minLongY = 0;
    for (let i = 0; i < longPos.count; i += 1) {
      minLongY = Math.min(minLongY, longPos.getY(i));
    }
    expect(minLongY).toBeLessThan(-0.4);

    // Panga broadens mandibular jaw angles laterally
    const sqPos = geos.square.attributes.position!;
    let maxJawOut = 0;
    for (let i = 0; i < basePos.count; i += 1) {
      if (basePos.getY(i) < -0.14 && basePos.getY(i) > -0.26 && Math.abs(basePos.getX(i)) > 0.14) {
        maxJawOut = Math.max(maxJawOut, Math.abs(sqPos.getX(i)) - Math.abs(basePos.getX(i)));
      }
    }
    expect(maxJawOut).toBeGreaterThan(0.03);

    for (const g of Object.values(geos)) g.dispose();
  });
});
