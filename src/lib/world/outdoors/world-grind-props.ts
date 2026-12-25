import type * as THREE from "three";
import { getWorldGrindVisualState } from "@/lib/world/progression/world-grind-visual-bridge";
import { PERYA_COLORS, PERYA_CORNER_POS } from "@/lib/world/progression/world-perya";
import { WORLD_SPEED_TRAPS } from "@/lib/world/progression/world-speed-traps";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import type { HitProxyKit } from "@/lib/world/three-utils";

export interface WorldGrindPropsHandle {
  interactables: THREE.Object3D[];
  animate: (nowSec: number, isNight: boolean, reducedMotion: boolean) => void;
}

const PICKUP_COLOR = 0xf59e0b;
const DROPOFF_COLOR = 0x10b981;

export function buildWorldGrindProps(
  three: typeof THREE,
  parent: THREE.Object3D,
  proxyKit: HitProxyKit,
): WorldGrindPropsHandle {
  const root = new three.Group();
  root.name = "world-grind-props";
  parent.add(root);
  const interactables: THREE.Object3D[] = [];

  // 1. Pooled 3D Express Delivery Waypoint Beam (0 draw calls when hidden!)
  const beaconGroup = new three.Group();
  beaconGroup.visible = false;
  const beamMat = new three.MeshBasicMaterial({
    color: PICKUP_COLOR,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: three.AdditiveBlending,
    side: three.DoubleSide,
  });
  const beamMesh = new three.Mesh(new three.CylinderGeometry(0.45, 0.95, 16, 14, 1, true), beamMat);
  beamMesh.position.y = 8.05;
  const ringMat = new three.MeshBasicMaterial({
    color: PICKUP_COLOR,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const ringMesh = new three.Mesh(new three.RingGeometry(1.05, 1.48, 24), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.08;
  const diamondMat = new three.MeshBasicMaterial({ color: PICKUP_COLOR });
  const diamondMesh = new three.Mesh(new three.OctahedronGeometry(0.55, 0), diamondMat);
  diamondMesh.position.y = 3.2;
  beaconGroup.add(beamMesh, ringMesh, diamondMesh);
  root.add(beaconGroup);

  // 2. Physical Expressway & Boulevard Speed Camera Poles (2 lightweight roadside poles)
  const poleMat = new three.MeshLambertMaterial({ color: 0x475569 });
  const boxMat = new three.MeshLambertMaterial({ color: 0x1e293b });
  const stripeMat = new three.MeshBasicMaterial({ color: 0xfacc15 });
  const lensMat = new three.MeshBasicMaterial({ color: 0x0f172a });
  const flashMeshes = new Map<string, THREE.Mesh>();

  for (const trap of WORLD_SPEED_TRAPS) {
    const g = new three.Group();
    g.position.set(to3dX(trap.poleWx), 0, to3dZ(trap.poleWy));
    g.rotation.y = trap.poleYaw;

    const pole = new three.Mesh(new three.CylinderGeometry(0.09, 0.11, 3.6, 8), poleMat);
    pole.position.y = 1.8;
    const housing = new three.Mesh(new three.BoxGeometry(0.52, 0.68, 0.42), boxMat);
    housing.position.set(0, 3.55, 0.06);
    const stripe = new three.Mesh(new three.BoxGeometry(0.54, 0.16, 0.44), stripeMat);
    stripe.position.set(0, 3.3, 0.06);
    const lens = new three.Mesh(new three.CylinderGeometry(0.11, 0.11, 0.08, 10), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 3.66, 0.28);

    const flashMat = new three.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: three.AdditiveBlending,
      depthWrite: false,
    });
    const flash = new three.Mesh(new three.SphereGeometry(0.55, 10, 8), flashMat);
    flash.position.set(0, 3.66, 0.34);
    flash.visible = false;
    flashMeshes.set(trap.id, flash);

    g.add(pole, housing, stripe, lens, flash);
    root.add(g);
  }

  // 3. Filipino Perya / Fiesta Color Game Booth (NE Plaza Promenade)
  const peryaGroup = new three.Group();
  peryaGroup.position.set(to3dX(PERYA_CORNER_POS.x), 0, to3dZ(PERYA_CORNER_POS.y));
  const woodMat = new three.MeshLambertMaterial({ color: 0x8b5a2b });
  const woodDarkMat = new three.MeshLambertMaterial({ color: 0x5c3a1e });
  const awningRedMat = new three.MeshLambertMaterial({ color: 0xdc2626 });
  const awningGoldMat = new three.MeshLambertMaterial({ color: 0xfacc15 });
  const whiteMat = new three.MeshLambertMaterial({ color: 0xf8fafc });

  // Wooden booth posts & pitched red/gold fiesta canopy
  const postGeo = new three.BoxGeometry(0.11, 2.35, 0.11);
  for (const [px, pz] of [[-1.35, -0.9], [1.35, -0.9], [-1.35, 0.9], [1.35, 0.9]] as const) {
    const post = new three.Mesh(postGeo, woodDarkMat);
    post.position.set(px, 1.18, pz);
    peryaGroup.add(post);
  }
  for (let i = 0; i < 6; i += 1) {
    const strip = new three.Mesh(
      new three.BoxGeometry(0.49, 0.08, 2.15),
      i % 2 === 0 ? awningRedMat : awningGoldMat,
    );
    strip.position.set(-1.225 + i * 0.49, 2.42, 0);
    strip.rotation.x = 0.08;
    peryaGroup.add(strip);
  }
  const marquee = new three.Mesh(new three.BoxGeometry(2.6, 0.34, 0.1), awningRedMat);
  marquee.position.set(0, 2.26, 0.96);
  peryaGroup.add(marquee);

  // Classic Color Game table + 6 painted color tiles + 3 chunky dice
  const tableTop = new three.Mesh(new three.BoxGeometry(2.25, 0.12, 1.3), woodMat);
  tableTop.position.set(0, 0.86, 0);
  const tableApron = new three.Mesh(new three.BoxGeometry(2.08, 0.78, 1.12), woodDarkMat);
  tableApron.position.set(0, 0.41, 0);
  peryaGroup.add(tableTop, tableApron);

  const tileGeo = new three.BoxGeometry(0.62, 0.03, 0.5);
  PERYA_COLORS.forEach((spec, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const tile = new three.Mesh(tileGeo, new three.MeshLambertMaterial({ color: spec.hex }));
    tile.position.set(-0.68 + col * 0.68, 0.935, -0.28 + row * 0.56);
    peryaGroup.add(tile);
  });

  // 3 colorful dice resting on the table corner
  const dieGeo = new three.BoxGeometry(0.18, 0.18, 0.18);
  const diceColors = [0xe11d48, 0x2563eb, 0xfacc15] as const;
  diceColors.forEach((hex, idx) => {
    const die = new three.Mesh(dieGeo, new three.MeshLambertMaterial({ color: hex }));
    die.position.set(-0.32 + idx * 0.32, 1.03, 0.04);
    die.rotation.set(0.18 * idx, 0.45 * idx, 0.12);
    peryaGroup.add(die);
  });

  // Fiesta warm bulb string (no PointLights — pure MeshBasicMaterial!)
  const bulbGeo = new three.SphereGeometry(0.06, 6, 6);
  const bulbMatOn = new three.MeshBasicMaterial({ color: 0xfef08a });
  const bulbMatOff = new three.MeshLambertMaterial({ color: 0xe2e8f0 });
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i += 1) {
    const bulb = new three.Mesh(bulbGeo, bulbMatOff);
    bulb.position.set(-1.26 + i * 0.42, 2.08 - Math.sin((i / 6) * Math.PI) * 0.12, 0.98);
    peryaGroup.add(bulb);
    bulbs.push(bulb);
  }
  // Small front banner trim
  const trim = new three.Mesh(new three.BoxGeometry(2.3, 0.06, 0.06), whiteMat);
  trim.position.set(0, 2.43, 1.01);
  peryaGroup.add(trim);

  const peryaHit = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "perya",
    3.0,
    2.5,
    2.3,
    to3dX(PERYA_CORNER_POS.x),
    1.25,
    to3dZ(PERYA_CORNER_POS.y),
  );
  root.add(peryaGroup, peryaHit);
  interactables.push(peryaHit);

  let lastNightState = false;
  let lastBeaconPhase: "pickup" | "dropoff" | null = null;

  function animate(nowSec: number, isNight: boolean, reducedMotion: boolean) {
    const vis = getWorldGrindVisualState();
    const wp = vis.deliveryWaypoint;

    if (wp) {
      beaconGroup.visible = true;
      beaconGroup.position.set(to3dX(wp.wx), 0, to3dZ(wp.wy));
      if (lastBeaconPhase !== wp.phase) {
        lastBeaconPhase = wp.phase;
        const hex = wp.phase === "pickup" ? PICKUP_COLOR : DROPOFF_COLOR;
        beamMat.color.setHex(hex);
        ringMat.color.setHex(hex);
        diamondMat.color.setHex(hex);
      }
      if (!reducedMotion) {
        const pulse = 1 + Math.sin(nowSec * 4.5) * 0.14;
        ringMesh.scale.set(pulse, pulse, 1);
        diamondMesh.position.y = 3.2 + Math.sin(nowSec * 3.4) * 0.35;
        diamondMesh.rotation.y = nowSec * 2.1;
      }
    } else if (beaconGroup.visible) {
      beaconGroup.visible = false;
      lastBeaconPhase = null;
    }

    // Speed camera flash burst
    const nowMs = performance.now();
    for (const [trapId, mesh] of flashMeshes) {
      const active = vis.speedTrapFlashTrapId === trapId && nowMs < vis.speedTrapFlashUntilMs;
      mesh.visible = active;
      if (active) {
        const rem = Math.max(0, (vis.speedTrapFlashUntilMs - nowMs) / 340);
        mesh.scale.setScalar(0.75 + (1 - rem) * 1.4);
        (mesh.material as THREE.MeshBasicMaterial).opacity = rem;
      }
    }

    // Toggle fiesta bulb warmth at night
    if (isNight !== lastNightState) {
      lastNightState = isNight;
      const mat = isNight ? bulbMatOn : bulbMatOff;
      for (const b of bulbs) b.material = mat;
    }
  }

  return { interactables, animate };
}
