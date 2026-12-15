import type * as THREE from "three";
import type { ResolvedWorldAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";

/**
 * Builds sculpted face & eyewear details:
 * - Layered eyewear (Bilog, Kwadrado, Shades, Cyber Visor)
 * - Chin / jaw shapes (Mahaba Baba, Tabingi Kaliwa/Kanan, Panga)
 * - Eye styling accents (Antok/Puyat eyelids, Sparkle stars)
 * - Independent facial hair (Konting Balbas, Bigote, Goatee, Makapal)
 * - Face extras (Face Mask, Band-Aid, Rosy Cheeks) & Feminine lashes/lips
 */
export function buildAvatarFaceDetails(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
  skinMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new three.Group();

  // 1. Layered Eyewear
  if (style.eyewear !== "none") {
    if (style.eyewear === "visor") {
      const visorMat = new three.MeshStandardMaterial({
        color: "#0EA5E9",
        emissive: "#38BDF8",
        emissiveIntensity: 0.45,
        roughness: 0.15,
        metalness: 0.72,
      });
      const visor = new three.Mesh(
        new three.CylinderGeometry(0.335, 0.335, 0.11, 18, 1, true, -Math.PI * 0.28, Math.PI * 0.56),
        visorMat,
      );
      visor.position.set(0, 0.018, 0.015);
      g.add(visor);
    } else {
      const isShades = style.eyewear === "shades";
      const isSquare = style.eyewear === "square";
      const frameMat = new three.MeshStandardMaterial({
        color: isShades ? "#0F172A" : "#292524",
        metalness: 0.55,
        roughness: 0.25,
      });
      const lensMat = new three.MeshStandardMaterial({
        color: isShades ? "#020617" : "#E0F2FE",
        transparent: !isShades,
        opacity: isShades ? 1 : 0.24,
        roughness: 0.08,
        metalness: isShades ? 0.65 : 0.2,
      });
      const zFront = isShades ? 0.344 : 0.336;
      const armGeo = new three.BoxGeometry(0.015, 0.015, 0.27);
      if (isSquare) {
        // Hollow 4-bar rectangular rims so avatar eyes show clearly through square glasses!
        const horizBarGeo = new three.BoxGeometry(0.172, 0.019, 0.02);
        const vertBarGeo = new three.BoxGeometry(0.019, 0.124, 0.02);
        const lensGeo = new three.PlaneGeometry(0.138, 0.092);
        for (const gx of [-0.114, 0.114]) {
          for (const dy of [-0.053, 0.053]) {
            const bar = new three.Mesh(horizBarGeo, frameMat);
            bar.position.set(gx, 0.012 + dy, zFront);
            g.add(bar);
          }
          for (const dx of [-0.077, 0.077]) {
            const bar = new three.Mesh(vertBarGeo, frameMat);
            bar.position.set(gx + dx, 0.012, zFront);
            g.add(bar);
          }
          const lens = new three.Mesh(lensGeo, lensMat);
          lens.position.set(gx, 0.012, zFront - 0.002);
          g.add(lens);
          const arm = new three.Mesh(armGeo, frameMat);
          arm.position.set(gx < 0 ? -0.205 : 0.205, 0.024, 0.21);
          arm.rotation.y = gx < 0 ? -0.28 : 0.28;
          g.add(arm);
        }
      } else {
        const ringGeo = new three.TorusGeometry(0.088, 0.018, 7, 16);
        const glassGeo = new three.CircleGeometry(0.082, 14);
        for (const gx of [-0.112, 0.112]) {
          const ring = new three.Mesh(ringGeo, frameMat);
          ring.position.set(gx, 0.01, zFront);
          g.add(ring);
          const lens = new three.Mesh(glassGeo, lensMat);
          lens.position.set(gx, 0.01, zFront - 0.002);
          g.add(lens);
          const arm = new three.Mesh(armGeo, frameMat);
          arm.position.set(gx < 0 ? -0.205 : 0.205, 0.022, 0.21);
          arm.rotation.y = gx < 0 ? -0.28 : 0.28;
          g.add(arm);
        }
      }
      const bridge = new three.Mesh(new three.BoxGeometry(0.068, 0.02, 0.02), frameMat);
      bridge.position.set(0, 0.022, zFront);
      g.add(bridge);
    }
  }

  // 2. Eye Style Accents (Antok/Puyat drooping eyelids or Sparkle twin stars)
  if (style.eyeStyle === "sleepy") {
    const lidGeo = new three.BoxGeometry(0.095, 0.05, 0.042);
    for (const ex of [-0.112, 0.112]) {
      const lid = new three.Mesh(lidGeo, skinMat);
      lid.position.set(ex, 0.046, 0.315);
      lid.rotation.z = ex < 0 ? 0.08 : -0.08;
      g.add(lid);
    }
  } else if (style.eyeStyle === "sparkle") {
    const starMat = new three.MeshBasicMaterial({ color: "#FFFFFF" });
    const starGeo = new three.OctahedronGeometry(0.018, 0);
    for (const ex of [-0.112, 0.112]) {
      const star = new three.Mesh(starGeo, starMat);
      star.position.set(ex + (ex < 0 ? 0.018 : -0.018), -0.024, 0.336);
      g.add(star);
    }
  }

  // 3. Chin / Jaw Sculpting (Mahaba Baba, Tabingi Kaliwa/Kanan, Panga)
  if (style.chinStyle === "long") {
    const jaw = new three.Mesh(new three.CapsuleGeometry(0.092, 0.165, 8, 12), skinMat);
    jaw.scale.set(1.06, 1, 0.86);
    jaw.position.set(0, -0.24, 0.175);
    jaw.rotation.x = -0.24;
    g.add(jaw);
    const cleftCol = skinMat.color.clone().multiplyScalar(0.58);
    const cleft = new three.Mesh(
      new three.BoxGeometry(0.013, 0.048, 0.018),
      new three.MeshStandardMaterial({ color: cleftCol, roughness: 0.78 }),
    );
    cleft.position.set(0, -0.305, 0.264);
    g.add(cleft);
  } else if (style.chinStyle === "crooked-left" || style.chinStyle === "crooked-right") {
    const dir = style.chinStyle === "crooked-left" ? -1 : 1;
    const jaw = new three.Mesh(new three.SphereGeometry(0.135, 12, 10), skinMat);
    jaw.scale.set(1.18, 0.96, 0.92);
    jaw.position.set(dir * 0.115, -0.205, 0.175);
    jaw.rotation.z = dir * 0.38;
    g.add(jaw);
  } else if (style.chinStyle === "square") {
    // Sculpted chiseled Panga jaw using smooth rounded capsules (zero sharp Minecraft corners!)
    const jawBar = new three.Mesh(new three.CapsuleGeometry(0.086, 0.155, 8, 12), skinMat);
    jawBar.rotation.z = Math.PI * 0.5;
    jawBar.scale.set(1, 1, 0.92);
    jawBar.position.set(0, -0.192, 0.162);
    g.add(jawBar);
    const cornerGeo = new three.CapsuleGeometry(0.072, 0.085, 6, 10);
    for (const dir of [-1, 1]) {
      const cheekJaw = new three.Mesh(cornerGeo, skinMat);
      cheekJaw.position.set(dir * 0.125, -0.145, 0.135);
      cheekJaw.rotation.set(0.18, 0, dir * 0.24);
      g.add(cheekJaw);
    }
  }

  // 4. Gender Presentation Details (Babae lashes & lips)
  const chinOffX =
    style.chinStyle === "crooked-left"
      ? -0.035
      : style.chinStyle === "crooked-right"
        ? 0.035
        : 0;
  const chinRotZ =
    style.chinStyle === "crooked-left"
      ? 0.28
      : style.chinStyle === "crooked-right"
        ? -0.28
        : 0;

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
    if (style.faceExtra !== "mask") {
      const lips = new three.Mesh(
        new three.SphereGeometry(0.034, 8, 6),
        new three.MeshStandardMaterial({ color: "#F43F5E", roughness: 0.42 }),
      );
      lips.name = "avatar-fem-lips";
      lips.scale.set(1.32, 0.48, 0.38);
      lips.position.set(chinOffX, -0.102, 0.308);
      lips.rotation.z = chinRotZ;
      g.add(lips);
    }
  }

  // 5. Independent Facial Hair (Balbas / Bigote)
  if (style.facialHair !== "none" && style.faceExtra !== "mask") {
    const beardMat = new three.MeshStandardMaterial({
      color: style.hairColor,
      roughness: 0.85,
    });
    if (style.facialHair === "mustache" || style.facialHair === "full-beard") {
      for (const dir of [-1, 1]) {
        const stache = new three.Mesh(new three.CapsuleGeometry(0.022, 0.065, 5, 8), beardMat);
        stache.position.set(chinOffX + dir * 0.048, -0.066, 0.314);
        stache.rotation.z = dir * 1.24;
        g.add(stache);
      }
    }
    if (style.facialHair === "stubble") {
      const stubbleMat = new three.MeshStandardMaterial({
        color: style.hairColor,
        transparent: true,
        opacity: 0.42,
        roughness: 0.9,
      });
      const patch = new three.Mesh(
        new three.SphereGeometry(0.326, 16, 10, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.58, Math.PI * 0.28),
        stubbleMat,
      );
      patch.rotation.y = Math.PI * 0.5;
      patch.position.set(0, -0.015, 0.008);
      g.add(patch);
    } else if (style.facialHair === "goatee") {
      const goatee = new three.Mesh(new three.SphereGeometry(0.052, 8, 6), beardMat);
      if (style.chinStyle === "long") {
        goatee.scale.set(1.22, 0.65, 0.26);
        goatee.position.set(0, -0.205, 0.258);
      } else {
        goatee.scale.set(1.2, 0.65, 0.3);
        goatee.position.set(chinOffX * 1.9, -0.168, 0.285);
        goatee.rotation.z = chinRotZ;
      }
      g.add(goatee);
    } else if (style.facialHair === "full-beard") {
      // Lowered jaw-hugging beard + tapered sideburns so smile & mustache stay clean above it!
      const beard = new three.Mesh(
        new three.SphereGeometry(0.334, 16, 10, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.63, Math.PI * 0.28),
        beardMat,
      );
      beard.rotation.y = Math.PI * 0.5;
      beard.position.set(0, -0.038, 0.014);
      g.add(beard);
      const chinTuft = new three.Mesh(new three.SphereGeometry(0.115, 10, 8), beardMat);
      chinTuft.scale.set(1.18, 0.72, 0.65);
      chinTuft.position.set(chinOffX, -0.21, 0.215);
      g.add(chinTuft);
      const burnGeo = new three.CapsuleGeometry(0.032, 0.11, 5, 8);
      for (const dir of [-1, 1]) {
        const burn = new three.Mesh(burnGeo, beardMat);
        burn.position.set(dir * 0.275, -0.075, 0.115);
        burn.rotation.set(0.28, dir * 0.2, dir * -0.18);
        g.add(burn);
      }
    }
  }

  // 6. Face Extras (Face Mask, Nose Band-Aid, Rosy Cheeks)
  if (style.faceExtra === "mask") {
    const maskMat = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.72 });
    const strapMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.65 });
    const mask = new three.Mesh(
      new three.CylinderGeometry(0.332, 0.315, 0.16, 16, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
      maskMat,
    );
    mask.position.set(0, -0.105, 0.018);
    g.add(mask);
    for (const dir of [-1, 1]) {
      const strap = new three.Mesh(new three.BoxGeometry(0.012, 0.016, 0.19), strapMat);
      strap.position.set(dir * 0.286, -0.062, 0.088);
      strap.rotation.y = dir * -0.28;
      g.add(strap);
    }
  } else if (style.faceExtra === "bandaid") {
    const stripMat = new three.MeshStandardMaterial({ color: "#FDE68A", roughness: 0.78 });
    const padMat = new three.MeshStandardMaterial({ color: "#FFFBEB", roughness: 0.85 });
    const strip = new three.Mesh(new three.BoxGeometry(0.135, 0.038, 0.018), stripMat);
    strip.position.set(0, -0.018, 0.335);
    strip.rotation.z = -0.08;
    g.add(strip);
    const pad = new three.Mesh(new three.BoxGeometry(0.048, 0.032, 0.022), padMat);
    pad.position.set(0, -0.018, 0.336);
    pad.rotation.z = -0.08;
    g.add(pad);
  } else if (style.faceExtra === "blush-heavy") {
    const rosyMat = new three.MeshStandardMaterial({
      color: "#FB7185",
      transparent: true,
      opacity: 0.68,
      roughness: 0.9,
      depthWrite: false,
    });
    const dotGeo = new three.SphereGeometry(0.068, 9, 6);
    for (const cx of [-0.185, 0.185]) {
      const dot = new three.Mesh(dotGeo, rosyMat);
      dot.scale.set(1.25, 0.65, 0.14);
      dot.rotation.set(0.18, Math.sign(cx) * 0.58, 0, "YXZ");
      dot.position.set(cx, -0.056, 0.268);
      g.add(dot);
    }
  }

  return g;
}
