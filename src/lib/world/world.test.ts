import { describe, expect, it } from "vitest";
import {
  buildDeskSlots,
  buildStaticColliders,
  computeDeskTier,
  findNearestInteractable,
  getGroundElevation,
  GROUND_Y,
  isOnInteriorExitMat,
  isShopZoneId,
  OFFICE_FLOOR_Y,
  pickOjtFortune,
  resolveAvatarMovement,
  resolveInteriorMovement,
  SHOP_INTERIOR_BOUNDS,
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

    // Pushing directly into desk 0 blocks Y while allowing X slide
    const desk0 = desks[0]!;
    const hitDesk = resolveAvatarMovement(
      desk0.seatX,
      desk0.y + desk0.h + 18,
      10,
      -30,
      colliders,
    );
    expect(hitDesk.x).toBeCloseTo(desk0.seatX + 10, 1);
    expect(hitDesk.y).toBeCloseTo(desk0.y + desk0.h + 18, 1);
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
});
