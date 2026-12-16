import type * as THREE from "three";
import { MOTO_BAY_STALLS, sampleSpeedHumpElevation } from "@/lib/world/layout";
import type { VehicleSharedTextureCache } from "@/lib/world/outdoors/jeepney-builder";
import {
  buildMotorcycleMesh,
  createShowcaseMotorcycleSpec,
  MOTORCYCLE_MODEL_SPECS,
  type BuiltMotorcycle,
  type MotorcycleModelId,
} from "@/lib/world/outdoors/street-motorcycles";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";

export interface RideableBikeEntry {
  readonly id: string;
  readonly model: MotorcycleModelId;
  readonly displayName: string;
  readonly rig: BuiltMotorcycle;
  readonly proxy: THREE.Object3D;
  wx: number;
  wy: number;
  yaw: number;
  claimed: boolean;
}

export interface RideableBikesHandles {
  readonly interactables: THREE.Object3D[];
  readonly getRideableBikes: () => readonly RideableBikeEntry[];
  readonly claimMotorcycle: (
    bikeId: string,
    headIntensity: number,
    tailIntensity: number,
  ) => RideableBikeEntry | null;
  readonly parkMotorcycle: (bikeId: string, wx: number, wy: number, yaw: number) => void;
  readonly applySky: (headIntensity: number, tailIntensity: number) => void;
  readonly updateDistanceLod: (playerX3d: number, playerZ3d: number, cullSq: number) => void;
}

/**
 * Builds the 7 parked rideable motorcycles (5 signature PH models in the Bayan Moto Bay +
 * 2 curbside scooters) with clickable raycast hit proxies and live park/claim transitions.
 */
export function buildRideableBikes(
  three: typeof THREE,
  parent: THREE.Object3D,
  proxyKit: HitProxyKit,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): RideableBikesHandles {
  const interactables: THREE.Object3D[] = [];
  const rideableBikes: RideableBikeEntry[] = MOTO_BAY_STALLS.map((stall, idx) => {
    const spec = createShowcaseMotorcycleSpec(
      stall.model,
      stall.model === "tricycle" ? 0 : idx >= 5 ? 1 : 0,
    );
    const rig = buildMotorcycleMesh(three, spec, false, anisotropy, texCache);
    const x3 = to3dX(stall.wx);
    const z3 = to3dZ(stall.wy);
    rig.group.position.set(x3, 0, z3);
    rig.group.rotation.y = stall.rotY;
    rig.headlightMat.emissiveIntensity = 0.14;
    rig.taillightMat.emissiveIntensity = 0.16;
    parent.add(rig.group);

    const isTrike = stall.model === "tricycle";
    const pxOff = isTrike ? -0.52 * Math.cos(stall.rotY) : 0;
    const pzOff = isTrike ? 0.52 * Math.sin(stall.rotY) : 0;
    const proxy = proxyKit.create(
      "interactKind",
      "bike",
      "interactId",
      stall.id,
      isTrike ? 2.25 : 1.35,
      isTrike ? 1.75 : 1.35,
      isTrike ? 2.35 : 2.15,
      x3 + pxOff,
      isTrike ? 0.88 : 0.68,
      z3 + pzOff,
    );
    proxy.rotation.y = stall.rotY;
    parent.add(proxy);
    interactables.push(proxy);

    return {
      id: stall.id,
      model: stall.model,
      displayName: MOTORCYCLE_MODEL_SPECS[stall.model].displayName,
      rig,
      proxy,
      wx: stall.wx,
      wy: stall.wy,
      yaw: stall.rotY,
      claimed: false,
    };
  });

  return {
    interactables,
    getRideableBikes: () => rideableBikes,
    claimMotorcycle(bikeId, headIntensity, tailIntensity) {
      const bike = rideableBikes.find((b) => b.id === bikeId);
      if (!bike || bike.claimed) return null;
      bike.claimed = true;
      bike.proxy.visible = false;
      bike.rig.headlightMat.emissiveIntensity = headIntensity;
      bike.rig.taillightMat.emissiveIntensity = tailIntensity;
      return bike;
    },
    parkMotorcycle(bikeId, wx, wy, yaw) {
      const bike = rideableBikes.find((b) => b.id === bikeId);
      if (!bike) return;
      bike.claimed = false;
      bike.wx = wx;
      bike.wy = wy;
      bike.yaw = yaw;
      const x3 = to3dX(wx);
      const y3 = sampleSpeedHumpElevation(wx, wy);
      const z3 = to3dZ(wy);
      bike.rig.group.position.set(x3, y3, z3);
      bike.rig.group.rotation.y = yaw;
      bike.rig.bodyPivot.rotation.set(0, 0, 0);
      bike.rig.bodyPivot.position.y = 0;
      bike.rig.frontForkPivot.rotation.set(0, 0, 0);
      bike.rig.headlightMat.emissiveIntensity = 0.14;
      bike.rig.taillightMat.emissiveIntensity = 0.16;
      bike.rig.leftSignalMat.emissiveIntensity = 0.12;
      bike.rig.rightSignalMat.emissiveIntensity = 0.12;
      bike.rig.headlightBeamMesh.visible = false;
      const isTrike = bike.model === "tricycle";
      const pxOff = isTrike ? -0.52 * Math.cos(yaw) : 0;
      const pzOff = isTrike ? 0.52 * Math.sin(yaw) : 0;
      bike.proxy.position.set(x3 + pxOff, (isTrike ? 0.88 : 0.68) + y3, z3 + pzOff);
      bike.proxy.rotation.y = yaw;
      bike.proxy.visible = true;
    },
    applySky(headIntensity, tailIntensity) {
      for (const b of rideableBikes) {
        b.rig.headlightMat.emissiveIntensity = b.claimed ? headIntensity : 0.14;
        b.rig.taillightMat.emissiveIntensity = b.claimed ? tailIntensity : 0.16;
      }
    },
    updateDistanceLod(playerX3d, playerZ3d, cullSq) {
      for (let i = 0; i < rideableBikes.length; i += 1) {
        const b = rideableBikes[i]!;
        if (b.claimed) {
          b.rig.group.visible = true;
          continue;
        }
        const dx = b.rig.group.position.x - playerX3d;
        const dz = b.rig.group.position.z - playerZ3d;
        b.rig.group.visible = dx * dx + dz * dz <= cullSq;
      }
    },
  };
}
