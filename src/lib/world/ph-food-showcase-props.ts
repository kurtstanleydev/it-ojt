import type * as THREE from "three";

export interface ShowcasePropMaterials {
  readonly whiteMat: THREE.MeshLambertMaterial;
  readonly creamMat: THREE.MeshLambertMaterial;
  readonly redMat: THREE.MeshLambertMaterial;
  readonly goldenMat: THREE.MeshLambertMaterial;
  readonly greenMat: THREE.MeshLambertMaterial;
  readonly lettuceMat: THREE.MeshLambertMaterial;
}

/**
 * Builds the 3 custom Philippine street-food / meme 3D showcase props:
 * - `"matcha-frappe"` ("100% Damo Matcha" clear iced cup w/ soil, lawn turf, bursting grass blades & tiny daisies)
 * - `"ilocos-empanada"` (solid beveled crispy orange half-moon empanada in striped paper sleeve + Sukang Iloko cup)
 * - `"malunggay-pandesal"` (kraft bakery paper bag overflowing w/ flour-dusted malunggay pandesal rolls)
 */
export function buildPhFoodShowcaseProp(
  three: typeof THREE,
  item: THREE.Group,
  propId: "matcha-frappe" | "ilocos-empanada" | "malunggay-pandesal",
  mats: ShowcasePropMaterials,
): void {
  const { whiteMat, creamMat, redMat, goldenMat, greenMat, lettuceMat } = mats;

  if (propId === "matcha-frappe") {
    const clearCupMat = new three.MeshStandardMaterial({
      color: "#E0F2FE", roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false,
    });
    const soil = new three.Mesh(new three.CylinderGeometry(0.128, 0.102, 0.165, 14), new three.MeshLambertMaterial({ color: "#4A2C16" }));
    soil.position.y = 0.095;
    const turf = new three.Mesh(new three.CylinderGeometry(0.148, 0.128, 0.155, 14), new three.MeshLambertMaterial({ color: "#22C55E" }));
    turf.position.y = 0.255;
    const turfCap = new three.Mesh(new three.SphereGeometry(0.146, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), new three.MeshLambertMaterial({ color: "#16A34A" }));
    turfCap.scale.set(1, 0.42, 1);
    turfCap.position.y = 0.332;
    const cup = new three.Mesh(new three.CylinderGeometry(0.158, 0.114, 0.35, 16), clearCupMat);
    cup.position.y = 0.185;
    const sleeve = new three.Mesh(new three.CylinderGeometry(0.158, 0.142, 0.118, 16), new three.MeshLambertMaterial({ color: "#D6B28D" }));
    sleeve.position.y = 0.19;
    const logoDot = new three.Mesh(new three.CylinderGeometry(0.056, 0.056, 0.02, 14), greenMat);
    logoDot.rotation.x = Math.PI / 2;
    logoDot.position.set(0, 0.195, 0.155);
    const lidRim = new three.Mesh(new three.TorusGeometry(0.159, 0.017, 7, 16), whiteMat);
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.y = 0.355;
    const straw = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.29, 7), greenMat);
    straw.position.set(0.042, 0.51, 0);
    straw.rotation.z = -0.14;
    item.add(soil, turf, turfCap, cup, sleeve, logoDot, lidRim, straw);

    const bladeDarkMat = new three.MeshLambertMaterial({ color: "#15803D" });
    const bladeGeo = new three.ConeGeometry(0.025, 0.22, 4);
    for (let g = 0; g < 13; g += 1) {
      const ang = (g / 13) * Math.PI * 2;
      const rad = g % 3 === 0 ? 0.042 : 0.105;
      const blade = new three.Mesh(bladeGeo, g % 2 === 0 ? lettuceMat : bladeDarkMat);
      blade.scale.set(0.85, 0.85 + (g % 3) * 0.25, 0.45);
      blade.position.set(Math.cos(ang) * rad, 0.415, Math.sin(ang) * rad);
      blade.rotation.set(Math.sin(ang) * 0.46, ang, -Math.cos(ang) * 0.46);
      item.add(blade);
    }
    const petalGeo = new three.SphereGeometry(0.018, 6, 5);
    for (const [cx, cz] of [[-0.082, 0.072], [0.088, -0.052]] as const) {
      const center = new three.Mesh(petalGeo, goldenMat);
      center.position.set(cx, 0.388, cz);
      item.add(center);
      for (let l = 0; l < 4; l += 1) {
        const a = (l / 4) * Math.PI * 2;
        const leaf = new three.Mesh(petalGeo, whiteMat);
        leaf.scale.set(0.95, 0.45, 0.95);
        leaf.position.set(cx + Math.cos(a) * 0.022, 0.382, cz + Math.sin(a) * 0.022);
        item.add(leaf);
      }
    }
    return;
  }

  if (propId === "ilocos-empanada") {
    const empMat = new three.MeshLambertMaterial({ color: "#EA580C" });
    const empCrustMat = new three.MeshLambertMaterial({ color: "#F97316" });
    const pocket = new three.Mesh(new three.BoxGeometry(0.28, 0.16, 0.105), whiteMat);
    pocket.position.set(-0.05, 0.095, 0);
    const stripe = new three.Mesh(new three.BoxGeometry(0.286, 0.036, 0.11), empMat);
    stripe.position.set(-0.05, 0.095, 0);
    const empShape = new three.Shape();
    empShape.moveTo(-0.2, 0);
    empShape.absarc(0, 0, 0.2, Math.PI, 0, true);
    empShape.closePath();
    const shellGeo = new three.ExtrudeGeometry(empShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 16,
    });
    shellGeo.center();
    const shell = new three.Mesh(shellGeo, empMat);
    shell.position.set(-0.05, 0.225, 0);
    const dipCup = new three.Mesh(new three.CylinderGeometry(0.072, 0.055, 0.09, 12), creamMat);
    dipCup.position.set(0.22, 0.06, 0.04);
    const suka = new three.Mesh(new three.CylinderGeometry(0.064, 0.064, 0.018, 12), new three.MeshLambertMaterial({ color: "#3B170B" }));
    suka.position.set(0.22, 0.102, 0.04);
    const sili = new three.Mesh(new three.SphereGeometry(0.016, 6, 5), redMat);
    sili.position.set(0.23, 0.114, 0.05);
    item.add(pocket, stripe, shell, dipCup, suka, sili);
    const crimpGeo = new three.SphereGeometry(0.026, 7, 5);
    for (let c = 0; c < 7; c += 1) {
      const a = 0.22 + (c / 6) * (Math.PI - 0.44);
      const crimp = new three.Mesh(crimpGeo, empCrustMat);
      crimp.scale.set(1.15, 0.9, 1.35);
      crimp.position.set(-0.05 + Math.cos(a) * 0.208, 0.125 + Math.sin(a) * 0.208, 0);
      item.add(crimp);
    }
    return;
  }

  // Malunggay Pandesal kraft bag overflowing w/ hot flour-dusted rolls
  const kraftMat = new three.MeshLambertMaterial({ color: "#C89B6E" });
  const bag = new three.Mesh(new three.CylinderGeometry(0.185, 0.14, 0.27, 4), kraftMat);
  bag.rotation.y = Math.PI / 4;
  bag.position.y = 0.145;
  const bagStripe = new three.Mesh(new three.BoxGeometry(0.242, 0.046, 0.242), greenMat);
  bagStripe.position.y = 0.15;
  const cuff = new three.Mesh(new three.BoxGeometry(0.275, 0.042, 0.275), kraftMat);
  cuff.position.y = 0.27;
  item.add(bag, bagStripe, cuff);
  const rollGeo = new three.SphereGeometry(0.098, 10, 8);
  const dustGeo = new three.SphereGeometry(0.066, 8, 6);
  const fleckGeo = new three.BoxGeometry(0.028, 0.015, 0.028);
  for (const [rx, ry, rz] of [[-0.075, 0.31, 0.04], [0.075, 0.315, 0.03], [0, 0.348, -0.052]] as const) {
    const roll = new three.Mesh(rollGeo, goldenMat);
    roll.scale.set(1.14, 0.86, 0.98);
    roll.position.set(rx, ry, rz);
    const dust = new three.Mesh(dustGeo, creamMat);
    dust.scale.set(1.12, 0.35, 0.96);
    dust.position.set(rx, ry + 0.064, rz);
    item.add(roll, dust);
    for (const [fx, fz] of [[-0.038, 0.03], [0.038, -0.02], [0.008, 0.048]] as const) {
      const fl = new three.Mesh(fleckGeo, lettuceMat);
      fl.position.set(rx + fx, ry + 0.072, rz + fz);
      fl.rotation.y = fx * 20;
      item.add(fl);
    }
  }
}
