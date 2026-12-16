import type * as THREE from "three";
import type { SavedWorldDeskLamp, SavedWorldDeskPet } from "@/lib/preferences/constants";

export type DeskChangeCategory =
  | "pet"
  | "lamp"
  | "chair"
  | "wood"
  | "mat"
  | "wallpaper"
  | "rgb"
  | "nameplate"
  | "boop";

export interface DeskAnimRig {
  memberId: string;
  cx: number;
  cz: number;
  topMesh: THREE.Mesh;
  padMesh: THREE.Mesh;
  privacyMesh: THREE.Mesh;
  chairSwivel: THREE.Group;
  petSlot: THREE.Group;
  lampSlot: THREE.Group;
  nameplateBody: THREE.Mesh;
  deskPet: SavedWorldDeskPet;
  lampStyle: SavedWorldDeskLamp;
  petPopAge: number;
  lampPopAge: number;
  chairSpinAge: number;
  deskHopAge: number;
  plateNodAge: number;
  seed: number;
}

export interface DeskAnimTriggerResult {
  sparkX: number;
  sparkY: number;
  sparkZ: number;
  sparkColor: string;
  sparkCount: number;
}

const PET_POP_DUR = 0.52;
const LAMP_POP_DUR = 0.44;
const CHAIR_SPIN_DUR = 0.72;
const DESK_HOP_DUR = 0.36;
const PLATE_NOD_DUR = 0.42;

/**
 * Elastic Nintendo/ACNH-style pop-in scale curve:
 * springs quickly from `0.26` up to `1.22` overshoot and settles smoothly to `1.0`.
 */
export function evalElasticPopScale(age: number, duration: number): number {
  if (age >= duration || age < 0) return 1;
  const t = age / duration;
  const decay = Math.exp(-5.4 * t);
  return Math.max(0.22, 1 - decay * Math.cos(t * Math.PI * 2.55) * 0.76);
}

/** Triggers cute per-part elastic animations & returns the 3D sparkle anchor point for VFX. */
export function triggerDeskRigAnimation(
  rig: DeskAnimRig,
  category: DeskChangeCategory,
  accentHex: string,
): DeskAnimTriggerResult {
  if (category === "pet") {
    rig.petPopAge = 0;
    return { sparkX: rig.cx - 1.06, sparkY: 1.02, sparkZ: rig.cz + 0.24, sparkColor: accentHex, sparkCount: 10 };
  }
  if (category === "lamp") {
    rig.lampPopAge = 0;
    const isBar = rig.lampStyle === "neon-bar";
    return {
      sparkX: isBar ? rig.cx : rig.cx - 1.2,
      sparkY: isBar ? 1.56 : 1.08,
      sparkZ: isBar ? rig.cz - 0.24 : rig.cz - 0.14,
      sparkColor: "#FDE047",
      sparkCount: 9,
    };
  }
  if (category === "chair") {
    rig.chairSpinAge = 0;
    return { sparkX: rig.cx, sparkY: 0.78, sparkZ: rig.cz + 1.02, sparkColor: accentHex, sparkCount: 10 };
  }
  if (category === "nameplate") {
    rig.plateNodAge = 0;
    return { sparkX: rig.cx + 0.88, sparkY: 0.98, sparkZ: rig.cz + 0.49, sparkColor: "#FACC15", sparkCount: 7 };
  }
  if (category === "boop") {
    rig.petPopAge = 0;
    rig.chairSpinAge = 0;
    rig.deskHopAge = 0;
    rig.plateNodAge = 0;
    return { sparkX: rig.cx - 0.45, sparkY: 1.15, sparkZ: rig.cz + 0.25, sparkColor: accentHex, sparkCount: 14 };
  }
  // wood / mat / wallpaper / rgb
  rig.deskHopAge = 0;
  return { sparkX: rig.cx, sparkY: 1.08, sparkZ: rig.cz, sparkColor: accentHex, sparkCount: 10 };
}

export function triggerDeskStyleDeltaAnimation(
  rig: DeskAnimRig,
  flags: {
    petChanged: boolean;
    lampChanged: boolean;
    chairChanged: boolean;
    woodChanged: boolean;
    matChanged: boolean;
    rgbChanged: boolean;
    wallChanged: boolean;
    plateChanged: boolean;
  },
  chairColor: string,
  rgbColor: string,
): DeskAnimTriggerResult | null {
  const count =
    Number(flags.petChanged) + Number(flags.lampChanged) + Number(flags.chairChanged) +
    Number(flags.woodChanged) + Number(flags.matChanged) + Number(flags.rgbChanged) +
    Number(flags.wallChanged) + Number(flags.plateChanged);
  if (count === 0) return null;
  if (count >= 3) return triggerDeskRigAnimation(rig, "boop", rgbColor);
  const cat: DeskChangeCategory = flags.petChanged ? "pet"
    : flags.lampChanged ? "lamp"
      : flags.chairChanged ? "chair"
        : flags.plateChanged ? "nameplate"
          : flags.woodChanged ? "wood"
            : flags.matChanged ? "mat"
              : flags.wallChanged ? "wallpaper" : "rgb";
  return triggerDeskRigAnimation(rig, cat, cat === "chair" ? chairColor : rgbColor);
}

/**
 * Zero-GC per-frame cute animation driver for customizable studio desks:
 * handles elastic swap pops, chair 360° celebratory swivels, desktop bounce settle,
 * nameplate flip-nods, and lively miniature companion idles (Lucky Cat sway, Rubber Duck
 * waddle, spinning Mini Globe).
 */
export function stepDeskAnimRigs(
  rigs: Iterable<DeskAnimRig>,
  nowSec: number,
  dt: number,
  reducedMotion: boolean,
  potato: boolean,
  activeShowcaseMemberId: string | null,
): void {
  for (const rig of rigs) {
    const isShowcased = rig.memberId === activeShowcaseMemberId;

    if (reducedMotion) {
      rig.topMesh.position.y = 0.765;
      rig.padMesh.position.y = 0.816;
      rig.privacyMesh.position.y = 0.96;
      rig.chairSwivel.rotation.y = 0;
      rig.chairSwivel.position.y = 0;
      rig.petSlot.position.set(0, 0, 0);
      rig.petSlot.rotation.set(0, 0, 0);
      rig.petSlot.scale.set(1, 1, 1);
      rig.lampSlot.position.set(0, 0, 0);
      rig.lampSlot.scale.set(1, 1, 1);
      rig.nameplateBody.rotation.x = -0.22;
      continue;
    }

    // 1. Desktop cushion hop on wood/mat/preset swap (legs stay firmly planted!)
    if (rig.deskHopAge < DESK_HOP_DUR) {
      rig.deskHopAge = Math.min(DESK_HOP_DUR, rig.deskHopAge + dt);
      const t = rig.deskHopAge / DESK_HOP_DUR;
      const hop = Math.sin(t * Math.PI * 1.8) * Math.exp(-4.0 * t) * 0.055;
      rig.topMesh.position.y = 0.765 + hop;
      rig.padMesh.position.y = 0.816 + hop;
      rig.privacyMesh.position.y = 0.96 + hop * 1.15;
    } else if (rig.topMesh.position.y !== 0.765) {
      rig.topMesh.position.y = 0.765;
      rig.padMesh.position.y = 0.816;
      rig.privacyMesh.position.y = 0.96;
    }

    // 2. Chair celebratory 360° swivel spin + cushion bounce on color change or boop!
    if (rig.chairSpinAge < CHAIR_SPIN_DUR) {
      rig.chairSpinAge = Math.min(CHAIR_SPIN_DUR, rig.chairSpinAge + dt);
      const t = rig.chairSpinAge / CHAIR_SPIN_DUR;
      const easeOut = 1 - Math.pow(1 - t, 3);
      rig.chairSwivel.rotation.y = easeOut * Math.PI * 2;
      rig.chairSwivel.position.y = Math.sin(t * Math.PI) * 0.095;
    } else if (rig.chairSwivel.rotation.y !== 0 || rig.chairSwivel.position.y !== 0) {
      rig.chairSwivel.rotation.y = 0;
      rig.chairSwivel.position.y = 0;
    }

    // 3. Nameplate celebratory flip-nod
    if (rig.plateNodAge < PLATE_NOD_DUR) {
      rig.plateNodAge = Math.min(PLATE_NOD_DUR, rig.plateNodAge + dt);
      const t = rig.plateNodAge / PLATE_NOD_DUR;
      rig.nameplateBody.rotation.x = -0.22 - Math.sin(t * Math.PI * 2) * Math.exp(-3.4 * t) * 0.52;
    } else if (rig.nameplateBody.rotation.x !== -0.22) {
      rig.nameplateBody.rotation.x = -0.22;
    }

    // 4. Lamp elastic pop-in bounce
    if (rig.lampPopAge < LAMP_POP_DUR) {
      rig.lampPopAge = Math.min(LAMP_POP_DUR, rig.lampPopAge + dt);
      const sc = evalElasticPopScale(rig.lampPopAge, LAMP_POP_DUR);
      const hop = Math.sin((rig.lampPopAge / LAMP_POP_DUR) * Math.PI) * 0.14;
      rig.lampSlot.position.set(0, hop, 0);
      rig.lampSlot.scale.setScalar(sc);
    } else if (rig.lampSlot.scale.x !== 1 || rig.lampSlot.position.y !== 0) {
      rig.lampSlot.position.set(0, 0, 0);
      rig.lampSlot.scale.set(1, 1, 1);
    }

    // 5. Desk Companion elastic pop-in + adorable living idle motion!
    const petChild = rig.petSlot.children[0];
    if (rig.petPopAge < PET_POP_DUR) {
      rig.petPopAge = Math.min(PET_POP_DUR, rig.petPopAge + dt);
      const t = rig.petPopAge / PET_POP_DUR;
      const sc = evalElasticPopScale(rig.petPopAge, PET_POP_DUR);
      const hop = Math.sin(t * Math.PI) * 0.24;
      const spin = (1 - Math.pow(1 - t, 3)) * Math.PI * 2;
      if (petChild) {
        petChild.position.y = 0.81 + hop;
        petChild.scale.setScalar(sc);
        petChild.rotation.set(0, spin, Math.sin(t * Math.PI * 3) * 0.16 * (1 - t));
      }
    } else if (petChild && rig.deskPet !== "none" && (!potato || isShowcased)) {
      const amp = isShowcased ? 1.35 : 0.85;
      const phase = nowSec * 2.4 + rig.seed;
      if (rig.deskPet === "cat-fig") {
        petChild.position.y = 0.81 + Math.abs(Math.sin(phase * 1.15)) * 0.018 * amp;
        petChild.rotation.set(0, Math.sin(phase * 0.7) * 0.09 * amp, Math.sin(phase * 1.45) * 0.11 * amp);
        petChild.scale.set(1, 1, 1);
      } else if (rig.deskPet === "duck") {
        const waddle = Math.sin(phase * 1.6);
        petChild.position.y = 0.81 + Math.max(0, Math.sin(phase * 3.2)) * 0.022 * amp;
        petChild.rotation.set(0, Math.sin(phase * 0.55) * 0.16 * amp, waddle * 0.12 * amp);
        petChild.scale.set(1, 1, 1);
      } else if (rig.deskPet === "globe") {
        petChild.position.y = 0.81;
        petChild.rotation.set(0, (nowSec * (isShowcased ? 1.15 : 0.65) + rig.seed) % (Math.PI * 2), 0);
        petChild.scale.set(1, 1, 1);
      } else if (isShowcased) {
        petChild.position.y = 0.81 + Math.sin(phase * 1.2) * 0.012;
        petChild.rotation.set(0, Math.sin(phase * 0.6) * 0.06, 0);
        petChild.scale.set(1, 1, 1);
      } else if (petChild.position.y !== 0.81 || petChild.scale.x !== 1) {
        petChild.position.y = 0.81;
        petChild.rotation.set(0, 0, 0);
        petChild.scale.set(1, 1, 1);
      }
    }
  }
}
