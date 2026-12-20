import type * as THREE from "three";
import {
  createCanopyLeafTexture,
  createConcretePadBumpTexture,
  createConcretePaverPadTexture,
  createDeskWoodGrainTexture,
  createWoodPlankBumpTexture,
  makeCanvasTexture,
} from "@/lib/world/three-textures";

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

export function createDistrictMaterials(
  three: typeof THREE,
  anisotropy = 4,
): DistrictMaterials {
  const woodTex = createDeskWoodGrainTexture(three, anisotropy);
  const woodBump = createWoodPlankBumpTexture(three, anisotropy);
  const concreteTex = createConcretePaverPadTexture(three, anisotropy);
  const concreteBump = createConcretePadBumpTexture(three, anisotropy);
  const hedgeTex = createCanopyLeafTexture(three, anisotropy);

  return {
    steelMat: new three.MeshStandardMaterial({ color: "#334155", roughness: 0.4, metalness: 0.52 }),
    darkIronMat: new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.38, metalness: 0.55 }),
    chromeMat: new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.18, metalness: 0.84 }),
    woodMat: new three.MeshStandardMaterial({
      color: "#C49164",
      map: woodTex,
      bumpMap: woodBump,
      bumpScale: 0.025,
      roughness: 0.72,
    }),
    deckWoodMat: new three.MeshStandardMaterial({
      color: "#CFA072",
      map: woodTex,
      bumpMap: woodBump,
      bumpScale: 0.03,
      roughness: 0.76,
    }),
    whiteMat: new three.MeshLambertMaterial({ color: "#FFFDF9" }),
    concreteMat: new three.MeshStandardMaterial({
      color: "#D6DEE8",
      map: concreteTex,
      bumpMap: concreteBump,
      bumpScale: 0.02,
      roughness: 0.88,
      metalness: 0.02,
    }) as unknown as THREE.MeshLambertMaterial,
    tireMat: new three.MeshLambertMaterial({ color: "#18181B" }),
    glassMat: new three.MeshStandardMaterial({
      color: "#38BDF8",
      roughness: 0.12,
      metalness: 0.3,
      transparent: true,
      opacity: 0.65,
    }),
    hedgeMat: new three.MeshLambertMaterial({ color: "#52B060", map: hedgeTex }),
    jeepRedMat: new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.3, metalness: 0.28 }),
    jeepBlueMat: new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.3, metalness: 0.26 }),
    jeepGoldMat: new three.MeshStandardMaterial({ color: "#FACC15", roughness: 0.28, metalness: 0.38 }),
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
