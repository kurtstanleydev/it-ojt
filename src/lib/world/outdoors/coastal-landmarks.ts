import type * as THREE from "three";
import type { WorldShaderUniforms } from "@/lib/world/engine/world-shaders";
import { buildCoastalOceanWildlife } from "@/lib/world/outdoors/coastal-ocean-wildlife";
import { buildCoastalParkFeatures } from "@/lib/world/outdoors/coastal-park-features";
import type { SkyPalette } from "@/lib/world/sky";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface CoastalLandmarksHandles {
  groundMesh: THREE.Mesh;
  oceanWaterTex: THREE.CanvasTexture;
  bangkaBoat: THREE.Group;
  sailBoat: THREE.Group;
  lighthouseBeaconPivot: THREE.Group;
  lighthouseBeamMat: THREE.MeshBasicMaterial;
  lighthouseLanternMat: THREE.MeshStandardMaterial;
  seaFoam: THREE.Mesh;
  applyCoastSky: (sky: SkyPalette) => void;
  animateCoast: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) => void;
}

/**
 * Builds the layered tropical Philippine island coastline: terraced grassy cliff
 * lip, sandy beach cove, shallow turquoise lagoon, instanced curved coconut palms,
 * offshore striped coastal lighthouse with rotating beam, upgraded wooden pier
 * with moored Philippine Bangka outrigger boat, and tropical beach lounge cove.
 *
 * Every coastal landmark sits strictly outside `OUTDOOR_WORLD_BOUNDS` so walkable
 * movement and hitboxes remain 100% unaffected.
 */
export function buildCoastalLandmarks(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  anisotropy: number,
  shaderUniforms?: WorldShaderUniforms,
  sharedBarkTex?: THREE.CanvasTexture,
): CoastalLandmarksHandles {
  const dummy = new three.Object3D();

  const oceanWildlife = buildCoastalOceanWildlife(
    three,
    parent,
    balancedGroup,
    dummy,
    anisotropy,
    shaderUniforms,
    sharedBarkTex,
  );
  const parkFeatures = buildCoastalParkFeatures(
    three,
    parent,
    balancedGroup,
    highGroup,
    dummy,
  );

  return {
    groundMesh: oceanWildlife.groundMesh,
    oceanWaterTex: oceanWildlife.oceanWaterTex,
    bangkaBoat: parkFeatures.bangkaBoat,
    sailBoat: parkFeatures.sailBoat,
    lighthouseBeaconPivot: parkFeatures.lighthouseBeaconPivot,
    lighthouseBeamMat: parkFeatures.lighthouseBeamMat,
    lighthouseLanternMat: parkFeatures.lighthouseLanternMat,
    seaFoam: oceanWildlife.seaFoam,
    applyCoastSky: oceanWildlife.applyCoastSky,
    animateCoast: oceanWildlife.animateCoast,
  };
}
