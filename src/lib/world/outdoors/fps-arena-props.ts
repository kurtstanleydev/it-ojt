import type * as THREE from "three";
import { FPS_ARENA_HALF_SIZE, FPS_CATWALK_Y } from "@/lib/world/fps/fps-deathmap-layout";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import type { WorldGraphicsQuality } from "@/lib/world/types";

function makeStencilMat(three: typeof THREE, label: string, accent: string): THREE.MeshBasicMaterial {
  const tex = makeCanvasTexture(three, 128, 64, (ctx) => {
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(4, 4, 120, 56);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 116, 52);
    ctx.fillStyle = accent;
    ctx.font = "900 32px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 64, 34);
  });
  return new three.MeshBasicMaterial({ map: tex, transparent: true });
}

/**
 * Adds purely decorative, collision-safe tactical diorama props directly into
 * `staticGroup` BEFORE `optimizeStaticSubtree()` merges everything into shared draw calls.
 */
export function addFpsArenaTacticalProps(
  three: typeof THREE,
  staticGroup: THREE.Group,
  quality: WorldGraphicsQuality,
): void {
  const S = FPS_ARENA_HALF_SIZE;
  const CW = FPS_CATWALK_Y;
  const skipSmall = isPotatoQuality(quality);

  const copingMat = new three.MeshStandardMaterial({ color: "#B8A482", roughness: 0.9, metalness: 0.02 });
  const steelMat = new three.MeshStandardMaterial({ color: "#334155", roughness: 0.55, metalness: 0.45 });
  const sandbagMat = new three.MeshStandardMaterial({ color: "#A68F68", roughness: 0.94, metalness: 0.0 });
  const drumRedMat = new three.MeshStandardMaterial({ color: "#B91C1C", roughness: 0.62, metalness: 0.28 });
  const drumOliveMat = new three.MeshStandardMaterial({ color: "#3F6212", roughness: 0.68, metalness: 0.22 });
  const hazardMat = new three.MeshStandardMaterial({ color: "#EAB308", roughness: 0.7, metalness: 0.1 });

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry = 0,
  ) => {
    const m = new three.Mesh(new three.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    staticGroup.add(m);
  };

  // 1. Perimeter wall coping stone trim (gives crisp top silhouette against desert sky)
  addBox(S * 2 + 3.4, 0.32, 1.9, copingMat, 0, 6.32, -S - 0.75);
  addBox(S * 2 + 3.4, 0.32, 1.9, copingMat, 0, 6.32, S + 0.75);
  addBox(1.9, 0.32, S * 2 + 3.4, copingMat, -S - 0.75, 6.32, 0);
  addBox(1.9, 0.32, S * 2 + 3.4, copingMat, S + 0.75, 6.32, 0);

  // 2. Steel catwalk outer safety railings & corner posts (West & East catwalks)
  for (const side of [-1, 1] as const) {
    const outerX = side * 29.05;
    addBox(0.1, 0.08, 22, steelMat, outerX, CW + 1.05, 0);
    addBox(0.08, 0.06, 22, steelMat, outerX, CW + 0.55, 0);
    for (let z = -10.5; z <= 10.5; z += 5.25) {
      addBox(0.1, 1.1, 0.1, steelMat, outerX, CW + 0.55, z);
    }
    // Under-catwalk steel I-beam cross-braces
    addBox(5.8, 0.24, 0.24, steelMat, side * 26, CW - 0.65, -9.5);
    addBox(5.8, 0.24, 0.24, steelMat, side * 26, CW - 0.65, 9.5);
    addBox(5.8, 0.24, 0.24, steelMat, side * 26, CW - 0.65, 0);
  }

  // 3. Flanking tunnel overhead steel rafters
  for (const side of [-1, 1] as const) {
    const tx = side * 39.5;
    for (let z = -15; z <= 15; z += 6) {
      addBox(10.8, 0.22, 0.28, steelMat, tx, 3.68, z);
    }
  }

  // 4. Painted tactical zone stencil plaques (A / B / MID)
  const plaqueGeo = new three.PlaneGeometry(2.6, 1.3);
  const matA = makeStencilMat(three, "ALPHA", "#38BDF8");
  const matB = makeStencilMat(three, "BRAVO", "#F43F5E");
  const matMid = makeStencilMat(three, "MID", "#F59E0B");

  const mountPlaque = (mat: THREE.Material, x: number, y: number, z: number, ry: number) => {
    const p = new three.Mesh(plaqueGeo, mat);
    p.position.set(x, y, z);
    p.rotation.y = ry;
    staticGroup.add(p);
  };
  mountPlaque(matA, 0, 1.85, 32.92, Math.PI);
  mountPlaque(matB, 0, 1.85, -32.92, 0);
  mountPlaque(matMid, 0, 1.55, 15.54, Math.PI);
  mountPlaque(matMid, 0, 1.55, -15.54, 0);

  if (skipSmall) return;

  // 5. Low decorative sandbag rows tucked flush against spawn bunker faces
  const bagGeo = new three.BoxGeometry(0.95, 0.34, 0.48);
  const sandbagAnchors: readonly [number, number, number][] = [
    [-8.4, 29.55, 0], [-7.4, 29.55, 0.08], [8.4, 29.55, 0], [7.4, 29.55, -0.08],
    [-8.4, -29.55, 0], [-7.4, -29.55, -0.08], [8.4, -29.55, 0], [7.4, -29.55, 0.08],
  ];
  for (let i = 0; i < sandbagAnchors.length; i += 1) {
    const [bx, bz, rot] = sandbagAnchors[i]!;
    const b1 = new three.Mesh(bagGeo, sandbagMat);
    b1.position.set(bx, 0.17, bz);
    b1.rotation.y = rot;
    const b2 = new three.Mesh(bagGeo, sandbagMat);
    b2.position.set(bx + 0.12, 0.48, bz);
    b2.rotation.y = -rot * 0.7;
    staticGroup.add(b1, b2);
  }

  // 6. Tactical oil drums tucked beside corner crates (zero collision interference)
  const drumGeo = new three.CylinderGeometry(0.36, 0.36, 1.05, 10);
  const bandGeo = new three.CylinderGeometry(0.375, 0.375, 0.16, 10);
  const drumSpots: readonly [number, number, boolean][] = [
    [-18.2, -18.4, true],
    [18.2, -18.4, false],
    [-18.2, 18.4, false],
    [18.2, 18.4, true],
    [-29.7, -36.0, false],
    [29.7, 36.0, true],
  ];
  for (let i = 0; i < drumSpots.length; i += 1) {
    const [dx, dz, isRed] = drumSpots[i]!;
    const drum = new three.Mesh(drumGeo, isRed ? drumRedMat : drumOliveMat);
    drum.position.set(dx, 0.525, dz);
    drum.receiveShadow = true;
    const band = new three.Mesh(bandGeo, hazardMat);
    band.position.set(dx, 0.58, dz);
    staticGroup.add(drum, band);
  }
}

/**
 * Adds Canyon Fortress (`cs_canyon`) iconic horizon red-rock mesas & galvanized
 * courtyard steel barrels directly into `staticGroup` before static merging.
 */
export function addFpsCanyonTacticalProps(
  three: typeof THREE,
  staticGroup: THREE.Group,
  quality: WorldGraphicsQuality,
): void {
  const mesaRedMat = new three.MeshLambertMaterial({ color: "#A35C49" });
  const mesaOchreMat = new three.MeshLambertMaterial({ color: "#BD7B5D" });
  const mesaCapMat = new three.MeshLambertMaterial({ color: "#854A3C" });
  const steelDrumMat = new three.MeshStandardMaterial({ color: "#8492A0", roughness: 0.48, metalness: 0.55 });
  const copingMat = new three.MeshStandardMaterial({ color: "#7C7367", roughness: 0.9, metalness: 0.04 });

  // 1. Towering Red-Rock Desert Canyon Mesas encircling the horizon!
  const mesaRing: readonly [number, number, number, number, number][] = [
    [-88, -78, 34, 38, 28], [-32, -88, 38, 42, 30], [28, -90, 44, 46, 32], [86, -74, 34, 34, 28],
    [-92, -16, 30, 32, 36], [92, -14, 32, 36, 36],
    [-90, 44, 34, 30, 34], [90, 46, 36, 34, 34],
    [-46, 86, 40, 36, 30], [18, 88, 42, 40, 30], [74, 82, 32, 32, 28],
  ];
  for (let i = 0; i < mesaRing.length; i += 1) {
    const [mx, mz, w, h, d] = mesaRing[i]!;
    const base = new three.Mesh(new three.BoxGeometry(w, h, d), i % 2 === 0 ? mesaRedMat : mesaOchreMat);
    base.position.set(mx, h * 0.5 - 1, mz);
    base.rotation.y = (i * 0.45) % 1.4;
    staticGroup.add(base);

    const tier = new three.Mesh(new three.BoxGeometry(w * 0.68, h * 0.35, d * 0.68), mesaCapMat);
    tier.position.set(mx, h + h * 0.14 - 1, mz);
    tier.rotation.y = base.rotation.y + 0.12;
    staticGroup.add(tier);
  }

  // 2. Perimeter stone brick coping trim
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new three.Mesh(new three.BoxGeometry(w, h, d), copingMat);
    m.position.set(x, y, z);
    staticGroup.add(m);
  };
  addBox(75.4, 0.28, 1.8, 0, 4.3, -30.75);
  addBox(75.4, 0.28, 1.8, 0, 4.3, 30.75);
  addBox(1.8, 0.28, 63.4, -36.75, 4.3, 0);
  addBox(1.8, 0.28, 63.4, 36.75, 4.3, 0);

  if (isPotatoQuality(quality)) return;

  // 3. Iconic galvanized steel courtyard barrels (matching the classic CS 1.6 courtyard!)
  const drumGeo = new three.CylinderGeometry(0.42, 0.42, 1.12, 12);
  const rimGeo = new three.CylinderGeometry(0.44, 0.44, 0.08, 12);
  const barrelSpots: readonly [number, number][] = [
    [-11.5, -7.2], [9.8, -7.2], [-11.5, 7.2], [9.8, 7.2],
    [-16.2, 1.5], [16.2, -1.5],
  ];
  for (let i = 0; i < barrelSpots.length; i += 1) {
    const [bx, bz] = barrelSpots[i]!;
    const drum = new three.Mesh(drumGeo, steelDrumMat);
    drum.position.set(bx, 0.56, bz);
    drum.receiveShadow = true;
    const r1 = new three.Mesh(rimGeo, copingMat);
    r1.position.set(bx, 0.34, bz);
    const r2 = new three.Mesh(rimGeo, copingMat);
    r2.position.set(bx, 0.78, bz);
    staticGroup.add(drum, r1, r2);
  }
}
