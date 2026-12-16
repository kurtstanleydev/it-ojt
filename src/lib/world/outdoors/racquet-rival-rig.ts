import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  buildRacquetEquipment,
  RACQUET_OPT_OPTS,
  type RacquetEquipmentRig,
} from "@/lib/world/outdoors/racquet-equipment-props";

export interface ArticulatedRivalRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  leftArmPivot: THREE.Group;
  racketPivot: THREE.Group;
  eq: RacquetEquipmentRig;
}

/** Upgraded articulated chibi OJT Rival rig (7 active draws total, down from 9!). */
export function buildArticulatedRivalRig(three: typeof THREE, mats: DistrictMaterials): ArticulatedRivalRig {
  const group = new three.Group();
  const bodyRoot = new three.Group();
  group.add(bodyRoot);

  const makeLeg = (sx: number): THREE.Group => {
    const p = new three.Group();
    p.position.set(sx, 0.34, 0);
    const shortsM = new three.MeshLambertMaterial({ color: "#1E293B" });
    const stripeM = new three.MeshLambertMaterial({ color: "#F43F5E" });
    const skinM = new three.MeshLambertMaterial({ color: "#F2C6A0" });
    const sockM = new three.MeshLambertMaterial({ color: "#F8FAFC" });
    const soleM = new three.MeshLambertMaterial({ color: "#0F172A" });
    const upper = new three.Mesh(new three.CylinderGeometry(0.082, 0.074, 0.13, 8), shortsM);
    upper.position.y = -0.065;
    const hemStripe = new three.Mesh(new three.BoxGeometry(0.028, 0.125, 0.042), stripeM);
    hemStripe.position.set(sx < 0 ? -0.072 : 0.072, -0.065, 0);
    const calf = new three.Mesh(new three.CylinderGeometry(0.062, 0.054, 0.1, 8), skinM);
    calf.position.y = -0.17;
    const sock = new three.Mesh(new three.CylinderGeometry(0.058, 0.056, 0.075, 8), sockM);
    sock.position.y = -0.235;
    const sockRing = new three.Mesh(new three.CylinderGeometry(0.06, 0.06, 0.015, 8), stripeM);
    sockRing.position.y = -0.208;
    // Sculpted sneaker: sole + upper + rounded toe cap + accent swoosh
    const sole = new three.Mesh(softBox(three, 0.148, 0.032, 0.215, 0.012), soleM);
    sole.position.set(0, -0.302, 0.038);
    const shoeBody = new three.Mesh(softBox(three, 0.136, 0.068, 0.172, 0.022), sockM);
    shoeBody.position.set(0, -0.266, 0.024);
    const toeCap = new three.Mesh(new three.SphereGeometry(0.066, 8, 6), sockM);
    toeCap.scale.set(1.02, 0.62, 0.96);
    toeCap.position.set(0, -0.278, 0.098);
    const swoosh = new three.Mesh(new three.BoxGeometry(0.142, 0.022, 0.088), stripeM);
    swoosh.position.set(0, -0.272, 0.03);
    p.add(upper, hemStripe, calf, sock, sockRing, sole, shoeBody, toeCap, swoosh);
    optimizeStaticSubtree(three, p, RACQUET_OPT_OPTS);
    return p;
  };
  const legL = makeLeg(-0.12);
  const legR = makeLeg(0.12);
  group.add(legL, legR);

  // Upper body + expressive face + sculpted hair/ponytail/headband (1 merged draw!)
  const upperStatic = new three.Group();
  const jerseyM = new three.MeshLambertMaterial({ color: "#E11D48" });
  const trimM = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const accentM = new three.MeshLambertMaterial({ color: "#FDA4AF" });
  const shortsM = new three.MeshLambertMaterial({ color: "#1E293B" });
  const skinM = new three.MeshLambertMaterial({ color: "#F2C6A0" });
  const blushM = new three.MeshLambertMaterial({ color: "#F4A6A6" });
  const hairM = new three.MeshLambertMaterial({ color: "#18181B" });
  const eyeM = new three.MeshLambertMaterial({ color: "#0F172A" });
  const catchM = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const mouthM = new three.MeshLambertMaterial({ color: "#9F1239" });

  const waist = new three.Mesh(new three.CylinderGeometry(0.248, 0.258, 0.1, 12), shortsM);
  waist.position.y = 0.35;
  const torso = new three.Mesh(new three.CylinderGeometry(0.22, 0.26, 0.45, 12), jerseyM);
  torso.position.y = 0.61;
  const collar = new three.Mesh(new three.TorusGeometry(0.185, 0.028, 6, 12), trimM);
  collar.rotation.x = Math.PI / 2; collar.position.y = 0.83;
  const vTrim = new three.Mesh(softBox(three, 0.12, 0.09, 0.06, 0.015), trimM);
  vTrim.position.set(0, 0.77, 0.205); vTrim.rotation.z = Math.PI / 4;
  const chestStripe = new three.Mesh(new three.CylinderGeometry(0.244, 0.252, 0.068, 12), trimM);
  chestStripe.position.y = 0.62;
  for (const sx of [-1, 1] as const) {
    const sideStripe = new three.Mesh(new three.BoxGeometry(0.04, 0.36, 0.12), accentM);
    sideStripe.position.set(sx * 0.235, 0.59, 0);
    upperStatic.add(sideStripe);
  }
  const neck = new three.Mesh(new three.CylinderGeometry(0.095, 0.11, 0.12, 8), skinM);
  neck.position.y = 0.88;
  const head = new three.Mesh(new three.SphereGeometry(0.325, 14, 12), skinM);
  head.position.y = 1.18;
  const hairCap = new three.Mesh(new three.SphereGeometry(0.342, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairM);
  hairCap.position.set(0, 1.2, -0.025);
  // Swept bangs + sporty back ponytail + athletic headband
  for (const [bx, by, rz] of [[-0.14, 1.37, 0.28], [0, 1.4, 0.08], [0.14, 1.37, -0.26]] as const) {
    const bang = new three.Mesh(new three.CapsuleGeometry(0.055, 0.09, 4, 6), hairM);
    bang.position.set(bx, by, 0.24); bang.rotation.set(0.5, 0, rz);
    upperStatic.add(bang);
  }
  const hairTie = new three.Mesh(new three.TorusGeometry(0.072, 0.02, 6, 10), jerseyM);
  hairTie.position.set(0, 1.27, -0.34);
  const ponytail = new three.Mesh(new three.CapsuleGeometry(0.082, 0.22, 5, 8), hairM);
  ponytail.position.set(0, 1.21, -0.45); ponytail.rotation.x = 0.68;
  const headband = new three.Mesh(new three.TorusGeometry(0.33, 0.03, 6, 16), trimM);
  headband.rotation.x = Math.PI / 2; headband.position.set(0, 1.29, 0.008);
  const headStripe = new three.Mesh(new three.TorusGeometry(0.336, 0.012, 5, 16), jerseyM);
  headStripe.rotation.x = Math.PI / 2; headStripe.position.set(0, 1.29, 0.008);
  for (const sx of [-1, 1] as const) {
    const ear = new three.Mesh(new three.SphereGeometry(0.058, 7, 6), skinM);
    ear.position.set(sx * 0.315, 1.16, 0);
    const eye = new three.Mesh(new three.SphereGeometry(0.04, 8, 7), eyeM);
    eye.scale.set(0.88, 1.18, 0.72); eye.position.set(sx * 0.105, 1.18, 0.302);
    const catchMain = new three.Mesh(new three.SphereGeometry(0.015, 6, 5), catchM);
    catchMain.position.set(sx * 0.105 + 0.012, 1.2, 0.332);
    const catchSub = new three.Mesh(new three.SphereGeometry(0.008, 5, 4), catchM);
    catchSub.position.set(sx * 0.105 - 0.012, 1.164, 0.331);
    const brow = new three.Mesh(new three.CapsuleGeometry(0.012, 0.068, 3, 5), hairM);
    brow.position.set(sx * 0.108, 1.255, 0.296); brow.rotation.z = Math.PI / 2 - sx * 0.2;
    const cheek = new three.Mesh(new three.SphereGeometry(0.032, 6, 5), blushM);
    cheek.scale.set(1.2, 0.65, 0.45); cheek.position.set(sx * 0.165, 1.12, 0.282);
    upperStatic.add(ear, eye, catchMain, catchSub, brow, cheek);
  }
  const mouth = new three.Mesh(new three.CapsuleGeometry(0.012, 0.044, 3, 5), mouthM);
  mouth.position.set(0, 1.078, 0.308); mouth.rotation.z = Math.PI / 2;
  upperStatic.add(waist, torso, collar, vTrim, chestStripe, neck, head, hairCap, hairTie, ponytail, headband, headStripe, mouth);
  optimizeStaticSubtree(three, upperStatic, RACQUET_OPT_OPTS);
  bodyRoot.add(upperStatic);

  // Articulated arms with jersey sleeve + skin forearm + athletic wrist sweatband + hand (1 draw each!)
  const makeArmBody = (isRight: boolean): THREE.Group => {
    const arm = new three.Group();
    const slvM = new three.MeshLambertMaterial({ color: "#E11D48" });
    const cuffM = new three.MeshLambertMaterial({ color: "#F8FAFC" });
    const skM = new three.MeshLambertMaterial({ color: "#F2C6A0" });
    const bandM = new three.MeshLambertMaterial({ color: "#F43F5E" });
    const sleeve = new three.Mesh(new three.CylinderGeometry(0.068, 0.062, 0.11, 8), slvM);
    sleeve.position.y = -0.055;
    const cuff = new three.Mesh(new three.CylinderGeometry(0.064, 0.064, 0.018, 8), cuffM);
    cuff.position.y = -0.11;
    const forearm = new three.Mesh(new three.CapsuleGeometry(0.048, 0.14, 5, 7), skM);
    forearm.position.y = -0.2;
    const sweatband = new three.Mesh(new three.CylinderGeometry(0.054, 0.054, 0.042, 8), cuffM);
    sweatband.position.y = -0.255;
    const bandStripe = new three.Mesh(new three.CylinderGeometry(0.056, 0.056, 0.012, 8), bandM);
    bandStripe.position.y = -0.255;
    const hand = new three.Mesh(new three.SphereGeometry(0.055, 8, 7), skM);
    hand.position.y = -0.305;
    arm.add(sleeve, cuff, forearm, sweatband, bandStripe, hand);
    if (isRight) { arm.position.set(0.02, 0.02, 0.04); arm.rotation.x = -0.58; }
    else { arm.position.set(-0.04, 0.02, 0.04); arm.rotation.z = -0.26; }
    optimizeStaticSubtree(three, arm, RACQUET_OPT_OPTS);
    return arm;
  };

  const leftArmPivot = new three.Group();
  leftArmPivot.position.set(-0.27, 0.76, 0.03);
  leftArmPivot.add(makeArmBody(false));
  bodyRoot.add(leftArmPivot);

  const racketPivot = new three.Group();
  racketPivot.position.set(0.28, 0.77, 0.08);
  const eq = buildRacquetEquipment(three, mats, "#F43F5E");
  eq.rackRoot.position.set(0.03, -0.24, 0.21);
  eq.rackRoot.rotation.x = 0.72;
  racketPivot.add(makeArmBody(true), eq.rackRoot);
  bodyRoot.add(racketPivot);

  return { group, bodyRoot, legL, legR, leftArmPivot, racketPivot, eq };
}
