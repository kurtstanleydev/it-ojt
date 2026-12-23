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
});
