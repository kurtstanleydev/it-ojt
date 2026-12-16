import type * as THREE from "three";
import type {
  SavedWorldDeskLamp,
  SavedWorldDeskPet,
  SavedWorldDeskWallpaper,
} from "@/lib/preferences/constants";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import type { DeskSharedKit } from "@/lib/world/studio/desk-kit";

export function createDeskWallpaperTexture(
  three: typeof THREE,
  wallpaper: SavedWorldDeskWallpaper,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    80,
    (ctx) => {
      if (wallpaper === "terminal") {
        ctx.fillStyle = "#06120E";
        ctx.fillRect(0, 0, 128, 80);
        ctx.fillStyle = "#0D261D";
        ctx.fillRect(0, 0, 128, 10);
        ctx.fillStyle = "#34D399";
        for (let i = 0; i < 8; i += 1) {
          ctx.fillRect(8, 16 + i * 7.5, 18 + ((i * 23) % 68), 3);
        }
        ctx.fillStyle = "#6EE7B7";
        ctx.fillRect(8, 72, 8, 4);
        return;
      }
      if (wallpaper === "ocean") {
        const g = ctx.createLinearGradient(0, 0, 0, 80);
        g.addColorStop(0, "#0C4A6E");
        g.addColorStop(0.55, "#0284C7");
        g.addColorStop(1, "#38BDF8");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 80);
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(14, 14, 46, 22);
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.fillRect(18, 20, 32, 3);
        ctx.fillRect(18, 27, 22, 3);
        ctx.fillStyle = "#082F49";
        ctx.fillRect(0, 68, 128, 12);
        return;
      }
      if (wallpaper === "sunset") {
        const g = ctx.createLinearGradient(0, 0, 0, 80);
        g.addColorStop(0, "#431407");
        g.addColorStop(0.5, "#EA580C");
        g.addColorStop(1, "#FBBF24");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 80);
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.arc(64, 46, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#29121E";
        ctx.fillRect(0, 56, 128, 24);
        return;
      }
      if (wallpaper === "lofi") {
        const g = ctx.createLinearGradient(0, 0, 128, 80);
        g.addColorStop(0, "#1E1B4B");
        g.addColorStop(0.6, "#4C1D95");
        g.addColorStop(1, "#9D174D");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 80);
        ctx.fillStyle = "rgba(244, 114, 182, 0.32)";
        ctx.fillRect(12, 12, 62, 48);
        ctx.fillStyle = "#FBCFE8";
        ctx.fillRect(18, 20, 36, 4);
        ctx.fillStyle = "#A5B4FC";
        ctx.fillRect(18, 29, 44, 3);
        ctx.fillRect(18, 37, 28, 3);
        ctx.fillStyle = "#FDE047";
        ctx.beginPath();
        ctx.arc(102, 24, 9, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      // Default IDE code editor screen
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, 128, 80);
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 24, 80);
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(24, 0, 36, 6);
      const colors = ["#38BDF8", "#A7F3D0", "#FDE047", "#C084FC", "#94A3B8"] as const;
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = colors[i % colors.length]!;
        ctx.fillRect(30 + (i % 3) * 8, 14 + i * 7.5, 28 + ((i * 19) % 44), 3.5);
      }
    },
    { mipmaps: false },
  );
}

/**
 * Builds a single vertex-color-batched (1 draw call) sculpted desk companion positioned
 * at the left desk corner (`-1.06, 0.81, 0.24`) so every intern can personalize their desk.
 */
export function buildDeskCompanionProp(
  three: typeof THREE,
  kit: DeskSharedKit,
  pet: SavedWorldDeskPet,
): THREE.Group {
  const root = new three.Group();
  root.position.set(-1.06, 0.81, 0.24);
  if (pet === "none") return root;

  if (pet === "succulent") {
    const pot = new three.Mesh(kit.potGeo, kit.potMat);
    pot.position.y = 0.08;
    root.add(pot);
    for (const [lx, ly, lz, sc] of [
      [0, 0.22, 0, 1.0],
      [-0.08, 0.18, -0.04, 0.82],
      [0.08, 0.18, 0.04, 0.82],
      [0, 0.18, -0.08, 0.78],
    ] as const) {
      const lf = new three.Mesh(kit.leafGeo, lx === 0 ? kit.plantMat : kit.plantDarkMat);
      lf.scale.setScalar(sc);
      lf.position.set(lx, ly, lz);
      root.add(lf);
    }
  } else if (pet === "cactus") {
    const pot = new three.Mesh(kit.potGeo, kit.potMat);
    pot.position.y = 0.08;
    const stem = new three.Mesh(new three.CapsuleGeometry(0.065, 0.18, 5, 8), kit.plantDarkMat);
    stem.position.y = 0.24;
    const armL = new three.Mesh(new three.CapsuleGeometry(0.036, 0.08, 4, 7), kit.plantMat);
    armL.position.set(-0.085, 0.24, 0);
    armL.rotation.z = 0.52;
    const armR = new three.Mesh(new three.CapsuleGeometry(0.036, 0.07, 4, 7), kit.plantMat);
    armR.position.set(0.085, 0.27, 0);
    armR.rotation.z = -0.52;
    const bloom = new three.Mesh(new three.SphereGeometry(0.036, 7, 6), new three.MeshLambertMaterial({ color: "#FB7185" }));
    bloom.position.y = 0.39;
    root.add(pot, stem, armL, armR, bloom);
  } else if (pet === "cat-fig") {
    const whiteMat = new three.MeshLambertMaterial({ color: "#FFFDF7" });
    const collarMat = new three.MeshLambertMaterial({ color: "#EF4444" });
    const goldMat = new three.MeshLambertMaterial({ color: "#FACC15" });
    const darkMat = new three.MeshLambertMaterial({ color: "#1E293B" });
    const body = new three.Mesh(new three.CylinderGeometry(0.082, 0.102, 0.17, 10), whiteMat);
    body.position.y = 0.085;
    const head = new three.Mesh(new three.SphereGeometry(0.092, 10, 8), whiteMat);
    head.position.y = 0.22;
    const earGeo = new three.ConeGeometry(0.032, 0.065, 5);
    const earL = new three.Mesh(earGeo, whiteMat);
    earL.position.set(-0.056, 0.3, 0);
    earL.rotation.z = 0.24;
    const earR = new three.Mesh(earGeo, whiteMat);
    earR.position.set(0.056, 0.3, 0);
    earR.rotation.z = -0.24;
    const collar = new three.Mesh(new three.TorusGeometry(0.078, 0.015, 6, 12), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.155;
    const bell = new three.Mesh(new three.SphereGeometry(0.024, 7, 6), goldMat);
    bell.position.set(0, 0.145, 0.088);
    const paw = new three.Mesh(new three.CapsuleGeometry(0.024, 0.06, 4, 6), whiteMat);
    paw.position.set(0.085, 0.2, 0.04);
    paw.rotation.z = -0.35;
    for (const ex of [-0.032, 0.032]) {
      const eye = new three.Mesh(new three.SphereGeometry(0.014, 6, 5), darkMat);
      eye.position.set(ex, 0.23, 0.084);
      root.add(eye);
    }
    root.add(body, head, earL, earR, collar, bell, paw);
  } else if (pet === "duck") {
    const yellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
    const beakMat = new three.MeshLambertMaterial({ color: "#F97316" });
    const darkMat = new three.MeshLambertMaterial({ color: "#1E293B" });
    const body = new three.Mesh(new three.SphereGeometry(0.1, 10, 8), yellowMat);
    body.scale.set(1.05, 0.78, 1.25);
    body.position.y = 0.078;
    const head = new three.Mesh(new three.SphereGeometry(0.072, 10, 8), yellowMat);
    head.position.set(0, 0.185, 0.055);
    const beak = new three.Mesh(softBox(three, 0.065, 0.028, 0.058, 0.01), beakMat);
    beak.position.set(0, 0.172, 0.128);
    for (const ex of [-0.032, 0.032]) {
      const eye = new three.Mesh(new three.SphereGeometry(0.013, 6, 5), darkMat);
      eye.position.set(ex, 0.2, 0.112);
      root.add(eye);
    }
    root.add(body, head, beak);
  } else if (pet === "matcha" || pet === "coffee") {
    const isMatcha = pet === "matcha";
    const cupMat = new three.MeshLambertMaterial({ color: isMatcha ? "#65A30D" : "#78350F" });
    const foamMat = new three.MeshLambertMaterial({ color: isMatcha ? "#D9F99D" : "#FEF3C7" });
    const strawMat = new three.MeshLambertMaterial({ color: isMatcha ? "#15803D" : "#F8FAFC" });
    const cup = new three.Mesh(new three.CylinderGeometry(0.076, 0.058, 0.19, 10), cupMat);
    cup.position.y = 0.095;
    const lid = new three.Mesh(new three.SphereGeometry(0.075, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), foamMat);
    lid.position.y = 0.185;
    const straw = new three.Mesh(new three.CylinderGeometry(0.012, 0.012, 0.14, 6), strawMat);
    straw.position.set(0.015, 0.26, 0);
    straw.rotation.z = -0.14;
    root.add(cup, lid, straw);
  } else if (pet === "globe") {
    const baseMat = new three.MeshLambertMaterial({ color: "#B45309" });
    const seaMat = new three.MeshLambertMaterial({ color: "#0284C7" });
    const landMat = new three.MeshLambertMaterial({ color: "#22C55E" });
    const base = new three.Mesh(new three.CylinderGeometry(0.078, 0.092, 0.032, 10), baseMat);
    base.position.y = 0.016;
    const stem = new three.Mesh(new three.CylinderGeometry(0.016, 0.02, 0.1, 7), baseMat);
    stem.position.y = 0.075;
    const arc = new three.Mesh(new three.TorusGeometry(0.115, 0.012, 6, 14, Math.PI), baseMat);
    arc.position.y = 0.21;
    arc.rotation.z = -Math.PI * 0.5;
    const orb = new three.Mesh(new three.SphereGeometry(0.095, 12, 10), seaMat);
    orb.position.y = 0.21;
    const band = new three.Mesh(new three.SphereGeometry(0.098, 10, 8, 0, Math.PI * 0.9, 0.4, 1.3), landMat);
    band.position.y = 0.21;
    root.add(base, stem, arc, orb, band);
  }

  optimizeStaticSubtree(three, root, {
    mergeVertexColors: true,
    keepRootDynamic: true,
    freezeMatrices: false,
    disposeReplaced: false,
  });
  return root;
}

/**
 * Builds the user's chosen desk lighting fixture (`banker`, `neon-bar`, `orb`, or `none`)
 * while preserving live `kit.lampShadeMat` / `rgbMat` references for night-time glow.
 */
export function buildDeskLampProp(
  three: typeof THREE,
  kit: DeskSharedKit,
  lampStyle: SavedWorldDeskLamp,
  rgbMat: THREE.MeshBasicMaterial,
  tier: number,
): THREE.Group {
  const root = new three.Group();
  if (lampStyle === "none") return root;

  if (lampStyle === "banker") {
    const lBase = new three.Mesh(kit.lampBaseGeo, kit.legMat);
    lBase.position.set(-1.24, 0.825, -0.2);
    const lStem = new three.Mesh(kit.lampStemGeo, kit.steelMat);
    lStem.position.set(-1.26, 0.98, -0.23);
    lStem.rotation.z = -0.18;
    const lArm = new three.Mesh(kit.lampArmGeo, kit.steelMat);
    lArm.position.set(-1.18, 1.18, -0.16);
    lArm.rotation.z = -0.65;
    const lampShade = new three.Mesh(kit.lampShadeGeo, kit.lampShadeMat);
    lampShade.position.set(-1.1, 1.22, -0.12);
    lampShade.rotation.z = 0.25;
    root.add(lBase, lStem, lArm, lampShade);
  } else if (lampStyle === "neon-bar") {
    // Sleek overhead monitor lightbar + glowing RGB accent strip
    const barY = tier === 0 ? 1.32 : 1.64;
    const barZ = tier === 0 ? -0.18 : -0.26;
    const housing = new three.Mesh(softBox(three, 0.92, 0.048, 0.068, 0.015), kit.bezelMat);
    housing.position.set(0, barY, barZ);
    const glow = new three.Mesh(new three.BoxGeometry(0.84, 0.022, 0.036), rgbMat);
    glow.position.set(0, barY - 0.024, barZ + 0.014);
    const clip = new three.Mesh(new three.BoxGeometry(0.12, 0.08, 0.08), kit.steelMat);
    clip.position.set(0, barY - 0.04, barZ - 0.02);
    root.add(housing, glow, clip);
  } else if (lampStyle === "orb") {
    const base = new three.Mesh(new three.CylinderGeometry(0.11, 0.13, 0.055, 10), kit.clipBrassMat);
    base.position.set(-1.22, 0.835, -0.1);
    const orb = new three.Mesh(new three.SphereGeometry(0.135, 12, 10), kit.lampShadeMat);
    orb.position.set(-1.22, 1.0, -0.1);
    root.add(base, orb);
  }

  optimizeStaticSubtree(three, root, {
    liveMaterials: new Set<THREE.Material>([kit.lampShadeMat, rgbMat]),
    mergeVertexColors: true,
    keepRootDynamic: true,
    freezeMatrices: false,
    disposeReplaced: false,
  });
  return root;
}
