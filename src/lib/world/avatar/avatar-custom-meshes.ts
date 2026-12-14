import type * as THREE from "three";
import type { ResolvedWorldAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";
import { buildAvatarAccessory } from "@/lib/world/avatar-accessories";

export interface BuiltWheelchairRig {
  group: THREE.Group;
  leftWheel: THREE.Group;
  rightWheel: THREE.Group;
  leftCaster: THREE.Mesh;
  rightCaster: THREE.Mesh;
}

/**
 * Builds sculpted 3D hair meshes across 9 styles (including feminine long/ponytail/twin-buns/bob,
 * afro, spiky, buzz, and bald), tinted by the player's custom hairColor.
 */
export function buildAvatarHairGroup(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
): THREE.Group {
  const g = new three.Group();
  const coveredByHat = style.accessory === "beanie" || style.accessory === "sunhat";
  if (style.hairStyle === "bald" || (coveredByHat && style.hairStyle === "classic")) {
    return g;
  }

  const hairMat = new three.MeshStandardMaterial({
    color: style.hairColor,
    roughness: 0.62,
    metalness: 0.05,
  });
  const sheenMat = new three.MeshStandardMaterial({
    color: style.hairColor,
    emissive: style.hairColor,
    emissiveIntensity: 0.12,
    roughness: 0.36,
    metalness: 0.1,
  });

  if (style.hairStyle === "buzz") {
    const cap = new three.Mesh(
      new three.SphereGeometry(0.338, 16, 11, 0, Math.PI * 2, 0, Math.PI * 0.48),
      hairMat,
    );
    cap.position.set(0, 0.03, -0.015);
    cap.rotation.x = -0.25;
    g.add(cap);
    return g;
  }

  if (style.hairStyle === "afro") {
    const puff = new three.Mesh(new three.SphereGeometry(0.45, 16, 12), hairMat);
    puff.position.set(0, 0.14, -0.06);
    g.add(puff);
    for (const [ax, ay, az, r] of [
      [-0.28, 0.14, -0.02, 0.21],
      [0.28, 0.14, -0.02, 0.21],
      [0, 0.34, -0.05, 0.23],
      [-0.18, 0.28, 0.1, 0.16],
      [0.18, 0.28, 0.1, 0.16],
    ] as const) {
      const curl = new three.Mesh(new three.SphereGeometry(r, 10, 8), hairMat);
      curl.position.set(ax, ay, az);
      g.add(curl);
    }
    return g;
  }

  // Base hair dome for classic / long / ponytail / twin-buns / bob / spiky
  if (!coveredByHat) {
    const dome = new three.Mesh(
      new three.SphereGeometry(0.344, 18, 13, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat,
    );
    dome.position.set(0, 0.04, -0.028);
    dome.rotation.x = -0.32;
    g.add(dome);

    const sheen = new three.Mesh(
      new three.TorusGeometry(0.24, 0.028, 6, 16, Math.PI * 0.72),
      sheenMat,
    );
    sheen.position.set(0, 0.23, 0.03);
    sheen.rotation.set(-0.6, 0, Math.PI * 0.14);
    g.add(sheen);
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

  if (style.hairStyle === "spiky" && !coveredByHat) {
    const spikeGeo = new three.ConeGeometry(0.085, 0.26, 6);
    for (const [sx, sy, sz, rx, rz] of [
      [0, 0.38, 0.06, 0.28, 0],
      [-0.17, 0.34, 0.04, 0.2, 0.52],
      [0.17, 0.34, 0.04, 0.2, -0.52],
      [-0.12, 0.35, -0.14, -0.45, 0.35],
      [0.12, 0.35, -0.14, -0.45, -0.35],
    ] as const) {
      const sp = new three.Mesh(spikeGeo, hairMat);
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0, rz);
      g.add(sp);
    }
  } else if (style.hairStyle === "long") {
    const curtain = new three.Mesh(
      new three.CylinderGeometry(0.32, 0.37, 0.62, 14, 1, false, Math.PI * 0.55, Math.PI * 0.9),
      hairMat,
    );
    curtain.position.set(0, -0.18, -0.05);
    g.add(curtain);
    for (const sx of [-0.27, 0.27]) {
      const lock = new three.Mesh(new three.CapsuleGeometry(0.065, 0.44, 6, 8), hairMat);
      lock.position.set(sx, -0.1, 0.07);
      lock.rotation.z = sx < 0 ? 0.12 : -0.12;
      g.add(lock);
    }
  } else if (style.hairStyle === "bob") {
    const bobBack = new three.Mesh(
      new three.CylinderGeometry(0.33, 0.36, 0.32, 14, 1, false, Math.PI * 0.45, Math.PI * 1.1),
      hairMat,
    );
    bobBack.position.set(0, -0.06, -0.03);
    g.add(bobBack);
    for (const sx of [-0.29, 0.29]) {
      const cheekLock = new three.Mesh(new three.CapsuleGeometry(0.065, 0.2, 6, 8), hairMat);
      cheekLock.position.set(sx, -0.02, 0.09);
      cheekLock.rotation.z = sx < 0 ? -0.12 : 0.12;
      g.add(cheekLock);
    }
  } else if (style.hairStyle === "ponytail") {
    const tie = new three.Mesh(
      new three.TorusGeometry(0.065, 0.022, 6, 12),
      new three.MeshStandardMaterial({ color: "#F43F5E", roughness: 0.5 }),
    );
    tie.position.set(0, 0.14, -0.34);
    g.add(tie);
    const tail = new three.Mesh(new three.CapsuleGeometry(0.1, 0.36, 6, 10), hairMat);
    tail.position.set(0, -0.04, -0.42);
    tail.rotation.x = 0.28;
    g.add(tail);
  } else if (style.hairStyle === "twin-buns") {
    const bunGeo = new three.SphereGeometry(0.145, 12, 10);
    const ringMat = new three.MeshStandardMaterial({ color: "#FB7185", roughness: 0.5 });
    const ringGeo = new three.TorusGeometry(0.11, 0.02, 6, 12);
    for (const dir of [-1, 1]) {
      const bun = new three.Mesh(bunGeo, hairMat);
      bun.position.set(dir * 0.31, 0.24, -0.04);
      g.add(bun);
      const band = new three.Mesh(ringGeo, ringMat);
      band.position.set(dir * 0.28, 0.22, -0.04);
      band.rotation.y = Math.PI * 0.5;
      g.add(band);
    }
  } else {
    // Classic back hair + side locks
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
    for (const sx of [-0.28, 0.28]) {
      const lock = new three.Mesh(new three.CapsuleGeometry(0.052, 0.12, 5, 8), hairMat);
      lock.position.set(sx, 0.06, 0.09);
      lock.rotation.z = sx < 0 ? 0.16 : -0.16;
      g.add(lock);
    }
  }

  return g;
}

/**
 * Builds head feature customizations: chin shapes (Mahaba Baba / Tabingi Baba),
 * feminine eyelashes, masculine facial stubble, layered eyewear, and head accessory.
 */
export function buildAvatarHeadFeatures(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
  skinMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new three.Group();

  // 1. Hair + Hat Accessory (layered cleanly!)
  g.add(buildAvatarHairGroup(three, style));
  if (style.accessory !== "none") {
    const acc = buildAvatarAccessory(three, style.accessory, true);
    g.add(acc);
  }

  // 2. Layered Eyewear (separate from hat!)
  if (style.eyewear !== "none" && style.accessory !== "glasses") {
    const isShades = style.eyewear === "shades";
    const frameMat = new three.MeshStandardMaterial({
      color: isShades ? "#0F172A" : "#292524",
      metalness: 0.55,
      roughness: 0.25,
    });
    const lensMat = new three.MeshStandardMaterial({
      color: isShades ? "#020617" : "#E0F2FE",
      transparent: !isShades,
      opacity: isShades ? 0.94 : 0.3,
      roughness: 0.08,
      metalness: isShades ? 0.65 : 0.2,
    });
    const ringGeo = new three.TorusGeometry(0.088, 0.018, 7, 16);
    const glassGeo = new three.CircleGeometry(0.082, 14);
    for (const gx of [-0.112, 0.112]) {
      const ring = new three.Mesh(ringGeo, frameMat);
      ring.position.set(gx, 0.01, 0.322);
      g.add(ring);
      const lens = new three.Mesh(glassGeo, lensMat);
      lens.position.set(gx, 0.01, 0.32);
      g.add(lens);
    }
    const bridge = new three.Mesh(new three.BoxGeometry(0.068, 0.02, 0.02), frameMat);
    bridge.position.set(0, 0.02, 0.322);
    g.add(bridge);
  }

  // 3. Chin / Jaw Sculpting: Long Chin (Mahaba Baba) & Crooked Chin (Tabingi Baba)
  if (style.chinStyle === "long") {
    const jaw = new three.Mesh(new three.CapsuleGeometry(0.095, 0.18, 8, 12), skinMat);
    jaw.scale.set(1.05, 1, 0.88);
    jaw.position.set(0, -0.26, 0.19);
    jaw.rotation.x = -0.32;
    g.add(jaw);
    // Subtle cleft detail for unmistakable Gigachad / Mahaba Baba silhouette!
    const cleft = new three.Mesh(
      new three.BoxGeometry(0.014, 0.055, 0.02),
      new three.MeshStandardMaterial({ color: "#1E1B18", transparent: true, opacity: 0.22 }),
    );
    cleft.position.set(0, -0.33, 0.285);
    g.add(cleft);
  } else if (style.chinStyle === "crooked-left" || style.chinStyle === "crooked-right") {
    const dir = style.chinStyle === "crooked-left" ? -1 : 1;
    const jaw = new three.Mesh(new three.SphereGeometry(0.135, 12, 10), skinMat);
    jaw.scale.set(1.18, 0.96, 0.92);
    jaw.position.set(dir * 0.115, -0.205, 0.175);
    jaw.rotation.z = dir * 0.38;
    g.add(jaw);
  }

  // 4. Gender Presentation Details (Feminine winged lashes + lipstick / Masculine goatee)
  if (style.genderStyle === "feminine") {
    const lashMat = new three.MeshStandardMaterial({ color: "#1E1B18", roughness: 0.4 });
    const lashGeo = new three.BoxGeometry(0.055, 0.016, 0.018);
    for (const dir of [-1, 1]) {
      const lash1 = new three.Mesh(lashGeo, lashMat);
      lash1.position.set(dir * 0.165, 0.05, 0.302);
      lash1.rotation.z = dir * 0.42;
      g.add(lash1);
      const lash2 = new three.Mesh(lashGeo, lashMat);
      lash2.scale.set(0.75, 0.9, 1);
      lash2.position.set(dir * 0.172, 0.022, 0.298);
      lash2.rotation.z = dir * 0.16;
      g.add(lash2);
    }
    const lips = new three.Mesh(
      new three.SphereGeometry(0.036, 8, 6),
      new three.MeshStandardMaterial({ color: "#FB7185", roughness: 0.45 }),
    );
    lips.scale.set(1.35, 0.52, 0.42);
    lips.position.set(0, -0.102, 0.312);
    g.add(lips);
  } else if (style.genderStyle === "masculine") {
    const beardMat = new three.MeshStandardMaterial({ color: style.hairColor, roughness: 0.85 });
    const goatee = new three.Mesh(new three.SphereGeometry(0.055, 8, 6), beardMat);
    goatee.scale.set(1.25, 0.72, 0.45);
    goatee.position.set(0, -0.155, 0.295);
    g.add(goatee);
  }

  return g;
}

/**
 * Builds torso/outfit attachments (Kuba hunch silhouette, Skirt/Dress hem, Hoodie hood,
 * Polo collar, Jersey stripes) cleanly inside a replaceable body feature group.
 */
export function buildAvatarBodyFeatures(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
  shirtMat: THREE.MeshStandardMaterial,
  pantsMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new three.Group();

  // Kuba / Hunchback upper-back rounded silhouette
  if (style.posture === "hunchback") {
    const hunch = new three.Mesh(new three.SphereGeometry(0.24, 12, 10), shirtMat);
    hunch.scale.set(1.06, 0.92, 0.95);
    hunch.position.set(0, 0.76, -0.16);
    g.add(hunch);
  }

  // Skirt / Dress flare for Babae or Dress outfit
  if (style.outfitStyle === "dress") {
    const skirt = new three.Mesh(
      new three.CylinderGeometry(0.275, 0.38, 0.27, 16),
      pantsMat,
    );
    skirt.position.set(0, 0.29, 0);
    g.add(skirt);
  } else if (style.outfitStyle === "hoodie") {
    const hood = new three.Mesh(new three.TorusGeometry(0.22, 0.075, 8, 16), shirtMat);
    hood.rotation.x = Math.PI * 0.45;
    hood.position.set(0, 0.84, -0.11);
    g.add(hood);
    const stringMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.7 });
    for (const sx of [-0.06, 0.06]) {
      const s = new three.Mesh(new three.CylinderGeometry(0.009, 0.009, 0.16, 6), stringMat);
      s.position.set(sx, 0.71, 0.24);
      g.add(s);
    }
  } else if (style.outfitStyle === "jersey") {
    const stripeMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.5 });
    const band = new three.Mesh(new three.CylinderGeometry(0.248, 0.272, 0.09, 16), stripeMat);
    band.position.set(0, 0.59, 0);
    g.add(band);
  }

  return g;
}

/**
 * Builds an articulated 3D rolling wheelchair (frame, padded seat/backrest, armrests,
 * footrests, front casters, and spinning spoked rear drive wheels with chrome push-rims).
 */
export function buildWheelchairRig(three: typeof THREE): BuiltWheelchairRig {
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
  const accentMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.4 });

  // Seat cushion & upright backrest
  const seat = new three.Mesh(new three.BoxGeometry(0.56, 0.07, 0.5), seatMat);
  seat.position.set(0, 0.42, 0.02);
  group.add(seat);

  const back = new three.Mesh(new three.BoxGeometry(0.54, 0.48, 0.06), seatMat);
  back.position.set(0, 0.68, -0.22);
  back.rotation.x = -0.1;
  group.add(back);

  // Side frame rails, armrests, push handles & footrests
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

  // Spinning spoked large rear drive wheels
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

  // Small front caster wheels
  const casterGeo = new three.CylinderGeometry(0.085, 0.085, 0.038, 12);
  casterGeo.rotateZ(Math.PI * 0.5);
  const leftCaster = new three.Mesh(casterGeo, tireMat);
  leftCaster.position.set(-0.24, 0.085, 0.28);
  const rightCaster = new three.Mesh(casterGeo, tireMat);
  rightCaster.position.set(0.24, 0.085, 0.28);
  group.add(leftCaster, rightCaster);

  return { group, leftWheel, rightWheel, leftCaster, rightCaster };
}
