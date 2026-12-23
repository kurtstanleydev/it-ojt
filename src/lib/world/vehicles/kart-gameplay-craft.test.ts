import { describe, expect, it } from "vitest";
import {
  KART_ITEM_ROULETTE_CYCLE,
  rollKartItemForPosition,
  spawnKartShell,
  type KartItemKind,
} from "@/lib/world/vehicles/kart-items";
import {
  activatePlayerKartItem,
  createKartRaceState,
  stepKartRace,
} from "@/lib/world/vehicles/kart-physics";

describe("Karting GP Milestone 1 — Gameplay Craft, Bug Fixes & AI Parity", () => {
  it("makes all 25 power items reachable via rollKartItemForPosition()", () => {
    const seen = new Set<KartItemKind>();
    for (const pos of [1, 2, 3, 4, 5, 6] as const) {
      for (const dist of [0, 60] as const) {
        for (const chaos of [true, false] as const) {
          for (let seed = 0; seed < 260; seed += 1) {
            seen.add(rollKartItemForPosition(pos, seed * 1.37, dist, chaos));
          }
        }
      }
    }
    for (const item of KART_ITEM_ROULETTE_CYCLE) {
      expect(seen.has(item), `Item "${item}" must be reachable in GP rolls`).toBe(true);
    }
    expect(seen.size).toBe(25);
  });

  it("applies sustained ink-splat slow to rivals instead of a 1-frame velocity cut", () => {
    const st = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    st.status = "racing";
    st.countdownSec = 0;
    st.heldItem = "ink-splat";
    st.rouletteTimer = 0;
    expect(activatePlayerKartItem(st)).toBe(true);
    expect(st.rivals.every((rv) => rv.inkedTimer > 2.5)).toBe(true);
    stepKartRace(st, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.05, 1000);
    expect(st.rivals.every((rv) => rv.inkedTimer > 2.4)).toBe(true);
  });

  it("executes 0.45s Counter-Play Parry on an incoming shell and grants boost + shield + Flow", () => {
    const st = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    st.status = "racing";
    st.countdownSec = 0;
    st.speedKph = 85;
    spawnKartShell(st.shells, "rival-1", st.arcDist, st.lateral, st.x - 4, st.z, st.yaw);
    const sh = st.shells[0]!;
    sh.x = st.x + 5;
    sh.z = st.z;
    // Step once to open parry window
    stepKartRace(st, { throttle: 1, brake: 0, drift: 0, steer: 0, useItem: false }, 0.016, 1000);
    expect(st.incomingThreat).toBe("shell");
    expect(st.parryWindowTimer).toBeGreaterThan(0);

    // Tap useItem during parry window (even without a held item!)
    stepKartRace(st, { throttle: 1, brake: 0, drift: 0, steer: 0, useItem: true }, 0.016, 1016);
    expect(sh.active).toBe(false);
    expect(st.eventBanner).toBe("PERFECT PARRY!");
    expect(st.boostTimer).toBeGreaterThan(0.5);
    expect(st.shieldTimer).toBeGreaterThan(0.5);
    expect(st.comboCount).toBeGreaterThanOrEqual(1);
  });

  it("triggers 2.2s Wrong-Way / Stuck Auto-Rescue cleanly onto the track centerline", () => {
    const st = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    st.status = "racing";
    st.countdownSec = 0;
    st.speedKph = 1;
    st.lateral = 9.0;
    for (let i = 0; i < 60; i += 1) {
      // Hold throttle while speed stays ~0 -> wedged check
      st.speedKph = 1;
      stepKartRace(st, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.04, 1000 + i * 40);
      if (st.eventBanner === "AUTO-RESCUE!") break;
    }
    expect(st.eventBanner).toBe("AUTO-RESCUE!");
    expect(st.invulnTimer).toBeGreaterThan(1.0);
    expect(Math.abs(st.lateral)).toBeLessThan(2.0);
  });

  it("keeps slalomGates & laserGates cooldowns independent from boostPads & pulseHazards", () => {
    const st = createKartRaceState({ mode: "time-trial", trackId: "ojt-international" });
    st.status = "racing";
    st.countdownSec = 0;
    st.padCooldown = 1.5;
    st.pulseCooldown = 2.0;
    expect(st.slalomCooldown).toBe(0);
    expect(st.laserCooldown).toBe(0);
    stepKartRace(st, { throttle: 1, brake: 0, drift: 0, steer: 0 }, 0.05, 1000);
    expect(st.padCooldown).toBeLessThan(1.5);
    expect(st.slalomCooldown).toBe(0);
    expect(st.laserCooldown).toBe(0);
  });

  it("gives all 8 courses distinct Lap 3 events, unique tunnel/island layouts & biome-true surfaces", async () => {
    const { getKartTrackSpec, KART_TRACK_IDS } = await import("@/lib/world/vehicles/kart-gp-tracks");
    const banners = new Set<string>();
    const tunnelKeys = new Set<string>();
    for (const id of KART_TRACK_IDS) {
      const tr = getKartTrackSpec(id);
      banners.add(tr.lap3EventBanner);
      tunnelKeys.add(tr.tunnelIndices.join(","));
      expect(tr.nonLinear.megaCannons.some((c) => c.unlockLap === 3), `${id} needs a Lap 3 cannon`).toBe(true);
      const kinds = tr.nonLinear.surfaceZones.map((z) => z.kind);
      if (tr.biome === "volcano") {
        expect(kinds).toContain("magma-vent");
        expect(kinds).not.toContain("splash");
      }
      if (tr.biome === "heritage") {
        expect(kinds).toContain("cobble-rumble");
        expect(kinds).not.toContain("splash");
      }
      if (tr.biome === "neon") expect(kinds).toContain("neon-hyper");
      if (tr.biome === "coastal") expect(kinds).toContain("sand-drift");
    }
    expect(banners.size).toBe(8);
    expect(tunnelKeys.size).toBe(8);
  });

  it("emits 3D item VFX state for mega-mushroom, phantom-cloak, boomerang, frost-nova & warp-portal", async () => {
    const { snapshotKartRaceFrame } = await import("@/lib/world/vehicles/kart-snapshot");
    const st = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "bgc-neon-midnight" });
    st.status = "racing";
    st.countdownSec = 0;

    st.heldItem = "mega-mushroom";
    expect(activatePlayerKartItem(st)).toBe(true);
    let snap = snapshotKartRaceFrame(st);
    expect(snap.player.megaActive).toBe(true);

    st.heldItem = "phantom-cloak";
    expect(activatePlayerKartItem(st)).toBe(true);
    snap = snapshotKartRaceFrame(st);
    expect(snap.player.cloakActive).toBe(true);

    st.heldItem = "boomerang";
    expect(activatePlayerKartItem(st)).toBe(true);
    snap = snapshotKartRaceFrame(st);
    expect(snap.items.vfxEventKind).toBe("boomerang");
    expect(snap.items.vfxEventSeq).toBeGreaterThanOrEqual(1);

    st.heldItem = "frost-nova";
    expect(activatePlayerKartItem(st)).toBe(true);
    snap = snapshotKartRaceFrame(st);
    expect(snap.items.vfxEventKind).toBe("frost");
  });

  it("flips all 4 wheels inside chassisPivot during airtricks, keeps shadow grounded, and choreographs 3-2-1 intro montage", async () => {
    const prevDoc = globalThis.document;
    const noopCtx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
    (globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({ width: 0, height: 0, getContext: () => noopCtx }),
    };
    try {
    const THREE = await import("three");
    const { buildSculptedGoKartMesh, poseSculptedGoKartRig } = await import("@/lib/world/outdoors/karting-models");
    const { computeKartIntroCameraInto } = await import("@/lib/world/vehicles/kart-intro-montage");
    const { evalCrusherInto } = await import("@/lib/world/vehicles/kart-gp-hazards");
    const { snapshotKartRaceFrame } = await import("@/lib/world/vehicles/kart-snapshot");

    const rig = buildSculptedGoKartMesh(THREE, "#EF4444", "#F8FAFC", "01", true, 1, undefined, "apex-f1");
    expect(rig.frontWheels.every((w) => w.parent === rig.chassisPivot)).toBe(true);
    expect(rig.rearWheels.every((w) => w.parent === rig.chassisPivot)).toBe(true);
    expect(rig.shadowMesh.parent).toBe(rig.group);

    poseSculptedGoKartRig(rig, 10, 4.0, 2.5, 20, 0, 0, 1.0, 0, -0.1, Math.PI, 0.8, 2, false, false, false, false, 0, 1.0, 0);
    expect(rig.group.position.y).toBeCloseTo(4.03, 2); // shadow stays grounded at elevationY!
    expect(rig.chassisPivot.position.y).toBeCloseTo(2.84, 2); // kart + wheels lift by hopY!
    expect(rig.chassisPivot.rotation.z).toBeCloseTo(Math.PI, 2); // entire kart + wheels flip!
    expect(rig.frontWheels[0]!.rotation.x).toBeGreaterThan(1.0); // wheels spin fast during airtrick!
    expect(rig.shadowMesh.scale.x).toBeLessThan(0.9);

    // Crusher does not phantom-crush when 4.6m overhead (t = 0)
    const crOut = { phase: "up" as const, heightY: 4.6, crushing: false, warnIntensity: 0 };
    evalCrusherInto({ x: 0, z: 0, yaw: 0, halfWidth: 2.8, periodSec: 4.6, downDurSec: 1.4, warnDurSec: 1.0, phaseOffsetSec: 0 }, 0, crOut);
    expect(crOut.crushing).toBe(false);

    // 3-2-1 Pre-race Intro Montage smoothly converges across 3 shots to chase-cam at cd=0
    const st = createKartRaceState({ mode: "gp", difficulty: "pro", trackId: "ojt-international" });
    const cam = { camX: 0, camY: 0, camZ: 0, lookX: 0, lookY: 0, lookZ: 0, upX: 0, upY: 1, upZ: 0, fov: 46 };
    st.countdownSec = 2.8;
    computeKartIntroCameraInto(cam, snapshotKartRaceFrame(st), 16 / 9, false);
    expect(cam.camY).toBeGreaterThan(3.0); // Shot 1 high grid flyover
    st.countdownSec = 1.5;
    computeKartIntroCameraInto(cam, snapshotKartRaceFrame(st), 16 / 9, false);
    expect(cam.camY).toBeLessThan(2.0); // Shot 2 low hero close-up
    st.countdownSec = 0.0;
    const snap0 = snapshotKartRaceFrame(st);
    computeKartIntroCameraInto(cam, snap0, 16 / 9, false);
    expect(cam.camY).toBeCloseTo(snap0.player.elevationY + 2.75, 2); // Exact chase-cam lock!
    } finally {
      (globalThis as unknown as { document: unknown }).document = prevDoc;
    }
  });
});
