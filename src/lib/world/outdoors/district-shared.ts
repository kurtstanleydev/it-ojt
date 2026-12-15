import type * as THREE from "three";
import { makeCanvasTexture } from "@/lib/world/three-textures";

export interface DistrictMaterials {
  steelMat: THREE.MeshStandardMaterial;
  darkIronMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  deckWoodMat: THREE.MeshStandardMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  concreteMat: THREE.MeshLambertMaterial;
  tireMat: THREE.MeshLambertMaterial;
  glassMat: THREE.MeshStandardMaterial;
  hedgeMat: THREE.MeshLambertMaterial;
  jeepRedMat: THREE.MeshStandardMaterial;
  jeepBlueMat: THREE.MeshStandardMaterial;
  jeepGoldMat: THREE.MeshStandardMaterial;
}

export function createDistrictMaterials(three: typeof THREE): DistrictMaterials {
  return {
    steelMat: new three.MeshStandardMaterial({ color: "#334155", roughness: 0.45, metalness: 0.45 }),
    darkIronMat: new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.42, metalness: 0.5 }),
    chromeMat: new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.22, metalness: 0.78 }),
    woodMat: new three.MeshStandardMaterial({ color: "#A97449", roughness: 0.72 }),
    deckWoodMat: new three.MeshStandardMaterial({ color: "#B88456", roughness: 0.76 }),
    whiteMat: new three.MeshLambertMaterial({ color: "#FFFDF9" }),
    concreteMat: new three.MeshLambertMaterial({ color: "#CBD5E1" }),
    tireMat: new three.MeshLambertMaterial({ color: "#18181B" }),
    glassMat: new three.MeshStandardMaterial({
      color: "#38BDF8",
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.65,
    }),
    hedgeMat: new three.MeshLambertMaterial({ color: "#3F9B51" }),
    jeepRedMat: new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.35, metalness: 0.25 }),
    jeepBlueMat: new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.35, metalness: 0.22 }),
    jeepGoldMat: new three.MeshStandardMaterial({ color: "#FACC15", roughness: 0.32, metalness: 0.35 }),
  };
}

export function createMiniSignTexture(
  three: typeof THREE,
  title: string,
  subtitle: string,
  bg: string,
  accent: string,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 96);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 256, 10);
      ctx.fillRect(0, 86, 256, 10);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 26px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, 128, 40, 236);
      ctx.fillStyle = "#E2E8F0";
      ctx.font = "700 15px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(subtitle, 128, 68, 236);
    },
    { anisotropy },
  );
}
