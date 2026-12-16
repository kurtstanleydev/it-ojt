import type * as THREE from "three";
import type { SavedWorldChinStyle } from "@/lib/preferences/constants";
import type { BuiltWheelchairRig } from "@/lib/world/avatar/avatar-custom-meshes";
import type { ResolvedWorldAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";
import type { BasketballLivePose } from "@/lib/world/basketball/kuroko-types";
import type { RacquetShotKind } from "@/lib/world/games/racquet-types";
import type {
  GymWorkoutLiveState,
  StoreCarryKind,
  StoreRoleplayAction,
  WorldAvatarActivity,
  WorldAvatarStyle,
  WorldEmoteId,
  WorldShowcaseAnim,
} from "@/lib/world/types";

export interface AvatarSharedKit {
  legGeo: THREE.CapsuleGeometry;
  cuffGeo: THREE.CylinderGeometry;
  shoeGeo: THREE.SphereGeometry;
  soleGeo: THREE.CylinderGeometry;
  toeCapGeo: THREE.SphereGeometry;
  laceGeo: THREE.BoxGeometry;
  torsoGeo: THREE.LatheGeometry;
  slouchTorsoGeo: THREE.BufferGeometry;
  kubaTorsoGeo: THREE.BufferGeometry;
  neckGeo: THREE.CylinderGeometry;
  hemGeo: THREE.TorusGeometry;
  collarGeo: THREE.TorusGeometry;
  pocketGeo: THREE.BoxGeometry;
  lanyardStrapGeo: THREE.TorusGeometry;
  lanyardClipGeo: THREE.TorusGeometry;
  lanyardCardGeo: THREE.BoxGeometry;
  lanyardPhotoGeo: THREE.BoxGeometry;
  packGeo: THREE.BoxGeometry;
  packTopGeo: THREE.TorusGeometry;
  packPocketGeo: THREE.BoxGeometry;
  packZipGeo: THREE.BoxGeometry;
  packPinGeo: THREE.SphereGeometry;
  packStrapGeo: THREE.TorusGeometry;
  armGeo: THREE.CapsuleGeometry;
  armCuffGeo: THREE.CylinderGeometry;
  handGeo: THREE.SphereGeometry;
  headGeo: THREE.SphereGeometry;
  headGeos: Record<SavedWorldChinStyle, THREE.BufferGeometry>;
  earGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  catchlightGeo: THREE.SphereGeometry;
  subCatchGeo: THREE.SphereGeometry;
  browGeo: THREE.CapsuleGeometry;
  smileGeo: THREE.TorusGeometry;
  openMouthGeo: THREE.SphereGeometry;
  focusMouthGeo: THREE.CapsuleGeometry;
  cheekGeo: THREE.SphereGeometry;
  noseGeo: THREE.SphereGeometry;
  coffeeCupGeo: THREE.CylinderGeometry;
  coffeeLidGeo: THREE.SphereGeometry;
  coffeeStrawGeo: THREE.CylinderGeometry;
  focusHaloGeo: THREE.TorusGeometry;
  zoneStreakGeo: THREE.ConeGeometry;
  zoneAuraRingGeo: THREE.TorusGeometry;
  zoneAuraWallGeo: THREE.CylinderGeometry;
  shadowGeo: THREE.PlaneGeometry;
  shadowTex: THREE.CanvasTexture;
  clothTex: THREE.CanvasTexture;
  pantsMat: THREE.MeshStandardMaterial;
  pantsCuffMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  soleMat: THREE.MeshStandardMaterial;
  collarMat: THREE.MeshStandardMaterial;
  lanyardStrapMat: THREE.MeshStandardMaterial;
  lanyardMat: THREE.MeshStandardMaterial;
  lanyardAccentMat: THREE.MeshStandardMaterial;
  packMat: THREE.MeshStandardMaterial;
  packTrimMat: THREE.MeshStandardMaterial;
  zipMat: THREE.MeshStandardMaterial;
  pinMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  browMat: THREE.MeshStandardMaterial;
  catchlightMat: THREE.MeshBasicMaterial;
  blushMat: THREE.MeshStandardMaterial;
  openMouthMat: THREE.MeshStandardMaterial;
  coffeeLiquidMat: THREE.MeshStandardMaterial;
  coffeeStrawMat: THREE.MeshStandardMaterial;
  focusHaloMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export interface RacquetAvatarPose {
  isGuest: boolean;
  vx: number;
  vz: number;
  walkPhase: number;
  jumpY: number;
  landingSquash: number;
  swing: number;
  swingKind: RacquetShotKind;
  sideHand: -1 | 1;
  charge: number;
  dashT: number;
  dashDirX: number;
  dashDirZ: number;
  ballDx: number;
  ballY: number;
  ballDz: number;
  awakened: boolean;
  awakenBurstT: number;
  diveSlideT: number;
  isSelfSet: boolean;
  tension: number;
  emoteT?: number;
  bubbleActive?: boolean;
  pointReaction: "none" | "win" | "lose";
}

export interface AvatarPoseOptions {
  isMoving: boolean;
  isSprinting: boolean;
  walkPhase: number;
  jumpY: number;
  jumpVy?: number;
  landingSquash?: number;
  turnRate?: number;
  /** Optional relative local yaw (radians) toward a nearby NPC/interactable for subtle head look-at. */
  lookTargetYaw?: number | null;
  isSittingDesk: boolean;
  isSittingSpot: "lounge" | "campfire" | null;
  activeEmote: WorldEmoteId | null;
  showcaseAnim?: WorldShowcaseAnim | null;
  showcaseTime?: number;
  workoutPose?: GymWorkoutLiveState | null;
  basketballPose?: BasketballLivePose | null;
  racquetPose?: RacquetAvatarPose | null;
  vehiclePose?: {
    kind: "motorcycle-scooter" | "motorcycle-sport" | "jeepney-passenger";
    lean: number;
    speedNorm: number;
  } | null;
  carryKind?: StoreCarryKind | null;
  storeAction?: StoreRoleplayAction | null;
  storeActionTime?: number;
  activeActivity?: WorldAvatarActivity | null;
  /** Live non-destructive Pickleball court glam & "kumekembot" mode for male avatars. */
  pickleballGlam?: boolean;
  nowSec: number;
  dt?: number;
  reducedMotion: boolean;
}

export interface ThreeAvatarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  showcaseMount: THREE.Group;
  leftHandMount: THREE.Group;
  rightHandMount: THREE.Group;
  applyStyle: (style: WorldAvatarStyle) => void;
  updatePose: (options: AvatarPoseOptions) => void;
  dispose: () => void;
}

export interface CreateAvatarRigOptions {
  /** Shopkeeper NPCs skip backpack & intern lanyard and wear a shop apron/accent! */
  apronColor?: string;
  hideBackpack?: boolean;
  /** Immutable NPC/shopkeeper style: allows lossless vertex-color limb batching for 3x fewer draws! */
  staticStyle?: boolean;
}

export type AvatarFaceExpression = "neutral" | "happy" | "focus" | "worried" | "sip";

export interface AvatarRigParts {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  showcaseMount: THREE.Group;
  leftHandMount: THREE.Group;
  rightHandMount: THREE.Group;
  contactShadow: THREE.Mesh;
  contactShadowMat: THREE.MeshBasicMaterial;
  kit: AvatarSharedKit;
  torso: THREE.Mesh;
  neck: THREE.Mesh;
  hem: THREE.Mesh;
  collar: THREE.Mesh;
  pocketMesh: THREE.Mesh | null;
  lanyardStrapMesh: THREE.Mesh | null;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftSleeveMesh: THREE.Mesh | null;
  rightSleeveMesh: THREE.Mesh | null;
  leftArmCuffMesh: THREE.Mesh | null;
  rightArmCuffMesh: THREE.Mesh | null;
  headGroup: THREE.Group;
  head: THREE.Mesh;
  accessoryGroup: THREE.Group;
  bodyFeatureGroup: THREE.Group;
  wheelchairMount: THREE.Group;
  wheelchair: BuiltWheelchairRig | null;
  resolvedStyle: ResolvedWorldAvatarStyle;
  eyesGroup: THREE.Group;
  eyeCatchlights: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  smile: THREE.Mesh;
  openMouth: THREE.Mesh;
  focusMouth: THREE.Mesh;
  emoteCoffeeCup: THREE.Group;
  focusHalo: THREE.Mesh;
  zoneEyeGroup: THREE.Group;
  zoneAuraGroup: THREE.Group;
  zoneFxMat: THREE.MeshBasicMaterial;
  zoneAuraMat: THREE.MeshBasicMaterial;
  packGroupRef: THREE.Group | null;
  lanyardCardGroup: THREE.Group | null;
  pickleballGlamSkirt: THREE.Group | null;
  pickleballGlamBow: THREE.Group | null;
  staticTorsoBatched?: boolean;
  shirtMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  ownedMats: THREE.Material[];
  ownedGeos: THREE.BufferGeometry[];
}

export interface AvatarAnimState {
  readonly blinkOffset: number;
  moveBlend: number;
  smoothTurnLean: number;
  smoothLookYaw: number;
  packBounceY: number;
  packBounceVy: number;
  lanyardSwing: number;
  lanyardSwingVel: number;
}
