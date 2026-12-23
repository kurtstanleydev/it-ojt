/**
 * Mario Kart / Beach Buggy Adventure Setpieces for ALL 8 Grand Prix Circuits:
 * - Drive-through biome tunnels & overhead arches (Lava Cavern, Neon Holo-Tunnel, Stone Bastion + Fiesta Banderitas,
 *   Timber Mountain Arch, Tropical Tiki Surf Arch, Motorsport GP Arch)
 * - Cable-stayed Suspension Bridge Towers crowning elevated viaduct crests
 * - Sculpted Perimeter Horizon Peaks, Erupting Volcano Cone w/ Glowing Lava Crater, Coastal Sailboats & Islands
 *
 * Added to `staticGroup` BEFORE `optimizeStaticSubtree`, so all static geometry merges into <= 4 extra draw calls!
 */
import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";

function addDriveThroughArch(
  three: typeof THREE,
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  yaw: number,
  halfSpan: number,
  wallMat: THREE.Material,
  accentMat: THREE.Material,
  glowMat: THREE.Material,
  isTunnelRib: boolean,
): void {
  const arch = new three.Group();
  arch.position.set(x, y, z);
  arch.rotation.y = yaw;
  const clearH = 7.4;
  const colH = clearH + y;
  const colY = clearH * 0.5 - y * 0.5;
  const depth = isTunnelRib ? 3.8 : 1.9;
  for (const s of [-1, 1] as const) {
    const col = new three.Mesh(softBox(three, 1.85, colH, depth, 0.14), wallMat);
    col.position.set(s * (halfSpan + 1.25), colY, 0);
    arch.add(col);
    const strip = new three.Mesh(new three.BoxGeometry(0.28, clearH - 0.8, depth + 0.16), glowMat);
    strip.position.set(s * (halfSpan + 0.32), clearH * 0.5, 0);
    arch.add(strip);
  }
  const topBeam = new three.Mesh(softBox(three, (halfSpan + 2.2) * 2, 1.55, depth + 0.2, 0.16), wallMat);
  topBeam.position.set(0, clearH + 0.45, 0);
  const accentTrim = new three.Mesh(new three.BoxGeometry((halfSpan + 1.4) * 2, 0.34, depth + 0.36), accentMat);
  accentTrim.position.set(0, clearH - 0.25, 0);
  const underGlow = new three.Mesh(new three.BoxGeometry((halfSpan + 0.4) * 2, 0.22, 0.42), glowMat);
  underGlow.position.set(0, clearH - 0.38, 0);
  arch.add(topBeam, accentTrim, underGlow);
  group.add(arch);
}

function addSuspensionBridgePylons(
  three: typeof THREE,
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  yaw: number,
  halfSpan: number,
  steelMat: THREE.Material,
  accentMat: THREE.Material,
  cableMat: THREE.Material,
): void {
  const pylon = new three.Group();
  pylon.position.set(x, y, z);
  pylon.rotation.y = yaw;
  const topH = 12.5;
  const totalH = topH + y;
  const midY = topH * 0.5 - y * 0.5;
  for (const s of [-1, 1] as const) {
    const tower = new three.Mesh(softBox(three, 1.15, totalH, 1.15, 0.08), steelMat);
    tower.position.set(s * (halfSpan + 1.1), midY, 0);
    pylon.add(tower);
    // Diagonal suspension cables fanning fore & aft down to bridge guardrail
    for (const dz of [-1, 1] as const) {
      for (const frac of [0.55, 0.88] as const) {
        const len = 11.5 * frac;
        const cable = new three.Mesh(new three.CylinderGeometry(0.065, 0.065, len, 5), cableMat);
        cable.position.set(s * (halfSpan + 0.95), topH * (0.42 + frac * 0.26), dz * len * 0.42);
        cable.rotation.x = dz * -0.68;
        pylon.add(cable);
      }
    }
  }
  const crossTop = new three.Mesh(softBox(three, (halfSpan + 1.5) * 2, 0.85, 0.95, 0.06), accentMat);
  crossTop.position.set(0, topH - 0.8, 0);
  const crossMid = new three.Mesh(softBox(three, (halfSpan + 1.3) * 2, 0.55, 0.72, 0.05), steelMat);
  crossMid.position.set(0, 8.2, 0);
  pylon.add(crossTop, crossMid);
  group.add(pylon);
}

/** Populates `staticGroup` with adventure tunnels, suspension bridge towers, fiesta arches & iconic biome horizon landmarks. */
export function addGpAdventureSetpieces(
  three: typeof THREE,
  staticGroup: THREE.Group,
  track: KartTrackSpec,
): void {
  const pts = track.splinePoints;
  const ys = track.loop.pointsY;
  const hws = track.loop.halfWidths;
  const yaws = track.loop.segYaw;
  const n = pts.length;

  const wallColor =
    track.biome === "volcano" ? "#3F2E32"
      : track.biome === "neon" ? "#1E293B"
        : track.biome === "heritage" ? "#B89B76"
          : track.biome === "coastal" ? "#8D623B"
            : track.biome === "touge" ? "#57534E"
              : "#334155";
  const glowColor =
    track.biome === "volcano" ? "#FB923C"
      : track.biome === "neon" ? "#22D3EE"
        : track.biome === "heritage" ? "#FACC15"
          : track.biome === "coastal" ? "#38BDF8"
            : track.biome === "touge" ? "#34D399"
              : "#F8FAFC";

  const wallMat = new three.MeshLambertMaterial({ color: wallColor });
  const accentMat = new three.MeshLambertMaterial({ color: track.accentHex });
  const glowMat = new three.MeshBasicMaterial({ color: glowColor });
  const steelMat = new three.MeshLambertMaterial({ color: track.biome === "neon" ? "#334155" : "#475569" });
  const cableMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });

  // 1. Unique Per-Course Drive-Through Adventure Tunnel Cluster + Second Landmark Arch
  const tun = track.tunnelIndices;
  for (let ti = 0; ti < tun.length; ti += 1) {
    const k = tun[ti]! % n;
    const p = pts[k]!;
    addDriveThroughArch(
      three, staticGroup, p.x, ys[k] ?? 0, p.z, yaws[k] ?? 0,
      (hws[k] ?? track.trackHalfWidth) + 0.4, wallMat, accentMat, glowMat, ti < 3,
    );
  }

  // 1b. Static Dual-Lane Split Island Dividers & Hairpin Shortcut Entrance Arches (merged into staticGroup -> 0 extra draws!)
  for (const isl of track.nonLinear.splitIslands) {
    const div = new three.Mesh(softBox(three, isl.halfWidth * 2, 2.35, isl.halfLen * 2, 0.14), wallMat);
    div.position.set(isl.x, isl.y + 1.18, isl.z);
    div.rotation.y = isl.yaw;
    const cap = new three.Mesh(new three.BoxGeometry(isl.halfWidth * 1.7, 0.24, isl.halfLen * 1.85), accentMat);
    cap.position.set(isl.x, isl.y + 2.42, isl.z);
    cap.rotation.y = isl.yaw;
    staticGroup.add(div, cap);
  }
  for (const sc of track.nonLinear.shortcuts) {
    const gate = new three.Mesh(new three.TorusGeometry(2.6, 0.24, 8, 18, Math.PI), glowMat);
    gate.position.set(sc.entryX, sc.entryY + 0.25, sc.entryZ);
    gate.rotation.y = sc.entryYaw;
    staticGroup.add(gate);
  }
  // 1c. Laser Barrier Gate Emitter Pylons + Turbo Slalom Boost Gate Arches (merged into staticGroup -> 0 extra draws!)
  for (const lg of track.nonLinear.laserGates) {
    const g = new three.Group();
    g.position.set(lg.x, lg.y, lg.z);
    g.rotation.y = lg.yaw;
    for (const s of [-1, 1] as const) {
      const pylon = new three.Mesh(softBox(three, 0.72, 2.2, 0.72, 0.06), steelMat);
      pylon.position.set(s * (lg.halfWidth + 0.38), 1.1, 0);
      const emitter = new three.Mesh(new three.CylinderGeometry(0.24, 0.24, 0.42, 8), accentMat);
      emitter.position.set(s * (lg.halfWidth + 0.05), 1.05, 0);
      emitter.rotation.z = Math.PI / 2;
      g.add(pylon, emitter);
    }
    staticGroup.add(g);
  }
  for (const sg of track.nonLinear.slalomGates) {
    if (sg.lap3Only) continue;
    const g = new three.Group();
    g.position.set(sg.x, sg.y, sg.z);
    g.rotation.y = sg.yaw;
    const arch = new three.Mesh(new three.TorusGeometry(sg.halfWidth, 0.2, 8, 18, Math.PI), glowMat);
    arch.position.set(0, 0.35, 0);
    for (const s of [-1, 1] as const) {
      const base = new three.Mesh(softBox(three, 0.56, 0.7, 0.56, 0.05), accentMat);
      base.position.set(s * sg.halfWidth, 0.35, 0);
      g.add(base);
    }
    g.add(arch);
    staticGroup.add(g);
  }

  // 2. Suspension Bridge Cable-Stayed Pylons crowning the highest elevated viaduct crests (y > 3.5m)
  const usedCrests: number[] = [];
  for (let i = 20; i < n - 18; i += 6) {
    const y = ys[i] ?? 0;
    if (y < 4.5) continue;
    if (y >= (ys[i - 1] ?? 0) && y >= (ys[(i + 1) % n] ?? 0)) {
      if (usedCrests.some((c) => Math.abs(c - i) < 20)) continue;
      usedCrests.push(i);
      const p = pts[i]!;
      addSuspensionBridgePylons(
        three, staticGroup, p.x, y, p.z, yaws[i] ?? 0,
        (hws[i] ?? track.trackHalfWidth) + 0.5, steelMat, accentMat, cableMat,
      );
    }
  }

  // 3. Pinoy Fiesta Banderitas / Overhead Pennant Banners (Heritage, Coastal & Meadow tracks!)
  if (track.biome === "heritage" || track.biome === "coastal" || track.biome === "meadow") {
    const flagCols = ["#EF4444", "#FACC15", "#38BDF8", "#10B981", "#F472B6"] as const;
    const flagMats = flagCols.map((c) => new three.MeshLambertMaterial({ color: c }));
    for (const idx of [18, 66, 108] as const) {
      const k = idx % n;
      const p = pts[k]!;
      const y = ys[k] ?? 0;
      const hw = (hws[k] ?? track.trackHalfWidth) + 1.1;
      const band = new three.Group();
      band.position.set(p.x, y + 6.4, p.z);
      band.rotation.y = yaws[k] ?? 0;
      const wire = new three.Mesh(new three.BoxGeometry(hw * 2, 0.08, 0.08), cableMat);
      band.add(wire);
      for (let f = -5; f <= 5; f += 1) {
        const tri = new three.Mesh(new three.ConeGeometry(0.55, 1.05, 3), flagMats[(f + 10) % flagMats.length]!);
        tri.position.set((f / 5.5) * (hw - 1.2), -0.58 - Math.cos((f / 5.5) * 1.2) * 0.35, 0);
        tri.rotation.z = Math.PI;
        band.add(tri);
      }
      staticGroup.add(band);
    }
  }

  // 4. Unique Iconic Horizon Landmarks for ALL 8 Tracks (merged into staticGroup -> 0 extra draws!)
  if (track.id === "taal-obsidian-gauntlet") {
    // Taal Obsidian Caldera: dark crater-lake island ringed by jagged volcanic obsidian spires & crimson fissures!
    const obsMat = new three.MeshLambertMaterial({ color: "#1F1720" });
    const lavaGlow = new three.MeshBasicMaterial({ color: "#EF4444" });
    const calderaLake = new three.Mesh(new three.CircleGeometry(62, 16), new three.MeshBasicMaterial({ color: "#1E293B" }));
    calderaLake.rotation.x = -Math.PI / 2; calderaLake.position.set(-148, 0.3, -18);
    const twinSpireA = new three.Mesh(new three.ConeGeometry(22, 74, 6), obsMat);
    twinSpireA.position.set(-158, 37, -30);
    const twinSpireB = new three.Mesh(new three.ConeGeometry(16, 56, 6), obsMat);
    twinSpireB.position.set(-130, 28, -4);
    const fissure = new three.Mesh(new three.TorusGeometry(24, 1.35, 6, 16), lavaGlow);
    fissure.rotation.x = Math.PI / 2; fissure.position.set(-148, 1.2, -18);
    staticGroup.add(calderaLake, twinSpireA, twinSpireB, fissure);
  } else if (track.biome === "volcano") {
    // Mayon Lava Ring: iconic perfect-cone Mayon Volcano with glowing molten magma caldera & rising ember plume
    const cone = new three.Mesh(new three.CylinderGeometry(14, 58, 76, 14), new three.MeshLambertMaterial({ color: "#3A292C" }));
    cone.position.set(-145, 38, -28);
    const craterGlow = new three.Mesh(new three.CircleGeometry(13.5, 14), new three.MeshBasicMaterial({ color: "#FF6B00" }));
    craterGlow.rotation.x = -Math.PI / 2; craterGlow.position.set(-145, 76.2, -28);
    const plume = new three.Mesh(new three.ConeGeometry(16, 28, 10), new three.MeshBasicMaterial({ color: "#F97316", transparent: true, opacity: 0.42 }));
    plume.position.set(-145, 88, -28);
    staticGroup.add(cone, craterGlow, plume);
  } else if (track.id === "siargao-sky-bridge") {
    // Siargao Tropical Lagoon: iconic Cloud9 timber surf pier, stilt tiki watchtower & turquoise coral sandbars!
    const timberMat = new three.MeshLambertMaterial({ color: "#92623A" });
    const reefMat = new three.MeshBasicMaterial({ color: "#2DD4BF" });
    const thatchMat = new three.MeshLambertMaterial({ color: "#D97706" });
    const pier = new three.Mesh(softBox(three, 5.2, 1.2, 48, 0.12), timberMat);
    pier.position.set(-418, 5.5, -24); pier.rotation.y = Math.PI / 2;
    const tikiTower = new three.Mesh(softBox(three, 9.5, 16, 9.5, 0.2), timberMat);
    tikiTower.position.set(-446, 8.5, -24);
    const tikiRoof = new three.Mesh(new three.ConeGeometry(9.2, 7.5, 6), thatchMat);
    tikiRoof.position.set(-446, 20.2, -24);
    const reefA = new three.Mesh(new three.CircleGeometry(28, 12), reefMat);
    reefA.rotation.x = -Math.PI / 2; reefA.position.set(-430, 0.25, 82);
    const reefB = new three.Mesh(new three.CircleGeometry(22, 12), reefMat);
    reefB.rotation.x = -Math.PI / 2; reefB.position.set(-412, 0.25, -135);
    staticGroup.add(pier, tikiTower, tikiRoof, reefA, reefB);
  } else if (track.biome === "coastal") {
    // Manila Bay Boulevard: striped headland lighthouse, iconic sunset Baywalk Ferris Wheel ("MOA Eye") & sailboats!
    const sandMat = new three.MeshLambertMaterial({ color: "#E7CFA0" });
    const hullMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
    const sailMat = new three.MeshLambertMaterial({ color: "#F97316" });
    const lhBase = new three.Mesh(new three.CylinderGeometry(3.2, 4.8, 28, 10), hullMat);
    lhBase.position.set(-412, 14, -22);
    const lhStripe = new three.Mesh(new three.CylinderGeometry(3.75, 4.1, 6, 10), accentMat);
    lhStripe.position.set(-412, 15, -22);
    const lhLantern = new three.Mesh(new three.CylinderGeometry(2.6, 2.8, 4.5, 10), glowMat);
    lhLantern.position.set(-412, 30, -22);
    const ferrisRing = new three.Mesh(new three.TorusGeometry(24, 1.0, 8, 22), glowMat);
    ferrisRing.position.set(-402, 30, 118); ferrisRing.rotation.y = Math.PI / 2;
    const ferrisLeg = new three.Mesh(softBox(three, 2.2, 30, 6.4, 0.1), steelMat);
    ferrisLeg.position.set(-402, 15, 118);
    staticGroup.add(lhBase, lhStripe, lhLantern, ferrisRing, ferrisLeg);
    for (const [bx, bz, sc] of [[-415, -140, 1.4], [-395, 210, 1.3]] as const) {
      const hull = new three.Mesh(softBox(three, 4.2 * sc, 1.8 * sc, 11.5 * sc, 0.4), hullMat);
      hull.position.set(bx, 0.9 * sc, bz);
      const sail = new three.Mesh(new three.ConeGeometry(4.2 * sc, 13 * sc, 3), sailMat);
      sail.position.set(bx, 8.2 * sc, bz);
      staticGroup.add(hull, sail);
    }
    const isle = new three.Mesh(new three.CylinderGeometry(18, 36, 16, 10), sandMat);
    isle.position.set(-465, 8, -25);
    staticGroup.add(isle);
  } else if (track.biome === "touge" || track.biome === "meadow") {
    // Distant scenic mountain ridge silhouettes (+ Baguio timber lookout OR OJT championship race blimp!)
    const ridgeMat = new three.MeshLambertMaterial({ color: track.biome === "touge" ? "#264B3B" : "#3E7A48" });
    for (const [mx, mz, rad, h] of [[-140, -340, 68, 62], [-435, -240, 74, 72], [-450, 120, 64, 58], [-120, 345, 72, 54]] as const) {
      const peak = new three.Mesh(new three.ConeGeometry(rad, h, 7), ridgeMat);
      peak.position.set(mx, h * 0.5, mz);
      staticGroup.add(peak);
    }
    if (track.biome === "meadow") {
      const blimp = new three.Mesh(new three.SphereGeometry(11, 12, 8), accentMat);
      blimp.scale.set(2.3, 0.85, 0.9); blimp.position.set(-130, 56, -42);
      staticGroup.add(blimp);
    } else {
      const lookout = new three.Mesh(softBox(three, 9, 26, 9, 0.25), wallMat);
      lookout.position.set(-125, 13, 18);
      const cabin = new three.Mesh(new three.ConeGeometry(8.2, 7.5, 4), accentMat);
      cabin.position.set(-125, 29.8, 18);
      staticGroup.add(lookout, cabin);
    }
  } else if (track.biome === "neon") {
    // Floating BGC Holographic Sky-Ring + cyber skyscraper cluster with glowing cyan rings
    const skyRing = new three.Mesh(new three.TorusGeometry(34, 1.4, 8, 28), glowMat);
    skyRing.rotation.x = Math.PI / 2 - 0.14; skyRing.position.set(-125, 48, -10);
    staticGroup.add(skyRing);
    for (const [ox, oz, oh] of [[-165, -40, 58], [-85, 22, 48], [-128, -68, 66]] as const) {
      const ob = new three.Mesh(softBox(three, 8, oh, 8, 0.3), steelMat);
      ob.position.set(ox, oh * 0.5, oz);
      const band = new three.Mesh(new three.BoxGeometry(8.5, 1.6, 8.5), glowMat);
      band.position.set(ox, oh * 0.72, oz);
      staticGroup.add(ob, band);
    }
  } else if (track.biome === "heritage") {
    // Intramuros Spanish-colonial stone bell tower + twin corner bastion watchtowers
    const bellBase = new three.Mesh(softBox(three, 14, 34, 14, 0.4), wallMat);
    bellBase.position.set(-120, 17, 10);
    const bellDome = new three.Mesh(new three.ConeGeometry(9.5, 11, 8), accentMat);
    bellDome.position.set(-120, 39.5, 10);
    const bastion = new three.Mesh(new three.CylinderGeometry(7.2, 8.2, 18, 8), wallMat);
    bastion.position.set(-176, 9, -46);
    staticGroup.add(bellBase, bellDome, bastion);
  }
}
