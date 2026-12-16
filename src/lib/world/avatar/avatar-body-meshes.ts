import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { ResolvedWorldAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";
import { softBox } from "@/lib/world/model-geometry";

/**
 * Generates a seamless, organically curved kyphotic torso geometry from the base
 * lathe mesh so "Yuko" (slouch) and "Kuba" (hunchback) curve through the spine
 * with zero detached sphere/circle artifacts!
 */
export function createCurvedTorsoGeometry(
  baseTorsoGeo: THREE.BufferGeometry,
  bend: number,
): THREE.BufferGeometry {
  const geo = baseTorsoGeo.clone();
  if (bend <= 0.001) return geo;

  const pos = geo.attributes.position;
  if (!pos) return geo;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (y + 0.24) / 0.48));
    const backMask = z < 0 ? Math.min(1, -z / 0.24) : 0;
    const frontMask = z > 0 ? Math.min(1, z / 0.24) : 0;
    const smoothBack = Math.pow(backMask, 1.25);

    // Broad, continuous C-curve forward spine lean (natural hunched stoop without pinching!)
    const spineForwardZ = bend * 0.105 * Math.pow(t, 1.65);
    // Wide, gentle rounded dorsal arc across the whole back (zero sharp peak or triangle!)
    const broadArc = Math.sin(Math.pow(t, 0.92) * Math.PI);
    const softDome = broadArc * broadArc * 0.45 + broadArc * 0.55;

    const hunchBackZ = -bend * 0.095 * softDome * smoothBack;
    const chestTuckZ = -bend * 0.025 * Math.sin(t * Math.PI) * frontMask;
    const dorsalRoundY = bend * 0.012 * softDome * smoothBack;
    const spineDropY = -bend * 0.022 * t * t;
    const backTaperX = x * (1 - bend * 0.04 * softDome * smoothBack);

    pos.setXYZ(
      i,
      backTaperX,
      y + dorsalRoundY + spineDropY,
      z + spineForwardZ + hunchBackZ + chestTuckZ,
    );
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds torso/outfit attachments (Skirt/Dress, Hoodie, OJT Polo, Barong,
 * Varsity Jacket, Hoops Jersey, Sando straps, plus Sling Bag / Dev Wings)
 * cleanly inside a replaceable body feature group.
 */
export function buildAvatarBodyFeatures(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
  shirtMat: THREE.MeshStandardMaterial,
  pantsMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new three.Group();
  const postureZ =
    style.posture === "hunchback" ? 0.088 : style.posture === "slouch" ? 0.034 : 0;
  const postureY =
    style.posture === "hunchback" ? -0.025 : style.posture === "slouch" ? -0.008 : 0;

  if (style.outfitStyle === "dress") {
    const skirt = new three.Mesh(
      new three.CylinderGeometry(0.275, 0.38, 0.27, 16),
      pantsMat,
    );
    skirt.name = "avatar-dress-skirt";
    skirt.position.set(0, 0.29, 0);
    g.add(skirt);
  } else if (style.outfitStyle === "polo") {
    const trimMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.8 });
    const ribMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.8 });
    const btnMat = new three.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.4 });
    // Sculpted ribbed knit polo collar band + double-layered spread lapels
    const collarRib = new three.Mesh(new three.TorusGeometry(0.186, 0.028, 8, 20), ribMat);
    collarRib.rotation.x = Math.PI * 0.5 + 0.08;
    collarRib.position.set(0, 0.832 + postureY, 0.008 + postureZ);
    g.add(collarRib);
    const lapelGeo = softBox(three, 0.1, 0.052, 0.032, 0.012);
    for (const dir of [-1, 1]) {
      const lapel = new three.Mesh(lapelGeo, trimMat);
      lapel.position.set(dir * 0.078, 0.808 + postureY, 0.175 + postureZ);
      lapel.rotation.set(0.24, dir * -0.34, dir * -0.26);
      g.add(lapel);
    }
    const placket = new three.Mesh(softBox(three, 0.05, 0.145, 0.024, 0.008), trimMat);
    placket.position.set(0, 0.728 + postureY, 0.222 + postureZ * 0.65);
    placket.rotation.x = -0.12;
    g.add(placket);
    for (const by of [0.76, 0.705]) {
      const b = new three.Mesh(new three.SphereGeometry(0.011, 6, 5), btnMat);
      b.position.set(0, by + postureY, 0.236 + postureZ * 0.65);
      g.add(b);
    }
  } else if (style.outfitStyle === "barong") {
    const embroMat = new three.MeshStandardMaterial({ color: "#FEF3C7", roughness: 0.56 });
    const goldMat = new three.MeshStandardMaterial({ color: "#F59E0B", roughness: 0.36, metalness: 0.3 });
    const collarBand = new three.Mesh(new three.CylinderGeometry(0.162, 0.184, 0.072, 20), embroMat);
    collarBand.position.set(0, 0.822 + postureY, postureZ);
    g.add(collarBand);
    // Curved chest embroidery panel conforming smoothly to the pear torso!
    const panel = new three.Mesh(
      new three.CylinderGeometry(0.236, 0.272, 0.28, 16, 1, true, -0.34, 0.68),
      embroMat,
    );
    panel.position.set(0, 0.635 + postureY * 0.5, postureZ * 0.4);
    g.add(panel);
    for (const by of [0.73, 0.655, 0.58]) {
      const btn = new three.Mesh(new three.SphereGeometry(0.013, 7, 6), goldMat);
      btn.position.set(0, by + postureY * 0.5, 0.258 + postureZ * 0.5);
      g.add(btn);
    }
  } else if (style.outfitStyle === "jacket") {
    const zipMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.3, metalness: 0.58 });
    const trimMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.68 });
    const zipper = new three.Mesh(new three.CapsuleGeometry(0.012, 0.38, 4, 8), zipMat);
    zipper.position.set(0, 0.58 + postureY * 0.5, 0.264 + postureZ * 0.42);
    zipper.rotation.x = -0.13;
    g.add(zipper);
    const standCollar = new three.Mesh(
      new three.TorusGeometry(0.19, 0.044, 8, 20),
      trimMat,
    );
    standCollar.rotation.x = Math.PI * 0.5;
    standCollar.position.set(0, 0.818 + postureY, postureZ);
    g.add(standCollar);
    const varsityHem = new three.Mesh(new three.TorusGeometry(0.282, 0.022, 6, 20), trimMat);
    varsityHem.rotation.x = Math.PI * 0.5;
    varsityHem.position.set(0, 0.382, 0);
    g.add(varsityHem);
  } else if (style.outfitStyle === "hoodie") {
    // Sculpted layered hood drape + ribbed crossover collar band + drawstrings w/ metal aglets
    const hood = new three.Mesh(new three.TorusGeometry(0.208, 0.066, 8, 18), shirtMat);
    hood.rotation.x = Math.PI * 0.46;
    hood.position.set(0, 0.824 + postureY, -0.078 + postureZ * 0.72);
    g.add(hood);
    const collarRib = new three.Mesh(new three.TorusGeometry(0.184, 0.026, 7, 18), shirtMat);
    collarRib.rotation.x = Math.PI * 0.5 + 0.14;
    collarRib.position.set(0, 0.812 + postureY, 0.028 + postureZ * 0.82);
    g.add(collarRib);
    const stringMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.8 });
    const agletMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.2, metalness: 0.75 });
    for (const sx of [-0.06, 0.06]) {
      const s = new three.Mesh(new three.CylinderGeometry(0.009, 0.009, 0.16, 6), stringMat);
      s.position.set(sx, 0.71 + postureY, 0.24 + postureZ * 0.6);
      const aglet = new three.Mesh(new three.CylinderGeometry(0.011, 0.011, 0.026, 6), agletMat);
      aglet.position.set(sx, 0.625 + postureY, 0.24 + postureZ * 0.6);
      g.add(s, aglet);
    }
  } else if (style.outfitStyle === "jersey") {
    const stripeMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.5 });
    const band = new three.Mesh(new three.CylinderGeometry(0.248, 0.272, 0.09, 16), stripeMat);
    band.position.set(0, 0.59, postureZ * 0.25);
    g.add(band);
  } else if (style.outfitStyle === "sando") {
    const trimMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.72 });
    const neckTrim = new three.Mesh(new three.TorusGeometry(0.175, 0.022, 6, 16), trimMat);
    neckTrim.rotation.x = Math.PI * 0.5 + 0.18;
    neckTrim.position.set(0, 0.805 + postureY, 0.03 + postureZ * 0.85);
    g.add(neckTrim);
  }

  // Back Gear Options (Contoured Sling Bag / Dev Wings; OJT Backpack uses rig's animated packGroupRef)
  if (style.backItem === "sling" && style.mobility !== "wheelchair") {
    const bagMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.64 });
    const strapMat = new three.MeshStandardMaterial({ color: "#38BDF8", roughness: 0.5 });
    const buckleMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.3, metalness: 0.65 });
    const sling = new three.Mesh(softBox(three, 0.23, 0.31, 0.115, 0.04), bagMat);
    sling.position.set(0.05, 0.58, -0.26 - (style.posture === "hunchback" ? 0.08 : 0));
    sling.rotation.z = -0.34;
    g.add(sling);
    const crossStrap = new three.Mesh(new three.TorusGeometry(0.278, 0.022, 6, 20), strapMat);
    crossStrap.position.set(0, 0.6, postureZ * 0.2);
    crossStrap.rotation.set(0.12, 0.2, 0.68);
    g.add(crossStrap);
    const buckle = new three.Mesh(softBox(three, 0.045, 0.055, 0.025, 0.008), buckleMat);
    buckle.position.set(-0.08, 0.66, 0.245 + postureZ * 0.3);
    buckle.rotation.z = 0.68;
    g.add(buckle);
  } else if (style.backItem === "wings" && style.mobility !== "wheelchair") {
    const wingMat = new three.MeshStandardMaterial({
      color: "#F8FAFC",
      emissive: "#E0F2FE",
      emissiveIntensity: 0.2,
      roughness: 0.45,
    });
    const featherGeo = new three.SphereGeometry(0.14, 10, 8);
    const backZ = -0.27 - (style.posture === "hunchback" ? 0.09 : 0);
    for (const dir of [-1, 1]) {
      const upper = new three.Mesh(featherGeo, wingMat);
      upper.scale.set(1.75, 0.85, 0.26);
      upper.position.set(dir * 0.28, 0.72, backZ);
      upper.rotation.set(0.15, dir * -0.45, dir * 0.42);
      g.add(upper);
      const lower = new three.Mesh(featherGeo, wingMat);
      lower.scale.set(1.35, 0.68, 0.22);
      lower.position.set(dir * 0.22, 0.56, backZ + 0.02);
      lower.rotation.set(0.15, dir * -0.4, dir * 0.18);
      g.add(lower);
    }
  }

  optimizeStaticSubtree(three, g, {
    liveMaterials: new Set<THREE.Material>([shirtMat, pantsMat]),
    keepRootDynamic: true,
    disposeReplaced: true,
  });
  return g;
}
