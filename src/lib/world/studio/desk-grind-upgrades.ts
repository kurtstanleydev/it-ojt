import type * as THREE from "three";
import { OFFICE_FLOOR_Y } from "@/lib/world/layout";
import { getWorldGrindVisualState } from "@/lib/world/progression/world-grind-visual-bridge";
import type { DeskUpgradeId } from "@/lib/world/progression/world-shop-catalog";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import type { WorldDeskSlot } from "@/lib/world/types";

interface DeskUpgradeSlot {
  readonly memberId: string;
  readonly cx: number;
  readonly cz: number;
  built: Partial<Record<DeskUpgradeId, THREE.Object3D>>;
  anchor: THREE.Group | null;
  crownStar: THREE.Object3D | null;
  rgbBarMat: THREE.MeshBasicMaterial | null;
  hasCrown: boolean;
}

export interface DeskGrindUpgradesController {
  syncAndAnimate: (nowSec: number, reducedMotion: boolean) => void;
}

/**
 * Lazy-built 3D OJT Studio Desk Upgrades: 0 extra draw calls / GPU buffers until unlocked!
 */
export function buildDeskGrindUpgrades(
  three: typeof THREE,
  parent: THREE.Object3D,
  desks: readonly WorldDeskSlot[],
): DeskGrindUpgradesController {
  const root = new three.Group();
  root.name = "desk-grind-upgrades";
  parent.add(root);

  let sharedMats: {
    bezelMat: THREE.MeshLambertMaterial;
    uwScreenMat: THREE.MeshBasicMaterial;
    kbMat: THREE.MeshLambertMaterial;
    keycapMat: THREE.MeshLambertMaterial;
    cupMat: THREE.MeshLambertMaterial;
    lidMat: THREE.MeshLambertMaterial;
    potMat: THREE.MeshLambertMaterial;
    leafMat: THREE.MeshLambertMaterial;
    goldMat: THREE.MeshStandardMaterial;
    baseMat: THREE.MeshLambertMaterial;
  } | null = null;

  function ensureMats() {
    if (sharedMats) return sharedMats;
    sharedMats = {
      bezelMat: new three.MeshLambertMaterial({ color: 0x0f172a }),
      uwScreenMat: new three.MeshBasicMaterial({ color: 0x38bdf8 }),
      kbMat: new three.MeshLambertMaterial({ color: 0x1e293b }),
      keycapMat: new three.MeshLambertMaterial({ color: 0xe2e8f0 }),
      cupMat: new three.MeshLambertMaterial({ color: 0x065f46 }),
      lidMat: new three.MeshLambertMaterial({ color: 0xf8fafc }),
      potMat: new three.MeshLambertMaterial({ color: 0xb45309 }),
      leafMat: new three.MeshLambertMaterial({ color: 0x16a34a }),
      goldMat: new three.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.72,
        roughness: 0.24,
        emissive: 0xca8a04,
        emissiveIntensity: 0.25,
      }),
      baseMat: new three.MeshLambertMaterial({ color: 0x1e293b }),
    };
    return sharedMats;
  }

  const slots: DeskUpgradeSlot[] = [];
  for (const desk of desks) {
    if (!desk.memberId) continue;
    slots.push({
      memberId: desk.memberId,
      cx: to3dX(desk.x + desk.w * 0.5),
      cz: to3dZ(desk.y + desk.h * 0.5),
      built: {},
      anchor: null,
      crownStar: null,
      rgbBarMat: null,
      hasCrown: false,
    });
  }

  function ensureAnchor(slot: DeskUpgradeSlot): THREE.Group {
    if (slot.anchor) return slot.anchor;
    const anchor = new three.Group();
    anchor.position.set(slot.cx, OFFICE_FLOOR_Y, slot.cz);
    root.add(anchor);
    slot.anchor = anchor;
    return anchor;
  }

  function ensureUpgradeMesh(slot: DeskUpgradeSlot, id: DeskUpgradeId): THREE.Object3D {
    const existing = slot.built[id];
    if (existing) return existing;
    const anchor = ensureAnchor(slot);
    const m = ensureMats();
    const grp = new three.Group();

    if (id === "ultrawide") {
      const panel = new three.Mesh(new three.BoxGeometry(1.18, 0.42, 0.045), m.bezelMat);
      panel.position.set(0, 1.38, -0.32);
      const scr = new three.Mesh(new three.BoxGeometry(1.12, 0.36, 0.05), m.uwScreenMat);
      scr.position.set(0, 1.38, -0.31);
      const stand = new three.Mesh(new three.BoxGeometry(0.08, 0.32, 0.06), m.bezelMat);
      stand.position.set(0, 1.02, -0.34);
      grp.add(panel, scr, stand);
    } else if (id === "rgb-mech") {
      const rgbBarMat = new three.MeshBasicMaterial({ color: 0x22d3ee });
      slot.rgbBarMat = rgbBarMat;
      const body = new three.Mesh(new three.BoxGeometry(0.5, 0.032, 0.17), m.kbMat);
      body.position.set(-0.04, 0.84, 0.22);
      const keys = new three.Mesh(new three.BoxGeometry(0.46, 0.02, 0.13), m.keycapMat);
      keys.position.set(-0.04, 0.86, 0.22);
      const rgb = new three.Mesh(new three.BoxGeometry(0.52, 0.014, 0.19), rgbBarMat);
      rgb.position.set(-0.04, 0.822, 0.22);
      grp.add(body, keys, rgb);
    } else if (id === "iced-coffee") {
      const cup = new three.Mesh(new three.CylinderGeometry(0.042, 0.032, 0.14, 8), m.cupMat);
      cup.position.set(0.56, 0.89, 0.16);
      const lid = new three.Mesh(new three.CylinderGeometry(0.044, 0.044, 0.018, 8), m.lidMat);
      lid.position.set(0.56, 0.965, 0.16);
      const pot = new three.Mesh(new three.CylinderGeometry(0.07, 0.055, 0.09, 8), m.potMat);
      pot.position.set(0.68, 0.865, -0.14);
      const bush = new three.Mesh(new three.DodecahedronGeometry(0.095, 0), m.leafMat);
      bush.position.set(0.68, 0.96, -0.14);
      grp.add(cup, lid, pot, bush);
    } else {
      const pedestal = new three.Mesh(new three.BoxGeometry(0.18, 0.08, 0.18), m.baseMat);
      pedestal.position.set(-0.66, 0.86, -0.16);
      const stem = new three.Mesh(new three.CylinderGeometry(0.025, 0.045, 0.1, 8), m.goldMat);
      stem.position.set(-0.66, 0.95, -0.16);
      const crownStar = new three.Mesh(new three.OctahedronGeometry(0.085, 0), m.goldMat);
      crownStar.position.set(-0.66, 1.08, -0.16);
      slot.crownStar = crownStar;
      grp.add(pedestal, stem, crownStar);
    }

    anchor.add(grp);
    slot.built[id] = grp;
    return grp;
  }

  let appliedVersion = -1;
  const UPGRADE_IDS: readonly DeskUpgradeId[] = ["ultrawide", "rgb-mech", "iced-coffee", "trophy-shelf"];

  function syncAndAnimate(nowSec: number, reducedMotion: boolean) {
    const vis = getWorldGrindVisualState();
    if (vis.deskUpgradesVersion !== appliedVersion) {
      appliedVersion = vis.deskUpgradesVersion;
      for (const slot of slots) {
        const entry = vis.deskUpgradesByUserId.get(slot.memberId);
        slot.hasCrown = Boolean(entry?.hasCrown);
        for (const id of UPGRADE_IDS) {
          const want = Boolean(entry?.upgrades.has(id) || (id === "trophy-shelf" && slot.hasCrown));
          if (want) {
            ensureUpgradeMesh(slot, id).visible = true;
          } else if (slot.built[id]) {
            slot.built[id]!.visible = false;
          }
        }
      }
    }

    if (reducedMotion) return;
    for (const slot of slots) {
      if (slot.crownStar && slot.built["trophy-shelf"]?.visible) {
        slot.crownStar.rotation.y = nowSec * (slot.hasCrown ? 2.2 : 1.1);
        slot.crownStar.position.y = 1.08 + Math.sin(nowSec * 3.0) * 0.025;
      }
      if (slot.rgbBarMat && slot.built["rgb-mech"]?.visible) {
        slot.rgbBarMat.color.setHSL((nowSec * 0.18) % 1, 0.85, 0.58);
      }
    }
  }

  return { syncAndAnimate };
}
