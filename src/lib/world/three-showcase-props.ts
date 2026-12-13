import type * as THREE from "three";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldShowcasePropId } from "@/lib/world/types";

export interface BuiltShowcaseProp {
  group: THREE.Group;
  sparkles: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Builds an ultra-charming handcrafted Animal Crossing 3D prop for the close-up
 * item showcase cutscene (zero idle memory — created on action & disposed after 2.7s!).
 */
export function buildShowcaseProp(
  three: typeof THREE,
  propId: WorldShowcasePropId,
  includeSparkles = true,
): BuiltShowcaseProp {
  const group = new three.Group();
  const item = new three.Group();
  group.add(item);

  const whiteMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const creamMat = new three.MeshLambertMaterial({ color: "#FFF8EC" });
  const redMat = new three.MeshLambertMaterial({ color: "#E11D2E" });
  const yellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const brownMat = new three.MeshLambertMaterial({ color: "#92400E" });
  const goldenMat = new three.MeshLambertMaterial({ color: "#D97706" });
  const crispyMat = new three.MeshLambertMaterial({ color: "#B45309" });
  const greenMat = new three.MeshLambertMaterial({ color: "#00704A" });
  const lettuceMat = new three.MeshLambertMaterial({ color: "#4ADE80" });
  const darkMat = new three.MeshLambertMaterial({ color: "#1E293B" });

  if (propId === "chicken-bucket") {
    // Iconic Red & White Jabili Chickenjoy Bucket with scalloped rim & crispy drumsticks!
    const bucket = new three.Mesh(new three.CylinderGeometry(0.24, 0.18, 0.34, 16), whiteMat);
    bucket.position.y = 0.17;
    item.add(bucket);
    const rim = new three.Mesh(new three.TorusGeometry(0.24, 0.02, 7, 18), whiteMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.34;
    item.add(rim);
    const band = new three.Mesh(new three.CylinderGeometry(0.246, 0.212, 0.14, 16), redMat);
    band.position.y = 0.2;
    item.add(band);
    const emblem = new three.Mesh(new three.CylinderGeometry(0.065, 0.065, 0.02, 12), yellowMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 0.2, 0.23);
    item.add(emblem);
    const drumGeo = new three.SphereGeometry(0.095, 10, 8);
    const boneGeo = new three.CylinderGeometry(0.022, 0.022, 0.12, 7);
    const boneTipGeo = new three.SphereGeometry(0.028, 6, 5);
    for (const [dx, dz, rot] of [
      [-0.085, 0.045, 0.32],
      [0.085, 0.05, -0.34],
      [0, -0.075, 0.16],
    ] as const) {
      const piece = new three.Mesh(drumGeo, crispyMat);
      piece.scale.set(1.18, 0.86, 0.92);
      piece.position.set(dx, 0.36, dz);
      item.add(piece);
      const bone = new three.Mesh(boneGeo, creamMat);
      bone.position.set(dx * 1.45, 0.44, dz);
      bone.rotation.z = rot;
      item.add(bone);
      const tip = new three.Mesh(boneTipGeo, creamMat);
      tip.position.set(dx * 1.65, 0.49, dz);
      item.add(tip);
    }
  } else if (propId === "spaghetti") {
    const bowl = new three.Mesh(new three.CylinderGeometry(0.27, 0.18, 0.14, 16), redMat);
    bowl.position.y = 0.08;
    item.add(bowl);
    const bowlRim = new three.Mesh(new three.TorusGeometry(0.265, 0.018, 7, 18), whiteMat);
    bowlRim.rotation.x = Math.PI / 2;
    bowlRim.position.y = 0.15;
    item.add(bowlRim);
    const pasta = new three.Mesh(new three.SphereGeometry(0.23, 12, 8), yellowMat);
    pasta.scale.set(1, 0.42, 1);
    pasta.position.y = 0.16;
    item.add(pasta);
    const sauce = new three.Mesh(new three.SphereGeometry(0.17, 10, 8), redMat);
    sauce.scale.set(1, 0.38, 1);
    sauce.position.y = 0.21;
    item.add(sauce);
    const hotdogMat = new three.MeshLambertMaterial({ color: "#FB7185" });
    for (const [hx, hz] of [
      [-0.08, 0.05],
      [0.08, 0.03],
      [0, -0.06],
      [-0.02, 0.09],
    ] as const) {
      const hotdog = new three.Mesh(new three.CylinderGeometry(0.034, 0.034, 0.024, 9), hotdogMat);
      hotdog.position.set(hx, 0.26, hz);
      item.add(hotdog);
    }
    // Shredded cheese flecks on top!
    for (let c = 0; c < 5; c += 1) {
      const ch = new three.Mesh(new three.BoxGeometry(0.06, 0.012, 0.014), creamMat);
      ch.position.set((c - 2) * 0.04, 0.28, (c % 2 === 0 ? 1 : -1) * 0.035);
      ch.rotation.y = c * 0.7;
      item.add(ch);
    }
  } else if (propId === "pie") {
    const sleeve = new three.Mesh(new three.BoxGeometry(0.23, 0.24, 0.095), redMat);
    sleeve.position.y = 0.13;
    item.add(sleeve);
    const band = new three.Mesh(new three.BoxGeometry(0.236, 0.06, 0.1), yellowMat);
    band.position.y = 0.14;
    item.add(band);
    const crust = new three.Mesh(new three.BoxGeometry(0.195, 0.17, 0.075), goldenMat);
    crust.position.y = 0.29;
    item.add(crust);
    const topRidge = new three.Mesh(new three.CylinderGeometry(0.038, 0.038, 0.195, 8), crispyMat);
    topRidge.rotation.z = Math.PI / 2;
    topRidge.position.y = 0.375;
    item.add(topRidge);
  } else if (propId === "burger") {
    const botBun = new three.Mesh(new three.CylinderGeometry(0.2, 0.19, 0.068, 16), goldenMat);
    botBun.position.y = 0.05;
    item.add(botBun);
    const patty = new three.Mesh(new three.CylinderGeometry(0.212, 0.212, 0.072, 16), brownMat);
    patty.position.y = 0.12;
    item.add(patty);
    const cheese = new three.Mesh(new three.BoxGeometry(0.32, 0.022, 0.32), yellowMat);
    cheese.position.y = 0.165;
    cheese.rotation.y = 0.35;
    item.add(cheese);
    const lettuce = new three.Mesh(new three.TorusGeometry(0.17, 0.03, 6, 12), lettuceMat);
    lettuce.rotation.x = Math.PI / 2;
    lettuce.position.y = 0.185;
    item.add(lettuce);
    const tomato = new three.Mesh(new three.CylinderGeometry(0.16, 0.16, 0.025, 12), redMat);
    tomato.position.y = 0.205;
    item.add(tomato);
    const topBun = new three.Mesh(
      new three.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      goldenMat,
    );
    topBun.position.y = 0.21;
    item.add(topBun);
    // Sesame seeds!
    const seedGeo = new three.SphereGeometry(0.015, 5, 5);
    for (const [sx, sy, sz] of [
      [-0.07, 0.38, 0.07],
      [0.08, 0.37, 0.06],
      [0, 0.4, -0.05],
      [-0.09, 0.35, -0.07],
      [0.06, 0.36, -0.08],
    ] as const) {
      const seed = new three.Mesh(seedGeo, creamMat);
      seed.scale.set(1.4, 0.6, 0.8);
      seed.position.set(sx, sy, sz);
      item.add(seed);
    }
  } else if (propId === "coke-float") {
    // Iconic Jabili Coke Float: fizzing cola cup + vanilla soft-serve swirl + chocolate fudge + red straw!
    const colaMat = new three.MeshLambertMaterial({ color: "#3B170B" });
    const cup = new three.Mesh(new three.CylinderGeometry(0.155, 0.11, 0.34, 16), colaMat);
    cup.position.y = 0.18;
    item.add(cup);
    const band = new three.Mesh(new three.CylinderGeometry(0.15, 0.132, 0.11, 16), redMat);
    band.position.y = 0.19;
    item.add(band);
    const domeRim = new three.Mesh(new three.TorusGeometry(0.156, 0.016, 7, 16), whiteMat);
    domeRim.rotation.x = Math.PI / 2;
    domeRim.position.y = 0.35;
    item.add(domeRim);
    const swirlBase = new three.Mesh(new three.SphereGeometry(0.13, 12, 8), creamMat);
    swirlBase.scale.set(1, 0.72, 1);
    swirlBase.position.y = 0.38;
    item.add(swirlBase);
    const swirlTop = new three.Mesh(new three.ConeGeometry(0.088, 0.13, 10), creamMat);
    swirlTop.position.y = 0.48;
    item.add(swirlTop);
    const fudge = new three.Mesh(new three.SphereGeometry(0.055, 8, 6), brownMat);
    fudge.scale.set(1.3, 0.4, 1.3);
    fudge.position.y = 0.42;
    item.add(fudge);
    const straw = new three.Mesh(new three.CylinderGeometry(0.017, 0.017, 0.28, 7), redMat);
    straw.position.set(0.06, 0.48, 0);
    straw.rotation.z = -0.18;
    item.add(straw);
  } else if (propId === "iced-coffee" || propId === "matcha-frappe") {
    const drinkMat = new three.MeshLambertMaterial({
      color: propId === "matcha-frappe" ? "#65A30D" : "#B47B49",
    });
    const cup = new three.Mesh(new three.CylinderGeometry(0.155, 0.112, 0.34, 16), drinkMat);
    cup.position.y = 0.18;
    item.add(cup);
    const sleeve = new three.Mesh(
      new three.CylinderGeometry(0.148, 0.132, 0.12, 16),
      new three.MeshLambertMaterial({ color: "#D6B28D" }),
    );
    sleeve.position.y = 0.19;
    item.add(sleeve);
    const lidRim = new three.Mesh(new three.TorusGeometry(0.156, 0.018, 7, 16), whiteMat);
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.y = 0.35;
    item.add(lidRim);
    const foam = new three.Mesh(
      new three.SphereGeometry(0.152, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5),
      creamMat,
    );
    foam.position.y = 0.345;
    item.add(foam);
    if (propId === "matcha-frappe") {
      const swirl = new three.Mesh(new three.ConeGeometry(0.085, 0.12, 10), whiteMat);
      swirl.position.y = 0.49;
      item.add(swirl);
    }
    const logoDot = new three.Mesh(new three.CylinderGeometry(0.056, 0.056, 0.02, 14), greenMat);
    logoDot.rotation.x = Math.PI / 2;
    logoDot.position.set(0, 0.2, 0.145);
    item.add(logoDot);
    const straw = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.26, 7), greenMat);
    straw.position.set(0.035, 0.5, 0);
    straw.rotation.z = -0.14;
    item.add(straw);
  } else if (propId === "espresso") {
    const saucer = new three.Mesh(new three.CylinderGeometry(0.22, 0.16, 0.032, 16), whiteMat);
    saucer.position.y = 0.02;
    item.add(saucer);
    const mugMat = new three.MeshLambertMaterial({ color: "#E26D5C" });
    const mug = new three.Mesh(new three.CylinderGeometry(0.145, 0.12, 0.23, 16), mugMat);
    mug.position.y = 0.15;
    item.add(mug);
    const handle = new three.Mesh(new three.TorusGeometry(0.068, 0.022, 7, 12, Math.PI), mugMat);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.135, 0.16, 0);
    item.add(handle);
    const crema = new three.Mesh(new three.CylinderGeometry(0.128, 0.128, 0.03, 14), brownMat);
    crema.position.y = 0.26;
    item.add(crema);
    const latteArt = new three.Mesh(new three.SphereGeometry(0.045, 7, 6), creamMat);
    latteArt.scale.set(1.2, 0.3, 0.9);
    latteArt.position.y = 0.278;
    item.add(latteArt);
  } else if (propId === "busog-meal") {
    const tray = new three.Mesh(new three.BoxGeometry(0.38, 0.12, 0.29), darkMat);
    tray.position.y = 0.07;
    item.add(tray);
    const rice = new three.Mesh(new three.SphereGeometry(0.135, 11, 8), whiteMat);
    rice.scale.set(1.1, 0.55, 0.92);
    rice.position.set(-0.08, 0.145, 0);
    item.add(rice);
    const sisig = new three.Mesh(new three.SphereGeometry(0.125, 11, 8), brownMat);
    sisig.scale.set(1.0, 0.52, 0.92);
    sisig.position.set(0.09, 0.145, 0);
    item.add(sisig);
    const eggWhite = new three.Mesh(new three.CylinderGeometry(0.075, 0.075, 0.018, 10), whiteMat);
    eggWhite.position.set(0.09, 0.195, 0);
    item.add(eggWhite);
    const yolk = new three.Mesh(new three.SphereGeometry(0.042, 8, 6), yellowMat);
    yolk.position.set(0.09, 0.215, 0);
    item.add(yolk);
  } else if (propId === "siopao") {
    const paper = new three.Mesh(new three.BoxGeometry(0.28, 0.015, 0.28), creamMat);
    paper.position.y = 0.02;
    item.add(paper);
    const bun = new three.Mesh(new three.SphereGeometry(0.215, 16, 12), whiteMat);
    bun.scale.set(1.06, 0.84, 1.06);
    bun.position.y = 0.175;
    item.add(bun);
    const stamp = new three.Mesh(new three.CylinderGeometry(0.048, 0.048, 0.022, 12), redMat);
    stamp.position.y = 0.35;
    item.add(stamp);
  } else if (propId === "big-gulp") {
    const cup = new three.Mesh(
      new three.CylinderGeometry(0.165, 0.112, 0.42, 16),
      new three.MeshLambertMaterial({ color: "#0EA5E9" }),
    );
    cup.position.y = 0.22;
    item.add(cup);
    const stripe = new three.Mesh(new three.CylinderGeometry(0.155, 0.134, 0.1, 16), redMat);
    stripe.position.y = 0.26;
    item.add(stripe);
    const stripe2 = new three.Mesh(
      new three.CylinderGeometry(0.142, 0.128, 0.055, 16),
      new three.MeshLambertMaterial({ color: "#F97316" }),
    );
    stripe2.position.y = 0.18;
    item.add(stripe2);
    const lid = new three.Mesh(new three.CylinderGeometry(0.175, 0.175, 0.042, 16), whiteMat);
    lid.position.y = 0.44;
    item.add(lid);
    const straw = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.24, 7), redMat);
    straw.position.set(0, 0.55, 0);
    item.add(straw);
  } else if (propId === "slurpee") {
    // Iconic Domed-Lid Layered Blue-Raspberry & Cherry Slurpee Cup with Spoon-Straw!
    const cyanMat = new three.MeshLambertMaterial({ color: "#38BDF8" });
    const cupBot = new three.Mesh(new three.CylinderGeometry(0.14, 0.105, 0.18, 16), cyanMat);
    cupBot.position.y = 0.1;
    item.add(cupBot);
    const cupTop = new three.Mesh(new three.CylinderGeometry(0.16, 0.14, 0.16, 16), redMat);
    cupTop.position.y = 0.27;
    item.add(cupTop);
    const dome = new three.Mesh(
      new three.SphereGeometry(0.162, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new three.MeshBasicMaterial({ color: "#E0F2FE", transparent: true, opacity: 0.65 }),
    );
    dome.position.y = 0.35;
    item.add(dome);
    const slush = new three.Mesh(new three.ConeGeometry(0.125, 0.14, 12), cyanMat);
    slush.position.y = 0.42;
    item.add(slush);
    const straw = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.3, 7), redMat);
    straw.position.set(0.03, 0.54, 0);
    straw.rotation.z = -0.14;
    item.add(straw);
  } else if (propId === "hotdog") {
    // Classic Seven Evelyn Big Bite Jumbo Hotdog in Toasted Bun with Mustard Zigzag!
    const bun = new three.Mesh(new three.CapsuleGeometry(0.085, 0.28, 7, 12), goldenMat);
    bun.rotation.z = Math.PI / 2;
    bun.position.y = 0.14;
    item.add(bun);
    const dog = new three.Mesh(new three.CapsuleGeometry(0.056, 0.34, 7, 12), redMat);
    dog.rotation.z = Math.PI / 2;
    dog.position.set(0, 0.185, 0);
    item.add(dog);
    for (let m = -2; m <= 2; m += 1) {
      const drop = new three.Mesh(new three.BoxGeometry(0.045, 0.02, 0.06), yellowMat);
      drop.position.set(m * 0.062, 0.24, m % 2 === 0 ? 0.015 : -0.015);
      drop.rotation.y = m % 2 === 0 ? 0.4 : -0.4;
      item.add(drop);
    }
  } else if (propId === "dumbbell") {
    const chromeMat = new three.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.72,
      roughness: 0.24,
    });
    const bar = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.66, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.16;
    item.add(bar);
    const orangeMat = new three.MeshLambertMaterial({ color: "#F97316" });
    const hexPlateGeo = new three.CylinderGeometry(0.15, 0.15, 0.062, 6);
    const collarGeo = new three.CylinderGeometry(0.056, 0.056, 0.04, 10);
    for (const dir of [-1, 1]) {
      const col = new three.Mesh(collarGeo, chromeMat);
      col.rotation.z = Math.PI / 2;
      col.position.set(dir * 0.15, 0.16, 0);
      item.add(col);
      const p1 = new three.Mesh(hexPlateGeo, darkMat);
      p1.rotation.z = Math.PI / 2;
      p1.position.set(dir * 0.21, 0.16, 0);
      item.add(p1);
      const p2 = new three.Mesh(hexPlateGeo, orangeMat);
      p2.rotation.z = Math.PI / 2;
      p2.scale.setScalar(0.8);
      p2.position.set(dir * 0.28, 0.16, 0);
      item.add(p2);
    }
  } else if (propId === "protein-shake") {
    const orangeMat = new three.MeshLambertMaterial({ color: "#F97316" });
    const shaker = new three.Mesh(new three.CylinderGeometry(0.145, 0.12, 0.38, 14), darkMat);
    shaker.position.y = 0.2;
    item.add(shaker);
    const stripe = new three.Mesh(new three.CylinderGeometry(0.138, 0.13, 0.08, 14), orangeMat);
    stripe.position.y = 0.22;
    item.add(stripe);
    const cap = new three.Mesh(new three.CylinderGeometry(0.15, 0.15, 0.08, 14), orangeMat);
    cap.position.y = 0.42;
    item.add(cap);
    const spout = new three.Mesh(new three.BoxGeometry(0.06, 0.06, 0.08), darkMat);
    spout.position.set(0.05, 0.47, 0);
    item.add(spout);
  } else if (propId === "marshmallow") {
    const stick = new three.Mesh(new three.CylinderGeometry(0.015, 0.02, 0.56, 7), brownMat);
    stick.position.y = 0.18;
    item.add(stick);
    const mallow = new three.Mesh(new three.CylinderGeometry(0.098, 0.098, 0.145, 14), creamMat);
    mallow.position.y = 0.45;
    item.add(mallow);
    const toast = new three.Mesh(new three.CylinderGeometry(0.1, 0.1, 0.05, 14), goldenMat);
    toast.position.y = 0.48;
    item.add(toast);
  } else {
    const goldMat = new three.MeshStandardMaterial({
      color: "#FACC15",
      emissive: "#EAB308",
      emissiveIntensity: 0.48,
      metalness: 0.78,
      roughness: 0.18,
    });
    const coin = new three.Mesh(new three.CylinderGeometry(0.22, 0.22, 0.05, 22), goldMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 0.22;
    item.add(coin);
    const rim = new three.Mesh(new three.TorusGeometry(0.21, 0.022, 7, 22), goldMat);
    rim.position.y = 0.22;
    item.add(rim);
  }

  // 8 Golden Animal Crossing Star Sparkles (skipped when placing food on dining tables!)
  const sparkles: THREE.Mesh[] = [];
  if (includeSparkles) {
    const starGeo = new three.OctahedronGeometry(0.058, 0);
    const starMat = new three.MeshBasicMaterial({ color: "#FEF08A" });
    for (let i = 0; i < 8; i += 1) {
      const star = new three.Mesh(starGeo, starMat);
      group.add(star);
      sparkles.push(star);
    }
  }

  return {
    group,
    sparkles,
    dispose: () => disposeObject3DTree(three, group),
  };
}
