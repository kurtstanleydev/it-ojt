import type * as THREE from "three";
import type { ResolvedWorldAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";

/**
 * Builds sculpted, organic 3D face & eyewear details (zero boxy face primitives!):
 * - Contoured eyewear (Bilog, rounded Kwadrado, Wayfarer Shades, Cyber Visor)
 * - Curved dome sleepy eyelids & twin-star sparkle accents
 * - Sculpted chin / jaw shapes (Mahaba Baba, Tabingi Kaliwa/Kanan, rounded Panga)
 * - Curved feminine lashes & cupid's-bow lips
 * - Natural jawline facial hair (Konting Balbas, Bigote, Goatee, contoured Makapal)
 * - Contoured 3D pleated KN95 Face Mask, curved Nose Band-Aid & Rosy Cheeks
 */
export function buildAvatarFaceDetails(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
  skinMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new three.Group();

  // 1. Sculpted Eyewear (curved rims, rounded corners, contoured ear temples)
  if (style.eyewear !== "none") {
    if (style.eyewear === "visor") {
      const visorMat = new three.MeshStandardMaterial({
        color: "#0EA5E9",
        emissive: "#38BDF8",
        emissiveIntensity: 0.42,
        roughness: 0.14,
        metalness: 0.72,
      });
      const trimMat = new three.MeshStandardMaterial({
        color: "#1E293B",
        roughness: 0.35,
        metalness: 0.6,
      });
      const visor = new three.Mesh(
        new three.CylinderGeometry(0.348, 0.346, 0.102, 22, 1, true, -Math.PI * 0.28, Math.PI * 0.56),
        visorMat,
      );
      visor.position.set(0, 0.022, 0.018);
      g.add(visor);
      const topRim = new three.Mesh(
        new three.TorusGeometry(0.35, 0.009, 6, 20, Math.PI * 0.56),
        trimMat,
      );
      topRim.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.22);
      topRim.position.set(0, 0.072, 0.018);
      g.add(topRim);
      const podGeo = new three.CylinderGeometry(0.04, 0.04, 0.028, 12);
      for (const dir of [-1, 1]) {
        const pod = new three.Mesh(podGeo, trimMat);
        pod.rotation.z = Math.PI * 0.5;
        pod.position.set(dir * 0.315, 0.016, 0.075);
        g.add(pod);
      }
    } else {
      const isShades = style.eyewear === "shades";
      const isSquare = style.eyewear === "square";
      const frameMat = new three.MeshStandardMaterial({
        color: isShades ? "#0F172A" : "#27272A",
        metalness: 0.58,
        roughness: 0.24,
      });
      const lensMat = new three.MeshStandardMaterial({
        color: isShades ? "#020617" : "#E0F2FE",
        transparent: !isShades,
        opacity: isShades ? 1 : 0.22,
        roughness: isShades ? 0.06 : 0.08,
        metalness: isShades ? 0.72 : 0.18,
      });
      const zFront = isShades ? 0.345 : 0.338;
      const templeGeo = new three.CapsuleGeometry(0.008, 0.22, 4, 8);
      templeGeo.rotateX(Math.PI * 0.5);

      if (isSquare) {
        // Sleek rounded-corner rectangular rims using capsules (zero sharp block corners!)
        const hBarGeo = new three.CapsuleGeometry(0.01, 0.142, 4, 8);
        hBarGeo.rotateZ(Math.PI * 0.5);
        const vBarGeo = new three.CapsuleGeometry(0.01, 0.094, 4, 8);
        const lensGeo = new three.PlaneGeometry(0.14, 0.092);
        for (const gx of [-0.114, 0.114]) {
          for (const dy of [-0.049, 0.049]) {
            const bar = new three.Mesh(hBarGeo, frameMat);
            bar.position.set(gx, 0.012 + dy, zFront);
            g.add(bar);
          }
          for (const dx of [-0.073, 0.073]) {
            const bar = new three.Mesh(vBarGeo, frameMat);
            bar.position.set(gx + dx, 0.012, zFront);
            g.add(bar);
          }
          const lens = new three.Mesh(lensGeo, lensMat);
          lens.position.set(gx, 0.012, zFront - 0.003);
          g.add(lens);
        }
      } else if (isShades) {
        // Sculpted Wayfarer shades with sleek metallic brow bar & dark glossy lenses
        const shadeGeo = new three.SphereGeometry(0.088, 16, 10);
        const rimGeo = new three.TorusGeometry(0.086, 0.014, 7, 18);
        for (const gx of [-0.114, 0.114]) {
          const rim = new three.Mesh(rimGeo, frameMat);
          rim.scale.set(1.08, 0.88, 0.72);
          rim.position.set(gx, 0.012, zFront);
          g.add(rim);
          const lens = new three.Mesh(shadeGeo, lensMat);
          lens.scale.set(1.04, 0.84, 0.14);
          lens.position.set(gx, 0.012, zFront - 0.001);
          g.add(lens);
        }
        const browBar = new three.Mesh(
          new three.CapsuleGeometry(0.01, 0.34, 4, 10).rotateZ(Math.PI * 0.5),
          frameMat,
        );
        browBar.position.set(0, 0.078, zFront + 0.003);
        g.add(browBar);
      } else {
        const ringGeo = new three.TorusGeometry(0.086, 0.013, 7, 20);
        const glassGeo = new three.CircleGeometry(0.081, 16);
        for (const gx of [-0.112, 0.112]) {
          const ring = new three.Mesh(ringGeo, frameMat);
          ring.position.set(gx, 0.01, zFront);
          g.add(ring);
          const lens = new three.Mesh(glassGeo, lensMat);
          lens.position.set(gx, 0.01, zFront - 0.002);
          g.add(lens);
        }
      }

      // Curved nose bridge + contoured temples hugging back to the ears
      const bridge = new three.Mesh(
        new three.TorusGeometry(0.032, 0.009, 5, 12, Math.PI),
        frameMat,
      );
      bridge.position.set(0, 0.014, zFront);
      g.add(bridge);
      for (const dir of [-1, 1]) {
        const arm = new three.Mesh(templeGeo, frameMat);
        arm.position.set(dir * 0.245, 0.022, 0.2);
        arm.rotation.y = dir * -0.44;
        g.add(arm);
      }
    }
  }

  // 2. Smooth Sculpted Eye Accents (curved dome sleepy eyelids — zero face blocks!)
  if (style.eyeStyle === "sleepy") {
    const lidGeo = new three.SphereGeometry(0.056, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.48);
    const lashLineGeo = new three.TorusGeometry(0.052, 0.0065, 5, 14, Math.PI);
    const lashMat = new three.MeshStandardMaterial({ color: "#1E1B18", roughness: 0.45 });
    for (const ex of [-0.112, 0.112]) {
      const lid = new three.Mesh(lidGeo, skinMat);
      lid.scale.set(0.92, 1.18, 0.72);
      lid.position.set(ex, 0.014, 0.305);
      lid.rotation.set(0.18, 0, ex < 0 ? 0.1 : -0.1);
      g.add(lid);
      const line = new three.Mesh(lashLineGeo, lashMat);
      line.scale.set(0.95, 0.28, 0.7);
      line.position.set(ex, 0.022, 0.336);
      line.rotation.z = Math.PI + (ex < 0 ? 0.1 : -0.1);
      g.add(line);
    }
  } else if (style.eyeStyle === "sparkle") {
    const starMat = new three.MeshBasicMaterial({ color: "#FFFFFF" });
    const starGeo = new three.OctahedronGeometry(0.016, 0);
    for (const ex of [-0.112, 0.112]) {
      const star = new three.Mesh(starGeo, starMat);
      star.position.set(ex + (ex < 0 ? 0.016 : -0.016), -0.022, 0.336);
      g.add(star);
    }
  }

  // 3. Organic Chin / Jaw Sculpting (Mahaba Baba, Tabingi Kaliwa/Kanan, rounded Panga)
  if (style.chinStyle === "long") {
    const jaw = new three.Mesh(new three.CapsuleGeometry(0.092, 0.16, 10, 14), skinMat);
    jaw.scale.set(1.06, 1, 0.86);
    jaw.position.set(0, -0.238, 0.175);
    jaw.rotation.x = -0.24;
    g.add(jaw);
    const cleftCol = skinMat.color.clone().multiplyScalar(0.62);
    const cleft = new three.Mesh(
      new three.CapsuleGeometry(0.0065, 0.036, 4, 6),
      new three.MeshStandardMaterial({ color: cleftCol, roughness: 0.76 }),
    );
    cleft.position.set(0, -0.302, 0.262);
    g.add(cleft);
  } else if (style.chinStyle === "crooked-left" || style.chinStyle === "crooked-right") {
    const dir = style.chinStyle === "crooked-left" ? -1 : 1;
    const jaw = new three.Mesh(new three.SphereGeometry(0.135, 14, 11), skinMat);
    jaw.scale.set(1.18, 0.96, 0.92);
    jaw.position.set(dir * 0.112, -0.205, 0.175);
    jaw.rotation.z = dir * 0.36;
    g.add(jaw);
  } else if (style.chinStyle === "square") {
    const jawBar = new three.Mesh(new three.CapsuleGeometry(0.086, 0.155, 10, 14), skinMat);
    jawBar.rotation.z = Math.PI * 0.5;
    jawBar.scale.set(1, 1, 0.92);
    jawBar.position.set(0, -0.192, 0.162);
    g.add(jawBar);
    const cornerGeo = new three.CapsuleGeometry(0.072, 0.085, 8, 12);
    for (const dir of [-1, 1]) {
      const cheekJaw = new three.Mesh(cornerGeo, skinMat);
      cheekJaw.position.set(dir * 0.125, -0.145, 0.135);
      cheekJaw.rotation.set(0.18, 0, dir * 0.24);
      g.add(cheekJaw);
    }
  }

  // 4. Feminine Curved Lashes & Sculpted Cupid's-Bow Lips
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
    const lashMat = new three.MeshStandardMaterial({ color: "#1E1B18", roughness: 0.42 });
    const archGeo = new three.TorusGeometry(0.052, 0.007, 5, 12, Math.PI * 0.72);
    const flickGeo = new three.CapsuleGeometry(0.0065, 0.034, 4, 6);
    for (const dir of [-1, 1]) {
      const arch = new three.Mesh(archGeo, lashMat);
      arch.position.set(dir * 0.112, 0.022, 0.312);
      arch.rotation.set(-0.15, dir * 0.24, dir < 0 ? 0.42 : 0.48);
      g.add(arch);
      const wing = new three.Mesh(flickGeo, lashMat);
      wing.position.set(dir * 0.164, 0.052, 0.298);
      wing.rotation.set(0, dir * 0.35, dir * -0.92);
      g.add(wing);
    }
    if (style.faceExtra !== "mask") {
      const lipMat = new three.MeshStandardMaterial({ color: "#F43F5E", roughness: 0.34 });
      const lips = new three.Mesh(new three.SphereGeometry(0.033, 10, 8), lipMat);
      lips.name = "avatar-fem-lips";
      lips.scale.set(1.36, 0.5, 0.36);
      lips.position.set(chinOffX, -0.102, 0.309);
      lips.rotation.z = chinRotZ;
      g.add(lips);
    }
  }

  // 5. Natural Contoured Facial Hair (zero flat horizontal bowl cut!)
  if (style.facialHair !== "none" && style.faceExtra !== "mask") {
    const beardMat = new three.MeshStandardMaterial({
      color: style.hairColor,
      roughness: 0.84,
    });
    if (style.facialHair === "mustache" || style.facialHair === "full-beard") {
      const stacheGeo = new three.CapsuleGeometry(0.019, 0.062, 6, 10);
      for (const dir of [-1, 1]) {
        const stache = new three.Mesh(stacheGeo, beardMat);
        stache.position.set(chinOffX + dir * 0.044, -0.062, 0.316);
        stache.rotation.set(0.08, dir * 0.2, dir * 1.28);
        g.add(stache);
      }
    }
    if (style.facialHair === "stubble") {
      const stubbleMat = new three.MeshStandardMaterial({
        color: style.hairColor,
        transparent: true,
        opacity: 0.36,
        roughness: 0.92,
      });
      const patch = new three.Mesh(
        new three.SphereGeometry(0.327, 18, 12, -Math.PI * 0.3, Math.PI * 0.6, Math.PI * 0.6, Math.PI * 0.26),
        stubbleMat,
      );
      patch.rotation.y = Math.PI * 0.5;
      patch.position.set(0, -0.016, 0.006);
      g.add(patch);
    } else if (style.facialHair === "goatee") {
      const goatee = new three.Mesh(new three.CapsuleGeometry(0.036, 0.046, 6, 10), beardMat);
      goatee.rotation.z = Math.PI * 0.5 + chinRotZ;
      if (style.chinStyle === "long") {
        goatee.scale.set(1.05, 0.95, 0.42);
        goatee.position.set(0, -0.215, 0.256);
      } else {
        goatee.scale.set(1.05, 0.85, 0.42);
        goatee.position.set(chinOffX * 1.8, -0.17, 0.282);
      }
      g.add(goatee);
      const soul = new three.Mesh(new three.SphereGeometry(0.02, 8, 6), beardMat);
      soul.scale.set(0.85, 1.15, 0.35);
      soul.position.set(chinOffX, -0.132, 0.304);
      g.add(soul);
    } else if (style.facialHair === "full-beard") {
      // Sculpted organic jawline beard built from contoured soft tufts (leaves mouth open!)
      const chinBase = new three.Mesh(new three.CapsuleGeometry(0.088, 0.135, 8, 12), beardMat);
      chinBase.rotation.z = Math.PI * 0.5;
      chinBase.scale.set(1.04, 1, 0.72);
      chinBase.position.set(chinOffX, -0.208, 0.195);
      g.add(chinBase);
      const jawTuftGeo = new three.SphereGeometry(0.088, 10, 8);
      for (const dir of [-1, 1]) {
        const j1 = new three.Mesh(jawTuftGeo, beardMat);
        j1.scale.set(0.95, 1.05, 0.88);
        j1.position.set(dir * 0.145, -0.175, 0.195);
        g.add(j1);
        const j2 = new three.Mesh(jawTuftGeo, beardMat);
        j2.scale.set(0.75, 1.05, 0.85);
        j2.position.set(dir * 0.228, -0.125, 0.145);
        g.add(j2);
        const burn = new three.Mesh(new three.CapsuleGeometry(0.032, 0.115, 6, 8), beardMat);
        burn.position.set(dir * 0.282, -0.055, 0.095);
        burn.rotation.set(0.24, dir * 0.18, dir * -0.16);
        g.add(burn);
      }
    }
  }

  // 6. Contoured Face Extras (3D Pleated KN95 Mask, Curved Band-Aid, Soft Rosy Cheeks)
  if (style.faceExtra === "mask") {
    const maskMat = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.76 });
    const trimMat = new three.MeshStandardMaterial({ color: "#334155", roughness: 0.68 });
    const strapMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.55 });
    // Contoured spherical-patch mask hugging nose bridge, cheeks & chin smoothly
    const shell = new three.Mesh(
      new three.SphereGeometry(0.34, 22, 14, -Math.PI * 0.26, Math.PI * 0.52, Math.PI * 0.52, Math.PI * 0.3),
      maskMat,
    );
    shell.rotation.y = Math.PI * 0.5;
    shell.position.set(0, -0.008, 0.01);
    g.add(shell);
    // Subtle nose-bridge peak & horizontal fabric pleat ribs conforming strictly to shell radius
    const noseBridge = new three.Mesh(
      new three.CapsuleGeometry(0.015, 0.06, 5, 8).rotateZ(Math.PI * 0.5),
      trimMat,
    );
    noseBridge.position.set(0, -0.025, 0.342);
    g.add(noseBridge);
    for (const [py, pr] of [[-0.076, 0.334], [-0.132, 0.314]] as const) {
      const pleat = new three.Mesh(
        new three.TorusGeometry(pr, 0.0055, 5, 18, Math.PI * 0.38),
        trimMat,
      );
      pleat.rotation.set(Math.PI * 0.5, 0, Math.PI * 0.31);
      pleat.position.set(0, py, 0.01);
      g.add(pleat);
    }
    // Curved elastic ear loops hugging back to each ear
    const loopGeo = new three.TorusGeometry(0.085, 0.0065, 5, 14, Math.PI * 0.92);
    for (const dir of [-1, 1]) {
      const loop = new three.Mesh(loopGeo, strapMat);
      loop.position.set(dir * 0.295, -0.052, 0.08);
      loop.rotation.set(0.15, dir * 1.25, 0);
      g.add(loop);
    }
  } else if (style.faceExtra === "bandaid") {
    const stripMat = new three.MeshStandardMaterial({ color: "#FDE68A", roughness: 0.78 });
    const padMat = new three.MeshStandardMaterial({ color: "#FFFBEB", roughness: 0.85 });
    // Soft curved nose-bridge plaster with rounded capsule profile hugging nose cleanly!
    const strip = new three.Mesh(
      new three.CapsuleGeometry(0.018, 0.11, 5, 10).rotateZ(Math.PI * 0.5 - 0.08),
      stripMat,
    );
    strip.scale.set(1, 1, 0.32);
    strip.position.set(0, -0.036, 0.346);
    g.add(strip);
    const pad = new three.Mesh(
      new three.CapsuleGeometry(0.014, 0.036, 4, 8).rotateZ(Math.PI * 0.5 - 0.08),
      padMat,
    );
    pad.scale.set(1, 1, 0.35);
    pad.position.set(0, -0.036, 0.349);
    g.add(pad);
  } else if (style.faceExtra === "blush-heavy") {
    const rosyMat = new three.MeshStandardMaterial({
      color: "#FB7185",
      transparent: true,
      opacity: 0.64,
      roughness: 0.9,
      depthWrite: false,
    });
    const dotGeo = new three.SphereGeometry(0.068, 12, 8);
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
