import type * as THREE from "three";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/lib/world/layout";

export const SCALE_3D = 0.025;

export function to3dX(wx: number): number {
  return (wx - WORLD_WIDTH * 0.5) * SCALE_3D;
}

export function to3dZ(wy: number): number {
  return (wy - WORLD_HEIGHT * 0.5) * SCALE_3D;
}

export function from3dX(x: number): number {
  return x / SCALE_3D + WORLD_WIDTH * 0.5;
}

export function from3dZ(z: number): number {
  return z / SCALE_3D + WORLD_HEIGHT * 0.5;
}

export interface SteamPuffSlot {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vz: number;
}

export interface ThreeRoomHandles {
  serverLeds: Array<{ mesh: THREE.Mesh; phase: number; speed: number }>;
  reviewBeacon: THREE.Mesh;
  ceilingFanPivot: THREE.Group;
  steamPool: SteamPuffSlot[];
  clockHourHand: THREE.Object3D;
  clockMinuteHand: THREE.Object3D;
  studioLight: THREE.PointLight;
  pendantBulbMat: THREE.MeshStandardMaterial;
  windowSpillMat: THREE.MeshBasicMaterial;
  fairyBulbMat: THREE.MeshStandardMaterial;
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
  corkNoteGroup: THREE.Group;
  interactables: THREE.Object3D[];
  spawnSteam: (count: number) => void;
  syncCorkCount: (count: number) => void;
}

export interface RoomShellMaterials {
  woodTrimMat: THREE.MeshLambertMaterial;
  darkWoodMat: THREE.MeshLambertMaterial;
  terracottaMat: THREE.MeshLambertMaterial;
  brassMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
}

export interface RoomGeometryBounds {
  officeW: number;
  officeD: number;
  centerX: number;
  centerZ: number;
  northZ: number;
  southZ: number;
  westX: number;
  eastX: number;
  wallH: number;
  fY: number;
  sX: (wx: number) => number;
  sZ: (wy: number) => number;
}

export type ZoneProxyBuilder = (
  zoneId: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) => THREE.Mesh;
