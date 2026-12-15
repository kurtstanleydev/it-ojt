import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";

export interface BuiltWheelchairRig {
  group: THREE.Group;
  leftWheel: THREE.Group;
  rightWheel: THREE.Group;
  leftCaster: THREE.Mesh;
  rightCaster: THREE.Mesh;
}

/**
 * Builds an articulated 3D rolling wheelchair (frame, padded seat/backrest, armrests,
 * footrests, front casters, and spinning spoked rear drive wheels with chrome push-rims).
 */
export function buildWheelchairRig(
  three: typeof THREE,
  accentColor = "#2563EB",
): BuiltWheelchairRig {
  const group = new three.Group();
  const chromeMat = new three.MeshStandardMaterial({
    color: "#CBD5E1",
    metalness: 0.78,
    roughness: 0.22,
  });
  const frameMat = new three.MeshStandardMaterial({
    color: "#1E293B",
    metalness: 0.45,
    roughness: 0.35,
  });
  const seatMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.82 });
  const tireMat = new three.MeshStandardMaterial({ color: "#18181B", roughness: 0.9 });
  const accentMat = new three.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });

  const seat = new three.Mesh(new three.BoxGeometry(0.56, 0.07, 0.5), seatMat);
  seat.position.set(0, 0.42, 0.02);
  group.add(seat);

  const back = new three.Mesh(new three.BoxGeometry(0.54, 0.48, 0.06), seatMat);
  back.position.set(0, 0.68, -0.22);
  back.rotation.x = -0.1;
  group.add(back);

  for (const dir of [-1, 1]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 0.62, 8), frameMat);
    post.position.set(dir * 0.27, 0.66, -0.23);
    group.add(post);

    const handle = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.14, 8), accentMat);
    handle.rotation.x = Math.PI * 0.5;
    handle.position.set(dir * 0.27, 0.95, -0.31);
    group.add(handle);

    const arm = new three.Mesh(new three.BoxGeometry(0.055, 0.045, 0.42), seatMat);
    arm.position.set(dir * 0.29, 0.64, -0.02);
    group.add(arm);

    const legRail = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.36, 7), chromeMat);
    legRail.position.set(dir * 0.24, 0.28, 0.28);
    legRail.rotation.x = 0.25;
    group.add(legRail);

    const footPad = new three.Mesh(new three.BoxGeometry(0.14, 0.025, 0.14), frameMat);
    footPad.position.set(dir * 0.16, 0.12, 0.36);
    group.add(footPad);
  }

  function makeBigWheel(xOffset: number): THREE.Group {
    const wg = new three.Group();
    wg.position.set(xOffset, 0.34, -0.06);
    const tire = new three.Mesh(new three.TorusGeometry(0.32, 0.032, 8, 22), tireMat);
    tire.rotation.y = Math.PI * 0.5;
    wg.add(tire);
    const pushRim = new three.Mesh(new three.TorusGeometry(0.25, 0.014, 6, 18), chromeMat);
    pushRim.rotation.y = Math.PI * 0.5;
    pushRim.position.x = xOffset < 0 ? -0.03 : 0.03;
    wg.add(pushRim);
    const hub = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 0.05, 10), accentMat);
    hub.rotation.z = Math.PI * 0.5;
    wg.add(hub);
    const spokeGeo = new three.CylinderGeometry(0.008, 0.008, 0.6, 5);
    for (let s = 0; s < 4; s += 1) {
      const spoke = new three.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = (s * Math.PI) / 4;
      wg.add(spoke);
    }
    return wg;
  }

  const leftWheel = makeBigWheel(-0.35);
  const rightWheel = makeBigWheel(0.35);
  group.add(leftWheel, rightWheel);

  const casterGeo = new three.CylinderGeometry(0.085, 0.085, 0.038, 12);
  casterGeo.rotateZ(Math.PI * 0.5);
  const leftCaster = new three.Mesh(casterGeo, tireMat);
  leftCaster.position.set(-0.24, 0.085, 0.28);
  const rightCaster = new three.Mesh(casterGeo, tireMat);
  rightCaster.position.set(0.24, 0.085, 0.28);
  group.add(leftCaster, rightCaster);

  const wcOpt = { keepRootDynamic: true, disposeReplaced: true, ownerRootForDispose: group };
  optimizeStaticSubtree(three, leftWheel, wcOpt);
  optimizeStaticSubtree(three, rightWheel, wcOpt);
  optimizeStaticSubtree(three, group, {
    ...wcOpt,
    liveRoots: new Set<THREE.Object3D>([leftWheel, rightWheel, leftCaster, rightCaster]),
  });

  return { group, leftWheel, rightWheel, leftCaster, rightCaster };
}
