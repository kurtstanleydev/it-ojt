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

  // 1. Drive-Through Adventure Tunnel Cluster (3 ribbed arches in sequence at idx 28..34) + Second Landmark Arch at idx 82
  for (const idx of [28, 31, 34, 82] as const) {
    const k = idx % n;
    const p = pts[k]!;
    addDriveThroughArch(
      three, staticGroup, p.x, ys[k] ?? 0, p.z, yaws[k] ?? 0,
      (hws[k] ?? track.trackHalfWidth) + 0.4, wallMat, accentMat, glowMat, idx <= 34,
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

  // 4. Iconic Biome Horizon Landmarks (Erupting Volcano Cone, Coastal Islands + Sailboats, Mountain Peaks, Cyber Monoliths)
  if (track.biome === "volcano") {
    // Towering Erupting Mayon/Taal Volcano Cone with glowing molten magma caldera in the scenic infield!
    const cone = new three.Mesh(
      new three.CylinderGeometry(14, 58, 76, 14),
      new three.MeshLambertMaterial({ color: "#3A292C" }),
    );
    cone.position.set(-145, 38, -28);
    const craterGlow = new three.Mesh(
      new three.CircleGeometry(13.5, 14),
      new three.MeshBasicMaterial({ color: "#FF6B00" }),
    );
    craterGlow.rotation.x = -Math.PI / 2;
    craterGlow.position.set(-145, 76.2, -28);
    const plume = new three.Mesh(
      new three.ConeGeometry(16, 28, 10),
      new three.MeshBasicMaterial({ color: "#F97316", transparent: true, opacity: 0.42 }),
    );
    plume.position.set(-145, 88, -28);
    staticGroup.add(cone, craterGlow, plume);
  } else if (track.biome === "coastal") {
    // Scenic tropical islands, bright sailboats & striped headland lighthouse out in the bay!
    const sandMat = new three.MeshLambertMaterial({ color: "#E7CFA0" });
    const hullMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
    const sailMat = new three.MeshLambertMaterial({ color: "#F97316" });
    const lhBase = new three.Mesh(new three.CylinderGeometry(3.2, 4.8, 28, 10), hullMat);
    lhBase.position.set(-412, 14, -22);
    const lhStripe = new three.Mesh(new three.CylinderGeometry(3.75, 4.1, 6, 10), accentMat);
    lhStripe.position.set(-412, 15, -22);
    const lhLantern = new three.Mesh(new three.CylinderGeometry(2.6, 2.8, 4.5, 10), glowMat);
    lhLantern.position.set(-412, 30, -22);
    staticGroup.add(lhBase, lhStripe, lhLantern);
    for (const [bx, bz, sc] of [[-415, -140, 1.4], [-435, 95, 1.15], [-395, 210, 1.3]] as const) {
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
    // Distant scenic mountain ridge silhouettes framing the horizon (+ meadow race blimp!)
    const ridgeMat = new three.MeshLambertMaterial({ color: track.biome === "touge" ? "#264B3B" : "#3E7A48" });
    for (const [mx, mz, rad, h] of [[-140, -340, 68, 62], [-435, -240, 74, 72], [-450, 120, 64, 58], [-120, 345, 72, 54]] as const) {
      const peak = new three.Mesh(new three.ConeGeometry(rad, h, 7), ridgeMat);
      peak.position.set(mx, h * 0.5, mz);
      staticGroup.add(peak);
    }
    if (track.biome === "meadow") {
      const blimp = new three.Mesh(new three.SphereGeometry(11, 12, 8), accentMat);
      blimp.scale.set(2.3, 0.85, 0.9);
      blimp.position.set(-130, 56, -42);
      staticGroup.add(blimp);
    }
  } else if (track.biome === "neon") {
    // Floating BGC Holographic Sky-Ring + twin cyber obelisk monoliths in the infield
    const skyRing = new three.Mesh(new three.TorusGeometry(34, 1.4, 8, 28), glowMat);
    skyRing.rotation.x = Math.PI / 2 - 0.14;
    skyRing.position.set(-125, 48, -10);
    staticGroup.add(skyRing);
    for (const [ox, oz] of [[-165, -40], [-85, 22]] as const) {
      const ob = new three.Mesh(softBox(three, 7, 54, 7, 0.3), steelMat);
      ob.position.set(ox, 27, oz);
      staticGroup.add(ob);
    }
  } else if (track.biome === "heritage") {
    // Iconic Intramuros Spanish-colonial stone bell tower crowning the walled city infield
    const bellBase = new three.Mesh(softBox(three, 14, 34, 14, 0.4), wallMat);
    bellBase.position.set(-120, 17, 10);
    const bellDome = new three.Mesh(new three.ConeGeometry(9.5, 11, 8), accentMat);
    bellDome.position.set(-120, 39.5, 10);
    staticGroup.add(bellBase, bellDome);
  }
}
