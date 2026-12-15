import type * as THREE from "three";
import type { ResolvedWorldAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";

/**
 * Builds sculpted 3D hair meshes across 12 hairstyles (Classic, Hati sa Gitna,
 * Mahaba, Nakapusod, Dalawang Pusod, Tirintas, Maikling Bob, Mullet, Afro,
 * Tutusok/Spiky, Semi-Kalbo, and Kalbo), tinted by hairColor.
 */
export function buildAvatarHairGroup(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
): THREE.Group {
  const g = new three.Group();
  const hatCoversCrown =
    style.accessory === "beanie" ||
    style.accessory === "sunhat" ||
    style.accessory === "cap" ||
    style.accessory === "bucket-hat";
  if (style.hairStyle === "bald" || (hatCoversCrown && style.hairStyle === "classic")) {
    return g;
  }

  const hairMat = new three.MeshStandardMaterial({
    color: style.hairColor,
    roughness: 0.49,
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
    const tucked =
      hatCoversCrown || style.accessory === "bandana";
    const s = tucked ? 0.82 : 1.0;
    // Frame the crown, sides, and back cleanly behind the forehead (front stays <= z=+0.21 so face/eyes are 100% clear!)
    const mainPuff = new three.Mesh(new three.SphereGeometry(0.355 * s, 16, 12), hairMat);
    mainPuff.scale.set(1.06, 0.96, 0.92);
    mainPuff.position.set(0, tucked ? 0.12 : 0.2, -0.13);
    g.add(mainPuff);
    for (const [ax, ay, az, r] of [
      [-0.31, tucked ? 0.07 : 0.14, -0.05, 0.185 * s],
      [0.31, tucked ? 0.07 : 0.14, -0.05, 0.185 * s],
      [-0.26, tucked ? -0.04 : -0.01, -0.14, 0.165 * s],
      [0.26, tucked ? -0.04 : -0.01, -0.14, 0.165 * s],
      [0, tucked ? 0.24 : 0.36, -0.08, 0.195 * s],
      [-0.19, tucked ? 0.22 : 0.32, 0.03, 0.155 * s],
      [0.19, tucked ? 0.22 : 0.32, 0.03, 0.155 * s],
      [0, tucked ? 0.23 : 0.31, 0.1, 0.145 * s],
      [0, tucked ? 0.06 : 0.1, -0.32, 0.19 * s],
    ] as const) {
      const curl = new three.Mesh(new three.SphereGeometry(r, 10, 8), hairMat);
      curl.position.set(ax, ay, az);
      g.add(curl);
    }
    return g;
  }

  if (!hatCoversCrown) {
    const dome = new three.Mesh(
      new three.SphereGeometry(0.344, 18, 13, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat,
    );
    dome.position.set(0, 0.04, -0.028);
    dome.rotation.x = -0.32;
    dome.scale.set(1.035, 1, 1.02);
    g.add(dome);
  }

  // Front bangs: sleek face-hugging center-parted curtains (/ \) for "curtains", swept fringe for others
  if (style.hairStyle === "curtains") {
    const lockGeo = new three.CapsuleGeometry(0.058, 0.165, 6, 10);
    for (const dir of [-1, 1]) {
      const sweep = new three.Mesh(lockGeo, hairMat);
      sweep.scale.set(0.95, 0.96, 0.55);
      sweep.position.set(dir * 0.125, 0.195, 0.215);
      sweep.rotation.set(-0.36, dir * 0.36, dir * 0.62);
      g.add(sweep);
      const temple = new three.Mesh(lockGeo, hairMat);
      temple.scale.set(0.76, 0.88, 0.58);
      temple.position.set(dir * 0.258, 0.068, 0.142);
      temple.rotation.set(-0.08, dir * 0.24, dir * 0.12);
      g.add(temple);
    }
  } else {
    const bangGeo = new three.SphereGeometry(0.095, 10, 8);
    for (const [x, y, z, length, tilt] of [
      [-0.201, 0.162, 0.18, 1.23, 0.83],
      [-0.068, 0.211, 0.235, 1.54, 0.41],
      [0.071, 0.195, 0.248, 1.25, 0.48],
      [0.199, 0.158, 0.185, 1.25, -0.92],
    ] as const) {
      const tuft = new three.Mesh(bangGeo, hairMat);
      tuft.scale.set(length, 0.75, 0.8);
      tuft.rotation.set(-0.44, x * 2.2, tilt, "YXZ");
      tuft.position.set(x, y, z);
      g.add(tuft);
    }
  }

  if (style.hairStyle === "spiky" && !hatCoversCrown) {
    // Sleek tapered anime-style swept tufts (smooth 8-sided tapered tips — neither blocky nor knobby!)
    const tuftGeo = new three.CylinderGeometry(0.01, 0.068, 0.22, 8);
    for (const [sx, sy, sz, rx, rz, scaleY] of [
      [0, 0.35, 0.08, 0.36, 0, 1.12],
      [-0.14, 0.33, 0.05, 0.26, 0.52, 1.04],
      [0.14, 0.33, 0.05, 0.26, -0.52, 1.04],
      [-0.22, 0.25, -0.02, 0.12, 0.82, 0.94],
      [0.22, 0.25, -0.02, 0.12, -0.82, 0.94],
      [-0.1, 0.33, -0.13, -0.48, 0.34, 1.02],
      [0.1, 0.33, -0.13, -0.48, -0.34, 1.02],
    ] as const) {
      const sp = new three.Mesh(tuftGeo, hairMat);
      sp.scale.set(1, scaleY, 0.84);
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0, rz);
      g.add(sp);
    }
  } else if (style.hairStyle === "long") {
    // Thick overlapping sculpted back hair locks (real 3D volume, zero paper-thin cylinder seams!)
    const backLockGeo = new three.CapsuleGeometry(0.115, 0.44, 6, 10);
    for (const [bx, bz, rz] of [
      [0, -0.25, 0],
      [-0.14, -0.22, 0.08],
      [0.14, -0.22, -0.08],
      [-0.24, -0.12, 0.12],
      [0.24, -0.12, -0.12],
    ] as const) {
      const bl = new three.Mesh(backLockGeo, hairMat);
      bl.position.set(bx, -0.16, bz);
      bl.rotation.z = rz;
      g.add(bl);
    }
    for (const sx of [-0.275, 0.275]) {
      const lock = new three.Mesh(new three.CapsuleGeometry(0.066, 0.42, 6, 10), hairMat);
      lock.position.set(sx, -0.1, 0.065);
      lock.rotation.z = sx < 0 ? 0.1 : -0.1;
      g.add(lock);
    }
  } else if (style.hairStyle === "mullet") {
    // Thick sculpted layered mullet back locks (zero paper-thin edges!)
    const backLockGeo = new three.CapsuleGeometry(0.1, 0.34, 6, 10);
    for (const [bx, bz, rx, rz] of [
      [0, -0.25, 0.18, 0],
      [-0.13, -0.22, 0.16, 0.14],
      [0.13, -0.22, 0.16, -0.14],
      [-0.22, -0.15, 0.1, 0.2],
      [0.22, -0.15, 0.1, -0.2],
    ] as const) {
      const bl = new three.Mesh(backLockGeo, hairMat);
      bl.position.set(bx, -0.14, bz);
      bl.rotation.set(rx, 0, rz);
      g.add(bl);
    }
  } else if (style.hairStyle === "braids") {
    const tieMat = new three.MeshStandardMaterial({ color: "#F43F5E", roughness: 0.5 });
    const beadGeo = new three.SphereGeometry(0.078, 9, 8);
    const tipGeo = new three.ConeGeometry(0.058, 0.12, 7);
    const tieGeo = new three.TorusGeometry(0.048, 0.016, 6, 10);
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        const b = new three.Mesh(beadGeo, hairMat);
        b.scale.set(0.95, 1.08, 0.9);
        b.position.set(dir * (0.29 + i * 0.015), 0.02 - i * 0.115, -0.05 + i * 0.028);
        g.add(b);
      }
      const tie = new three.Mesh(tieGeo, tieMat);
      tie.rotation.x = Math.PI * 0.5;
      tie.position.set(dir * 0.34, -0.38, 0.04);
      g.add(tie);
      const tip = new three.Mesh(tipGeo, hairMat);
      tip.rotation.x = Math.PI;
      tip.position.set(dir * 0.34, -0.45, 0.045);
      g.add(tip);
    }
  } else if (style.hairStyle === "bob") {
    const bobLockGeo = new three.CapsuleGeometry(0.11, 0.22, 6, 10);
    for (const [bx, bz, rz] of [
      [0, -0.24, 0],
      [-0.15, -0.21, 0.1],
      [0.15, -0.21, -0.1],
      [-0.26, -0.1, 0.14],
      [0.26, -0.1, -0.14],
    ] as const) {
      const bl = new three.Mesh(bobLockGeo, hairMat);
      bl.position.set(bx, -0.06, bz);
      bl.rotation.z = rz;
      g.add(bl);
    }
    for (const sx of [-0.29, 0.29]) {
      const cheekLock = new three.Mesh(new three.CapsuleGeometry(0.066, 0.2, 6, 10), hairMat);
      cheekLock.position.set(sx, -0.02, 0.085);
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
    const lowBuns = hatCoversCrown || style.accessory === "headphones";
    const bunGeo = new three.SphereGeometry(lowBuns ? 0.125 : 0.145, 12, 10);
    const ringMat = new three.MeshStandardMaterial({ color: "#FB7185", roughness: 0.5 });
    const ringGeo = new three.TorusGeometry(lowBuns ? 0.095 : 0.11, 0.02, 6, 12);
    for (const dir of [-1, 1]) {
      const bun = new three.Mesh(bunGeo, hairMat);
      bun.position.set(dir * (lowBuns ? 0.3 : 0.31), lowBuns ? 0.06 : 0.24, lowBuns ? -0.1 : -0.04);
      g.add(bun);
      const band = new three.Mesh(ringGeo, ringMat);
      band.position.set(dir * (lowBuns ? 0.27 : 0.28), lowBuns ? 0.05 : 0.22, lowBuns ? -0.1 : -0.04);
      band.rotation.y = Math.PI * 0.5;
      g.add(band);
    }
  } else {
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
