import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  FPS_CATWALK_Y,
  FPS_DEATHMAP_BOXES,
  FPS_DEATHMAP_RAMPS,
  FPS_DEATHMAP_SPAWNS,
} from "@/lib/world/fps/fps-deathmap-layout";
import {
  FPS_CROUCH_EYE,
  FPS_STAND_EYE,
  hasFpsLineOfSight,
  raycastFpsShotInto,
  sampleRampHeight,
  stepCombatantPhysics,
  type FpsRayHit,
} from "@/lib/world/fps/fps-physics";
import {
  applyFpsRemoteEvent,
  buySelfFpsItem,
  createDefaultFpsConfig,
  createFpsMatchState,
  equipFpsWeapon,
  setSelfFpsLoadout,
  snapshotFpsFrame,
  stepFpsMatch,
} from "@/lib/world/fps/fps-sim";
import { FPS_CANYON_TOWER_Y } from "@/lib/world/fps/fps-canyon-layout";
import { getFpsAutoBuySequence } from "@/lib/world/fps/fps-economy";
import { setActiveFpsMap } from "@/lib/world/fps/fps-maps";
import { computeFpsSpatialPan } from "@/lib/world/fps/fps-net";
import {
  computeFpsRankTier,
  computeHeadshotPct,
  computeKdRatio,
} from "@/lib/world/fps/fps-leaderboard-types";
import {
  DEFAULT_FPS_CONTROL_SETTINGS,
  normalizeFpsControlSettings,
  type FpsInputState,
} from "@/lib/world/fps/fps-types";
import { buildFullScaleFpsDeathmapArena } from "@/lib/world/outdoors/fps-deathmap-arena";
import { createFpsViewmodelRig } from "@/lib/world/outdoors/fps-viewmodel";

function emptyInput(): FpsInputState {
  return {
    moveX: 0, moveZ: 0, lookDeltaX: 0, lookDeltaY: 0,
    jumpPressed: false, jumpHeld: false, sprintHeld: false, crouchHeld: false,
    fireHeld: false, fireJustPressed: false, scopePressed: false,
    reloadPressed: false, throwHePressed: false, throwFlashPressed: false,
    switchSlot: 0, quickSwitchPressed: false,
  };
}

describe("OJT Deathmap Arena FPS simulation & physics", () => {
  it("validates 90m x 90m cs_deathmap ramps, spawns, and wall occlusion", () => {
    expect(FPS_DEATHMAP_BOXES.length).toBeGreaterThan(25);
    expect(FPS_DEATHMAP_RAMPS.length).toBe(4);
    expect(FPS_DEATHMAP_SPAWNS.length).toBe(12);

    // West North ramp rises smoothly from 0 at z=-20.5 to FPS_CATWALK_Y at z=-11
    const yStart = sampleRampHeight(-26, -20.4);
    const yMid = sampleRampHeight(-26, -15.75);
    const yTop = sampleRampHeight(-26, -11.1);
    expect(yStart).toBeGreaterThanOrEqual(0);
    expect(yStart).toBeLessThan(0.2);
    expect(yMid).toBeCloseTo(FPS_CATWALK_Y * 0.5, 1);
    expect(yTop).toBeGreaterThan(FPS_CATWALK_Y - 0.2);

    // Center pedestal / walls occlude line-of-sight across the solid north base divider
    expect(hasFpsLineOfSight(-14, 1.5, -36, -14, 1.5, -26)).toBe(false);
    // Open courtyard lane (x = -7 passes cleanly beside mid-wall-s) has clear sightline
    expect(hasFpsLineOfSight(-7, 1.5, 20, -7, 1.5, 10)).toBe(true);
  });

  it("simulates crisp FPS movement physics: acceleration, friction, jump, and crouch", () => {
    const st = createFpsMatchState(createDefaultFpsConfig("1v1"), "u1", "Kurt");
    const self = st.combatants[0]!;
    self.x = 0; self.y = 0; self.z = 22; self.yaw = Math.PI; // facing -Z

    // Accelerate forward
    for (let i = 0; i < 20; i += 1) {
      stepCombatantPhysics(self, 0, 1, false, false, 1.0, 0.016);
    }
    expect(Math.hypot(self.vx, self.vz)).toBeGreaterThan(4.5);

    // Ground friction brings player to crisp stop when releasing input
    for (let i = 0; i < 40; i += 1) {
      stepCombatantPhysics(self, 0, 0, false, false, 1.0, 0.016);
    }
    expect(Math.hypot(self.vx, self.vz)).toBeLessThan(0.25);

    // Jump & gravity arc
    stepCombatantPhysics(self, 0, 0, true, false, 1.0, 0.016);
    expect(self.grounded).toBe(false);
    expect(self.vy).toBeGreaterThan(5);
    expect(self.y).toBeGreaterThan(0);

    // Land & crouch smoothly lowers eye height
    for (let i = 0; i < 80; i += 1) {
      stepCombatantPhysics(self, 0, 0, false, true, 1.0, 0.016);
    }
    expect(self.grounded).toBe(true);
    expect(self.crouching).toBe(true);
    expect(self.eyeHeight).toBeLessThan(FPS_STAND_EYE - 0.35);
    expect(self.eyeHeight).toBeCloseTo(FPS_CROUCH_EYE, 1);
  });

  it("distinguishes headshots (2x+) from body shots and handles elimination & remote sync", () => {
    const cfg = createDefaultFpsConfig("1v1");
    cfg.ruleset = "elimination";
    cfg.isMultiplayer = true;
    cfg.roomId = "room-test";
    const st = createFpsMatchState(cfg, "u1", "Kurt");
    st.phase = "playing";
    const self = st.combatants[0]!;
    const bot = st.combatants[1]!;

    // Position face-to-face in open lane with no spawn shield
    self.x = 0; self.y = 0; self.z = 10; self.yaw = Math.PI; self.pitch = 0; self.spawnShieldTimer = 0;
    bot.x = 0; bot.y = 0; bot.z = 4; bot.spawnShieldTimer = 0;

    // Raycast directly at head sphere -> headshot === true
    const hit: FpsRayHit = { hit: false, dist: 0, x: 0, y: 0, z: 0, targetId: null, headshot: false };
    raycastFpsShotInto(0, 1.48, 10, 0, 0, -1, 50, self.id, self.team, st.combatants, hit);
    expect(hit.targetId).toBe(bot.id);
    expect(hit.headshot).toBe(true);

    // Equip AWP and fire headshot -> instant elimination + round_end transition
    setSelfFpsLoadout(st, "awp");
    self.fireCooldown = 0;
    self.pitch = Math.atan2(1.48 - self.eyeHeight, 6);
    const inp = emptyInput();
    inp.fireHeld = true;
    inp.fireJustPressed = true;
    stepFpsMatch(st, inp, DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    expect(bot.alive).toBe(false);
    expect(st.alphaScore).toBe(1);
    expect(st.phase).toBe("round_end");

    // Verify quick-switch preserves remaining weapon ammo (no infinite reload exploit!)
    self.ammoInMag = 2;
    equipFpsWeapon(self, "deagle");
    expect(self.weapon).toBe("deagle");
    equipFpsWeapon(self, "awp");
    expect(self.ammoInMag).toBe(2);

    // Verify remote move ingestion + clean fps_leave removal
    applyFpsRemoteEvent(st, {
      type: "fps_move",
      roomId: "room-test",
      userId: "remote-2",
      name: "Teammate",
      team: "bravo",
      x: 5, y: 0, z: -5, yaw: 0, pitch: 0,
      crouching: false, weapon: "m4a1", alive: true, hp: 100, armor: 50,
    });
    expect(st.combatants.some((c) => c.id === "remote-2")).toBe(true);
    applyFpsRemoteEvent(st, { type: "fps_leave", roomId: "room-test", userId: "remote-2" });
    expect(st.combatants.some((c) => c.id === "remote-2")).toBe(false);
  });

  it("blocks walking and shooting sideways through solid catwalk ramps", () => {
    const st = createFpsMatchState(createDefaultFpsConfig("1v1"), "u1", "Kurt");
    const self = st.combatants[0]!;
    // Stand outside the high end of West North ramp (x=-29.5, z=-12, y=0) and push East (+X) into its side wall
    self.x = -29.35; self.y = 0; self.z = -12; self.yaw = Math.PI / 2;
    for (let i = 0; i < 15; i += 1) {
      stepCombatantPhysics(self, 0, 1, false, false, 1.0, 0.016);
    }
    // Must stay pushed outside ramp minX (-28.8) instead of clipping inside or teleporting to y=3.2
    expect(self.x).toBeLessThan(-28.7);
    expect(self.y).toBeLessThan(0.5);

    // Raycast through the solid side of the ramp at y=1.0 must be occluded
    expect(hasFpsLineOfSight(-31, 1.0, -12, -21, 1.0, -12)).toBe(false);
  });

  it("normalizes customizable FPS control settings and builds/disposes 3D arena cleanly", () => {
    const norm = normalizeFpsControlSettings({
      mouseSensitivity: 99,
      touchSensitivity: 0.01,
      autoFire: true,
      crosshairColor: "#38BDF8",
      mobileLayout: { fireBtn: { dxPct: 120, dyPct: -10 } },
    });
    expect(norm.mouseSensitivity).toBe(3);
    expect(norm.touchSensitivity).toBe(0.3);
    expect(norm.autoFire).toBe(true);
    expect(norm.crosshairColor).toBe("#38BDF8");
    expect(norm.mobileLayout.fireBtn).toEqual({ dxPct: 42, dyPct: -10 });

    // Stub minimal canvas document for Node test environment
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = {
      createElement: () => ({
        width: 256,
        height: 256,
        getContext: () => ({
          fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "", textBaseline: "",
          fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {},
          arc() {}, fill() {}, stroke() {},
          createLinearGradient: () => ({ addColorStop() {} }),
          createRadialGradient: () => ({ addColorStop() {} }),
        }),
      }),
    };
    try {
      const st = createFpsMatchState(createDefaultFpsConfig("ffa"), "u1", "Kurt");
      st.phase = "playing";
      const arena = buildFullScaleFpsDeathmapArena(THREE, "balanced", 4);
      const vm = createFpsViewmodelRig(THREE);
      const frame = snapshotFpsFrame(st);
      arena.syncFrame(frame, 1.0, "balanced", 0.016);
      vm.sync(frame.self, 0.016, 1.6, 0.5);
      expect(arena.root.children.length).toBeGreaterThan(0);
      expect(vm.root.visible).toBe(true);
      arena.dispose();
      vm.dispose();
    } finally {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  });

  it("buffers semi-auto fire clicks, cancels recoil via pull-down without over-dip, and auto-switches at 0/0 ammo", () => {
    const st = createFpsMatchState(createDefaultFpsConfig("1v1"), "u1", "Kurt");
    st.phase = "playing";
    const self = st.combatants[0]!;
    self.x = 0; self.y = 0; self.z = 20; self.yaw = Math.PI; self.pitch = 0; self.spawnShieldTimer = 0;

    // 1. Semi-auto fire buffer: click Deagle 50ms before cooldown ends -> fires when cooldown reaches 0
    equipFpsWeapon(self, "deagle");
    self.fireCooldown = 0.05;
    const clickInp = emptyInput();
    clickInp.fireJustPressed = true;
    stepFpsMatch(st, clickInp, DEFAULT_FPS_CONTROL_SETTINGS, 0.02);
    expect(self.ammoInMag).toBe(7); // still on cooldown, click is buffered
    stepFpsMatch(st, emptyInput(), DEFAULT_FPS_CONTROL_SETTINGS, 0.04);
    expect(self.ammoInMag).toBe(6); // buffered click fired automatically!

    // 2. CS/Valorant pull-down recoil control: firing AK-47 raises recoilPitch; pulling down cancels it without over-dipping base pitch
    equipFpsWeapon(self, "ak47");
    self.fireCooldown = 0;
    self.pitch = 0;
    const fireInp = emptyInput();
    fireInp.fireHeld = true;
    fireInp.fireJustPressed = true;
    stepFpsMatch(st, fireInp, DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    const climbed = self.recoilPitch;
    expect(climbed).toBeGreaterThan(0.01);

    const pullDown = emptyInput();
    pullDown.lookDeltaY = -climbed;
    stepFpsMatch(st, pullDown, DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    expect(self.recoilPitch).toBeLessThan(0.002);
    expect(Math.abs(self.pitch)).toBeLessThan(0.003); // did NOT over-dip into the floor!

    // 3. Zero-ammo (0/0) auto-switch prevents permanent shooting lock
    self.ammoInMag = 0;
    self.ammoReserve = 0;
    self.fireCooldown = 0;
    const emptyFire = emptyInput();
    emptyFire.fireHeld = true;
    emptyFire.fireJustPressed = true;
    stepFpsMatch(st, emptyFire, DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    expect(self.weapon).toBe("deagle");

    // 4. FFA combatants must spawn at distinct spread-out points (never stacked inside self!)
    const ffa = createFpsMatchState(createDefaultFpsConfig("ffa"), "u1", "Kurt");
    for (let i = 1; i < ffa.combatants.length; i += 1) {
      const a = ffa.combatants[0]!;
      const b = ffa.combatants[i]!;
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(5);
    }

    // 5. Leaderboard rank tier, K/D, and headshot percentage math
    expect(computeFpsRankTier(0, 0)).toBe("Silver");
    expect(computeFpsRankTier(40, 1)).toBe("Gold Nova");
    expect(computeFpsRankTier(400, 5)).toBe("Global Elite");
    expect(computeKdRatio(15, 5)).toBe(3);
    expect(computeKdRatio(7, 0)).toBe(7);
    expect(computeHeadshotPct(6, 12)).toBe(50);
  });

  it("supports Canyon Fortress map, CS economy buy menu, sprint, and physics grenades", () => {
    const cfg = createDefaultFpsConfig("ffa");
    cfg.mapId = "cs_canyon";
    const st = createFpsMatchState(cfg, "u1", "Kurt");
    st.phase = "playing";
    const self = st.combatants[0]!;

    // 1. Canyon Fortress sniper watchtower ramp rises smoothly to FPS_CANYON_TOWER_Y
    expect(sampleRampHeight(-21.3, -18.5)).toBeGreaterThan(FPS_CANYON_TOWER_Y - 0.3);
    // Firing window in South Fort (x = -3.2, y = 1.75) has clear sightline through the bunker wall!
    expect(hasFpsLineOfSight(-3.2, 1.75, 21.5, -3.2, 1.75, 14.0)).toBe(true);

    // 2. Classic CS Buy Zone + Buy Menu + Auto-Buy (F1) + Extended Arsenal
    expect(self.inBuyZone).toBe(true); // spawns inside South Fort Buy Zone
    self.money = 4600;
    self.armor = 50;
    self.loadout.primary = "mp5";
    self.heGrenades = 0;
    self.flashbangs = 0;
    expect(getFpsAutoBuySequence(self)).toEqual(["armor", "m4a1", "hegrenade", "flashbang"]);

    self.money = 3500;
    self.armor = 50;
    expect(buySelfFpsItem(st, "awp").ok).toBe(false); // $4750 > $3500
    expect(buySelfFpsItem(st, "armor").ok).toBe(true);
    expect(self.armor).toBe(100);
    expect(buySelfFpsItem(st, "scout").ok).toBe(true);
    expect(self.weapon).toBe("scout");
    expect(self.money).toBe(100);

    // Leaving the Buy Zone disables buying immediately
    self.x = 0; self.z = 0;
    stepFpsMatch(st, emptyInput(), DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    expect(self.inBuyZone).toBe(false);
    self.money = 5000;
    expect(buySelfFpsItem(st, "usp").ok).toBe(false);

    // Returning to Buy Zone restores buying, but getting hit locks Buy Zone for 5s
    self.x = 0; self.z = 26;
    stepFpsMatch(st, emptyInput(), DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    expect(self.inBuyZone).toBe(true);
    expect(buySelfFpsItem(st, "usp").ok).toBe(true);
    expect(self.loadout.secondary).toBe("usp");
    self.buyZoneLockTimer = 5.0;
    stepFpsMatch(st, emptyInput(), DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    expect(self.inBuyZone).toBe(false);
    expect(buySelfFpsItem(st, "p90").ok).toBe(false);

    // 3. Throw HE grenade -> launches physics projectile & detonates after fuse
    self.heGrenades = 1;
    const beforeHe = self.heGrenades;
    const throwInp = emptyInput();
    throwInp.throwHePressed = true;
    stepFpsMatch(st, throwInp, DEFAULT_FPS_CONTROL_SETTINGS, 0.016);
    expect(self.heGrenades).toBe(beforeHe - 1);
    expect(st.grenades.length).toBe(1);
    for (let i = 0; i < 40; i += 1) {
      stepFpsMatch(st, emptyInput(), DEFAULT_FPS_CONTROL_SETTINGS, 0.05);
    }
    expect(st.grenades.some((g) => g.ownerId === self.id)).toBe(false);

    // 4. Sprint boosts speed over regular run
    self.x = 0; self.y = 0; self.z = 4; self.vx = 0; self.vz = 0; self.yaw = Math.PI;
    for (let i = 0; i < 20; i += 1) {
      stepCombatantPhysics(self, 0, 1, false, false, 1.0, 0.016, true);
    }
    expect(self.sprinting).toBe(true);
    expect(Math.hypot(self.vx, self.vz)).toBeGreaterThan(7.8);

    // Reset active map back to default for subsequent tests
    setActiveFpsMap("cs_deathmap");
  });

  it("computes spatial stereo panning, silent crouch footsteps, and remote reload/K-D sync", () => {
    // Facing +Z (yaw = 0): right vector is (-1, 0), left vector is (+1, 0)
    const listener = { x: 0, z: 0, yaw: 0 };
    expect(computeFpsSpatialPan(listener, -10, 0)).toBeGreaterThan(0.8);
    expect(computeFpsSpatialPan(listener, 10, 0)).toBeLessThan(-0.8);
    expect(Math.abs(computeFpsSpatialPan(listener, 0, 10))).toBeLessThan(0.05);

    const cfg = createDefaultFpsConfig("ffa");
    cfg.isMultiplayer = true;
    cfg.roomId = "room-test";
    const st = createFpsMatchState(cfg, "u1", "Kurt");
    st.phase = "playing";
    const self = st.combatants[0]!;
    self.x = 0; self.y = 0; self.z = 0; self.yaw = 0;

    // Running produces footsteps; crouching produces silent stealth movement
    let runSteps = 0;
    const runInp = emptyInput();
    runInp.moveZ = 1;
    for (let i = 0; i < 30; i += 1) {
      stepFpsMatch(st, runInp, DEFAULT_FPS_CONTROL_SETTINGS, 0.03);
      runSteps += st.cues.filter((c) => c.kind === "footstep").length;
    }
    expect(runSteps).toBeGreaterThan(0);

    let crouchSteps = 0;
    const crouchInp = emptyInput();
    crouchInp.moveZ = 1;
    crouchInp.crouchHeld = true;
    for (let i = 0; i < 30; i += 1) {
      stepFpsMatch(st, crouchInp, DEFAULT_FPS_CONTROL_SETTINGS, 0.03);
      crouchSteps += st.cues.filter((c) => c.kind === "footstep").length;
    }
    expect(crouchSteps).toBe(0);

    // Remote player move syncs reload animation state and K/D scoreboard counts
    applyFpsRemoteEvent(st, {
      type: "fps_move",
      roomId: "room-test",
      userId: "u2",
      name: "Teammate",
      team: "ffa",
      x: 5, y: 0, z: 5, vx: 2, vz: 0, yaw: 0, pitch: 0,
      crouching: false, sprinting: true, reloading: true,
      weapon: "m4a1", alive: true, hp: 90, armor: 80, kills: 4, deaths: 1,
    });
    const remote = st.combatants.find((c) => c.id === "u2")!;
    expect(remote).toBeDefined();
    expect(remote.reloadTimer).toBeGreaterThan(0);
    expect(remote.kills).toBe(4);
    expect(remote.deaths).toBe(1);
  });

  it("enforces 5-second Buy Freeze, blocks downward ramp wallbangs, and hides crouching players behind cover", () => {
    setActiveFpsMap("cs_canyon");
    const cfg = createDefaultFpsConfig("ffa");
    cfg.mapId = "cs_canyon";
    const st = createFpsMatchState(cfg, "me", "Kurt");
    const self = st.combatants[0]!;

    // 1. Starts in 5-second Buy Freeze inside a valid Buy Zone
    expect(st.phase).toBe("countdown");
    expect(st.countdownSec).toBe(5);
    expect(self.inBuyZone).toBe(true);

    // Can buy gear and look around during Buy Freeze while bots stay frozen
    expect(buySelfFpsItem(st, "armor").ok).toBe(true);
    const startYaw = self.yaw;
    const lookInp = emptyInput();
    lookInp.lookDeltaX = 0.25;
    stepFpsMatch(st, lookInp, DEFAULT_FPS_CONTROL_SETTINGS, 0.05);
    expect(self.yaw).toBeCloseTo(startYaw + 0.25, 4);
    expect(self.hp).toBe(100);

    // 2. Downward shot entering the air above a solid ramp wedge is blocked by the ramp slope (no wallbang!)
    setActiveFpsMap("cs_deathmap");
    const clearThroughRamp = hasFpsLineOfSight(-26, 2.8, -22, -26, 0.5, -10);
    expect(clearThroughRamp).toBe(false);

    // 3. Crouching player behind 1.15m concrete fort sill on cs_canyon is occluded from bot LOS
    setActiveFpsMap("cs_canyon");
    const seesCrouched = hasFpsLineOfSight(0, 1.54, 10, 0, 0.9, 20.5);
    expect(seesCrouched).toBe(false);
    setActiveFpsMap("cs_deathmap");
  });
});
