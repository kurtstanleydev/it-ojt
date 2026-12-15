import type * as THREE from "three";
import type { WorldAccessoryId } from "@/lib/world/types";

/**
 * Builds sculpted hair and wearable head accessories for the Animal Crossing-style
 * villager rig using soft PBR Standard materials so they catch sky IBL & rim light.
 */
export function buildAvatarAccessory(
  three: typeof THREE,
  accessory: WorldAccessoryId,
  skipBaseHair = false,
): THREE.Group {
  const g = new three.Group();

  if (!skipBaseHair && accessory !== "beanie" && accessory !== "sunhat") {
    const hairMat = new three.MeshStandardMaterial({
      color: "#362928",
      roughness: 0.62,
      metalness: 0.05,
    });
    const hairSheenMat = new three.MeshStandardMaterial({
      color: "#57433E",
      roughness: 0.42,
      metalness: 0.08,
    });
    const hair = new three.Mesh(
      new three.SphereGeometry(0.342, 18, 13, 0, Math.PI * 2, 0, Math.PI * 0.48),
      hairMat,
    );
    hair.position.set(0, 0.04, -0.028);
    hair.rotation.x = -0.34;
    g.add(hair);

    const sheen = new three.Mesh(
      new three.TorusGeometry(0.24, 0.032, 6, 16, Math.PI * 0.72),
      hairSheenMat,
    );
    sheen.position.set(0, 0.23, 0.03);
    sheen.rotation.set(-0.6, 0, Math.PI * 0.14);
    g.add(sheen);

    const backHair = new three.Mesh(
      new three.SphereGeometry(
        0.332,
        16,
        11,
        Math.PI * 0.18,
        Math.PI * 0.64,
        Math.PI * 0.3,
        Math.PI * 0.45,
      ),
      hairMat,
    );
    backHair.rotation.y = Math.PI;
    backHair.position.set(0, 0.01, -0.016);
    g.add(backHair);

    const sideLockGeo = new three.CapsuleGeometry(0.052, 0.12, 5, 8);
    for (const sx of [-0.28, 0.28]) {
      const lock = new three.Mesh(sideLockGeo, hairMat);
      lock.position.set(sx, 0.06, 0.09);
      lock.rotation.z = sx < 0 ? 0.16 : -0.16;
      g.add(lock);
    }

    const bangGeo = new three.SphereGeometry(0.095, 10, 8);
    for (const [bx, by, bz, sx] of [
      [-0.145, 0.22, 0.22, 1.1],
      [0.0, 0.24, 0.235, 1.2],
      [0.145, 0.215, 0.215, 1.08],
    ] as const) {
      const tuft = new three.Mesh(bangGeo, hairMat);
      tuft.scale.set(sx, 0.62, 0.64);
      tuft.position.set(bx, by, bz);
      g.add(tuft);
    }
  }

  if (accessory === "none") return g;

  if (accessory === "headphones") {
    const bandMat = new three.MeshStandardMaterial({
      color: "#1E293B",
      roughness: 0.42,
      metalness: 0.28,
    });
    const band = new three.Mesh(
      new three.TorusGeometry(0.34, 0.042, 8, 20, Math.PI),
      bandMat,
    );
    band.position.y = 0.05;
    g.add(band);
    const padMat = new three.MeshStandardMaterial({ color: "#334155", roughness: 0.78 });
    const cupMat = new three.MeshStandardMaterial({
      color: "#60A5FA",
      roughness: 0.28,
      metalness: 0.42,
    });
    const cupGeo = new three.CylinderGeometry(0.115, 0.115, 0.075, 14);
    const cushionGeo = new three.TorusGeometry(0.095, 0.032, 7, 14);
    for (const sx of [-0.345, 0.345]) {
      const cup = new three.Mesh(cupGeo, cupMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx, 0.0, 0.01);
      g.add(cup);
      const pad = new three.Mesh(cushionGeo, padMat);
      pad.rotation.y = Math.PI / 2;
      pad.position.set(sx * 0.9, 0.0, 0.01);
      g.add(pad);
    }
    const micBoom = new three.Mesh(
      new three.CylinderGeometry(0.012, 0.012, 0.22, 6),
      bandMat,
    );
    micBoom.position.set(-0.29, -0.08, 0.16);
    micBoom.rotation.set(Math.PI / 2.2, 0, -0.35);
    g.add(micBoom);
    return g;
  }

  if (accessory === "cap") {
    const capMat = new three.MeshStandardMaterial({ color: "#3B82F6", roughness: 0.74 });
    const capTrimMat = new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.7 });
    const dome = new three.Mesh(
      new three.SphereGeometry(0.35, 16, 11, 0, Math.PI * 2, 0, Math.PI * 0.5),
      capMat,
    );
    dome.position.y = 0.06;
    g.add(dome);
    const topBtn = new three.Mesh(new three.SphereGeometry(0.04, 7, 6), capTrimMat);
    topBtn.position.y = 0.41;
    g.add(topBtn);
    const patch = new three.Mesh(new three.BoxGeometry(0.14, 0.09, 0.03), capTrimMat);
    patch.position.set(0, 0.21, 0.32);
    patch.rotation.x = -0.32;
    g.add(patch);
    const brim = new three.Mesh(
      new three.CylinderGeometry(0.28, 0.31, 0.04, 16),
      new three.MeshStandardMaterial({ color: "#1D4ED8", roughness: 0.7 }),
    );
    brim.position.set(0, 0.11, 0.25);
    brim.scale.set(1.06, 1, 0.76);
    brim.rotation.x = 0.08;
    g.add(brim);
    return g;
  }

  if (accessory === "glasses") {
    const frameMat = new three.MeshStandardMaterial({
      color: "#292524",
      metalness: 0.55,
      roughness: 0.28,
    });
    const lensMat = new three.MeshStandardMaterial({
      color: "#E0F2FE",
      transparent: true,
      opacity: 0.3,
      roughness: 0.08,
      metalness: 0.2,
    });
    const ringGeo = new three.TorusGeometry(0.088, 0.017, 7, 16);
    const glassGeo = new three.CircleGeometry(0.08, 14);
    const armGeo = new three.BoxGeometry(0.016, 0.016, 0.28);
    for (const gx of [-0.112, 0.112]) {
      const ring = new three.Mesh(ringGeo, frameMat);
      ring.position.set(gx, 0.01, 0.32);
      g.add(ring);
      const lens = new three.Mesh(glassGeo, lensMat);
      lens.position.set(gx, 0.01, 0.318);
      g.add(lens);
      const arm = new three.Mesh(armGeo, frameMat);
      arm.position.set(gx * 2.25, 0.02, 0.18);
      g.add(arm);
    }
    const bridge = new three.Mesh(new three.BoxGeometry(0.065, 0.018, 0.018), frameMat);
    bridge.position.set(0, 0.02, 0.32);
    g.add(bridge);
    return g;
  }

  if (accessory === "sunhat") {
    const strawMat = new three.MeshStandardMaterial({ color: "#F3D28B", roughness: 0.85 });
    const strawBandMat = new three.MeshStandardMaterial({ color: "#E5BA68", roughness: 0.82 });
    const brim = new three.Mesh(new three.CylinderGeometry(0.58, 0.62, 0.045, 22), strawMat);
    brim.position.y = 0.21;
    g.add(brim);
    const brimEdge = new three.Mesh(new three.TorusGeometry(0.6, 0.025, 7, 22), strawBandMat);
    brimEdge.rotation.x = Math.PI / 2;
    brimEdge.position.y = 0.2;
    g.add(brimEdge);
    const crown = new three.Mesh(new three.CylinderGeometry(0.27, 0.34, 0.24, 16), strawMat);
    crown.position.y = 0.33;
    g.add(crown);
    const ribbonMat = new three.MeshStandardMaterial({ color: "#FB7185", roughness: 0.65 });
    const ribbon = new three.Mesh(new three.CylinderGeometry(0.32, 0.335, 0.065, 16), ribbonMat);
    ribbon.position.y = 0.255;
    g.add(ribbon);
    for (const bx of [-0.06, 0.06]) {
      const bowLoop = new three.Mesh(new three.SphereGeometry(0.065, 7, 6), ribbonMat);
      bowLoop.scale.set(1.2, 0.7, 0.6);
      bowLoop.position.set(0.32, 0.26, bx);
      g.add(bowLoop);
    }
    return g;
  }

  if (accessory === "beanie") {
    const dome = new three.Mesh(
      new three.SphereGeometry(0.355, 16, 11, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new three.MeshStandardMaterial({ color: "#E07A5F", roughness: 0.85 }),
    );
    dome.position.y = 0.065;
    g.add(dome);
    const cuff = new three.Mesh(
      new three.TorusGeometry(0.325, 0.058, 8, 18),
      new three.MeshStandardMaterial({ color: "#F2CC8F", roughness: 0.85 }),
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.1;
    g.add(cuff);
    const pom = new three.Mesh(
      new three.SphereGeometry(0.095, 10, 8),
      new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.88 }),
    );
    pom.position.y = 0.44;
    g.add(pom);
    return g;
  }

  if (accessory === "sprout") {
    const stem = new three.Mesh(
      new three.CylinderGeometry(0.022, 0.028, 0.22, 7),
      new three.MeshStandardMaterial({ color: "#16A34A", roughness: 0.6 }),
    );
    stem.position.y = 0.42;
    g.add(stem);
    const leafMat = new three.MeshStandardMaterial({ color: "#4ADE80", roughness: 0.5 });
    const leafGeo = new three.SphereGeometry(0.115, 9, 7);
    for (const dir of [-1, 1]) {
      const leaf = new three.Mesh(leafGeo, leafMat);
      leaf.scale.set(1.38, 0.42, 0.72);
      leaf.position.set(dir * 0.12, 0.51, 0);
      leaf.rotation.z = dir * 0.42;
      g.add(leaf);
    }
    const bud = new three.Mesh(
      new three.SphereGeometry(0.042, 7, 6),
      new three.MeshStandardMaterial({
        color: "#FEF08A",
        emissive: "#FDE047",
        emissiveIntensity: 0.35,
        roughness: 0.4,
      }),
    );
    bud.position.y = 0.54;
    g.add(bud);
    return g;
  }

  if (accessory === "ribbon") {
    const ribMat = new three.MeshStandardMaterial({ color: "#F43F5E", roughness: 0.55 });
    const knot = new three.Mesh(new three.SphereGeometry(0.055, 8, 6), ribMat);
    knot.position.set(0.18, 0.31, 0.08);
    g.add(knot);
    const loopGeo = new three.SphereGeometry(0.095, 9, 7);
    for (const dir of [-1, 1]) {
      const loop = new three.Mesh(loopGeo, ribMat);
      loop.scale.set(1.25, 0.65, 0.45);
      loop.position.set(0.18 + dir * 0.1, 0.33, 0.08);
      loop.rotation.z = dir * -0.25;
      g.add(loop);
    }
    return g;
  }

  if (accessory === "bandana") {
    const bandMat = new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.72 });
    const wrap = new three.Mesh(new three.TorusGeometry(0.325, 0.045, 7, 18), bandMat);
    wrap.rotation.x = Math.PI * 0.5;
    wrap.position.set(0, 0.14, 0.01);
    g.add(wrap);
    for (const dir of [-1, 1]) {
      const tail = new three.Mesh(new three.BoxGeometry(0.06, 0.18, 0.02), bandMat);
      tail.position.set(dir * 0.06, 0.04, -0.34);
      tail.rotation.z = dir * 0.3;
      tail.rotation.x = 0.25;
      g.add(tail);
    }
    return g;
  }

  if (accessory === "bucket-hat") {
    const hatMat = new three.MeshStandardMaterial({ color: "#334155", roughness: 0.82 });
    const bandMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.7 });
    const crown = new three.Mesh(new three.CylinderGeometry(0.28, 0.34, 0.22, 16), hatMat);
    crown.position.y = 0.28;
    g.add(crown);
    const brim = new three.Mesh(new three.CylinderGeometry(0.35, 0.48, 0.09, 18), hatMat);
    brim.position.y = 0.16;
    g.add(brim);
    const strip = new three.Mesh(new three.CylinderGeometry(0.335, 0.345, 0.035, 16), bandMat);
    strip.position.y = 0.21;
    g.add(strip);
    return g;
  }

  if (accessory === "cat-ears") {
    const bandMat = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.5 });
    const innerMat = new three.MeshStandardMaterial({ color: "#FDA4AF", roughness: 0.65 });
    const band = new three.Mesh(new three.TorusGeometry(0.335, 0.026, 7, 18, Math.PI), bandMat);
    band.position.y = 0.05;
    g.add(band);
    const outerGeo = new three.ConeGeometry(0.11, 0.22, 4);
    const innerGeo = new three.ConeGeometry(0.065, 0.14, 4);
    for (const dir of [-1, 1]) {
      const ear = new three.Mesh(outerGeo, bandMat);
      ear.position.set(dir * 0.2, 0.38, 0.02);
      ear.rotation.z = -dir * 0.24;
      ear.rotation.y = Math.PI * 0.25;
      g.add(ear);
      const inner = new three.Mesh(innerGeo, innerMat);
      inner.position.set(dir * 0.195, 0.37, 0.055);
      inner.rotation.z = -dir * 0.24;
      inner.rotation.y = Math.PI * 0.25;
      g.add(inner);
    }
    return g;
  }

  // 486h Royal Jeweled Golden Crown!
  const crownMat = new three.MeshStandardMaterial({
    color: "#FACC15",
    emissive: "#EAB308",
    emissiveIntensity: 0.38,
    metalness: 0.82,
    roughness: 0.18,
  });
  const base = new three.Mesh(new three.CylinderGeometry(0.23, 0.2, 0.14, 16), crownMat);
  base.position.y = 0.38;
  g.add(base);
  const velvet = new three.Mesh(
    new three.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new three.MeshStandardMaterial({ color: "#BE123C", roughness: 0.82 }),
  );
  velvet.position.y = 0.41;
  g.add(velvet);
  const tipGeo = new three.ConeGeometry(0.052, 0.15, 7);
  const gemGeo = new three.OctahedronGeometry(0.036, 0);
  const gemMats = [
    new three.MeshStandardMaterial({ color: "#FB7185", emissive: "#FB7185", emissiveIntensity: 0.5, roughness: 0.15 }),
    new three.MeshStandardMaterial({ color: "#38BDF8", emissive: "#38BDF8", emissiveIntensity: 0.5, roughness: 0.15 }),
    new three.MeshStandardMaterial({ color: "#34D399", emissive: "#34D399", emissiveIntensity: 0.5, roughness: 0.15 }),
    new three.MeshStandardMaterial({ color: "#FB7185", emissive: "#FB7185", emissiveIntensity: 0.5, roughness: 0.15 }),
  ];
  for (let i = 0; i < 4; i += 1) {
    const a = (Math.PI * 2 * i) / 4;
    const tip = new three.Mesh(tipGeo, crownMat);
    tip.position.set(Math.cos(a) * 0.17, 0.49, Math.sin(a) * 0.17);
    g.add(tip);
    const gem = new three.Mesh(gemGeo, gemMats[i]!);
    gem.position.set(Math.cos(a) * 0.22, 0.39, Math.sin(a) * 0.22);
    g.add(gem);
  }
  return g;
}
