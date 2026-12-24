import type * as THREE from "three";
import type { ShopBuildContext } from "@/lib/world/exteriors/shop-exterior-kit";

/**
 * Builds the waving 3D Jabili Bee mascot statue standing on its front selfie pedestal.
 * Extracted so `jabili-exterior.ts` stays well under the 500 LOC ceiling.
 */
export function buildJabiliBeeStatue(
  three: typeof THREE,
  kit: ShopBuildContext["kit"],
  jabRedMat: THREE.Material,
  jabYellowMat: THREE.Material,
): THREE.Group {
  const bee = new three.Group();
  const beeBase = new three.Mesh(new three.CylinderGeometry(0.48, 0.54, 0.14, 16), jabYellowMat);
  beeBase.position.y = 0.07;
  bee.add(beeBase);
  const beeBaseRim = new three.Mesh(new three.CylinderGeometry(0.52, 0.56, 0.05, 16), jabRedMat);
  beeBaseRim.position.y = 0.025;
  bee.add(beeBaseRim);
  const beeTorso = new three.Mesh(new three.CylinderGeometry(0.24, 0.36, 0.58, 14), jabRedMat);
  beeTorso.position.y = 0.46;
  beeTorso.castShadow = true;
  bee.add(beeTorso);
  const beeBelly = new three.Mesh(new three.SphereGeometry(0.22, 10, 8), jabYellowMat);
  beeBelly.position.set(0, 0.44, 0.18);
  bee.add(beeBelly);

  const beeTail = new three.Mesh(new three.SphereGeometry(0.18, 10, 8), jabYellowMat);
  beeTail.scale.set(0.95, 0.85, 1.3);
  beeTail.position.set(0, 0.36, -0.26);
  bee.add(beeTail);
  const eyeMat = new three.MeshLambertMaterial({ color: "#1E1B18" });
  const tailStripe = new three.Mesh(new three.TorusGeometry(0.15, 0.032, 6, 12), eyeMat);
  tailStripe.position.set(0, 0.36, -0.28);
  bee.add(tailStripe);
  const wingMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.78,
  });
  for (const wx of [-0.22, 0.22]) {
    const wing = new three.Mesh(new three.SphereGeometry(0.16, 8, 7), wingMat);
    wing.scale.set(1.25, 0.72, 0.25);
    wing.position.set(wx, 0.62, -0.25);
    wing.rotation.y = wx < 0 ? 0.35 : -0.35;
    bee.add(wing);
  }
  const beeHead = new three.Mesh(new three.SphereGeometry(0.32, 14, 12), jabYellowMat);
  beeHead.position.y = 0.98;
  beeHead.castShadow = true;
  bee.add(beeHead);
  const cheekMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const beeSmile = new three.Mesh(new three.TorusGeometry(0.088, 0.018, 6, 12, Math.PI), eyeMat);
  beeSmile.rotation.z = Math.PI;
  beeSmile.position.set(0, 0.89, 0.295);
  bee.add(beeSmile);
  for (const ex of [-0.11, 0.11]) {
    const eye = new three.Mesh(new three.SphereGeometry(0.046, 8, 7), eyeMat);
    eye.position.set(ex, 1.02, 0.285);
    bee.add(eye);
    const cheek = new three.Mesh(new three.SphereGeometry(0.056, 7, 7), cheekMat);
    cheek.scale.set(1.1, 0.7, 0.5);
    cheek.position.set(ex * 1.6, 0.93, 0.265);
    bee.add(cheek);
    const ant = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.28, 6), eyeMat);
    ant.position.set(ex * 1.4, 1.34, 0.08);
    ant.rotation.z = ex < 0 ? 0.35 : -0.35;
    bee.add(ant);
    const bobble = new three.Mesh(new three.SphereGeometry(0.038, 7, 6), jabYellowMat);
    bobble.position.set(ex * 1.95, 1.46, 0.08);
    bee.add(bobble);
  }
  const beeChef = new three.Mesh(new three.CylinderGeometry(0.24, 0.27, 0.2, 14), kit.whiteMat);
  beeChef.position.y = 1.36;
  bee.add(beeChef);
  for (const [px, py, pz, pr] of [
    [0, 1.52, 0, 0.22],
    [-0.16, 1.46, 0, 0.16],
    [0.16, 1.46, 0, 0.16],
  ] as const) {
    const puff = new three.Mesh(new three.SphereGeometry(pr, 9, 8), kit.whiteMat);
    puff.position.set(px, py, pz);
    bee.add(puff);
  }
  const beeBow = new three.Mesh(new three.BoxGeometry(0.26, 0.11, 0.1), jabRedMat);
  beeBow.position.set(0, 0.7, 0.27);
  bee.add(beeBow);
  const beeArm = new three.Mesh(new three.CapsuleGeometry(0.075, 0.26, 5, 8), jabRedMat);
  beeArm.position.set(0.32, 0.7, 0.08);
  beeArm.rotation.z = -0.85;
  bee.add(beeArm);
  const beeGlove = new three.Mesh(new three.SphereGeometry(0.092, 8, 7), kit.whiteMat);
  beeGlove.position.set(0.47, 0.82, 0.1);
  bee.add(beeGlove);
  for (const sx of [-0.14, 0.14]) {
    const shoe = new three.Mesh(new three.SphereGeometry(0.115, 9, 7), jabRedMat);
    shoe.scale.set(1, 0.65, 1.38);
    shoe.position.set(sx, 0.18, 0.06);
    bee.add(shoe);
  }
  return bee;
}
