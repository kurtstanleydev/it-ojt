import type { EngineContext } from "@/lib/world/engine/engine-types";
import { softBox } from "@/lib/world/model-geometry";
import {
  buildMotorcycleMesh,
  createShowcaseMotorcycleSpec,
  type BuiltMotorcycle,
  type MotorcycleModelId,
} from "@/lib/world/outdoors/street-motorcycles";
import {
  createThreeAvatarRig,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import type { ShopInteriorStation } from "@/lib/world/three-shop-interiors";
import { buildShowcaseProp } from "@/lib/world/three-showcase-props";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type {
  StoreCarryKind,
  WorldAvatarStyle,
  WorldShowcasePropId,
} from "@/lib/world/types";

export function getOrCreateRig(
  ctx: EngineContext,
  userId: string,
  style: WorldAvatarStyle,
): ThreeAvatarRig {
  const existing = ctx.avatarRigs.get(userId);
  if (existing) {
    existing.applyStyle(style);
    return existing;
  }
  const rig = createThreeAvatarRig(ctx.three, ctx.avatarKit, style);
  ctx.scene.add(rig.root);
  ctx.avatarRigs.set(userId, rig);
  return rig;
}

export function endShowcase(ctx: EngineContext) {
  if (!ctx.activeShowcase) return;
  const rig = ctx.avatarRigs.get(ctx.currentUser.id);
  if (rig) rig.showcaseMount.remove(ctx.activeShowcase.built.group);
  ctx.activeShowcase.built.dispose();
  ctx.activeShowcase = null;
}

export function clearWorkoutHandProps(ctx: EngineContext) {
  const rig = ctx.avatarRigs.get(ctx.currentUser.id);
  if (ctx.workoutLeftProp) {
    if (rig) rig.leftHandMount.remove(ctx.workoutLeftProp);
    disposeObject3DTree(ctx.three, ctx.workoutLeftProp);
    ctx.workoutLeftProp = null;
  }
  if (ctx.workoutRightProp) {
    if (rig) rig.rightHandMount.remove(ctx.workoutRightProp);
    disposeObject3DTree(ctx.three, ctx.workoutRightProp);
    ctx.workoutRightProp = null;
  }
}

export function clearStoreCarryProp(ctx: EngineContext) {
  const rig = ctx.avatarRigs.get(ctx.currentUser.id);
  if (ctx.storeCarryMesh) {
    if (rig) rig.rightHandMount.remove(ctx.storeCarryMesh);
    disposeObject3DTree(ctx.three, ctx.storeCarryMesh);
    ctx.storeCarryMesh = null;
    ctx.storeCarryKey = "";
  }
}

export function clearTableFoodProps(ctx: EngineContext) {
  if (ctx.tableFoodGroup) {
    ctx.tableFoodGroup.parent?.remove(ctx.tableFoodGroup);
    disposeObject3DTree(ctx.three, ctx.tableFoodGroup);
    ctx.tableFoodGroup = null;
    ctx.tableFoodKey = "";
  }
}

export function clearRacquetHandProp(ctx: EngineContext) {
  const rig = ctx.avatarRigs.get(ctx.currentUser.id);
  if (ctx.racquetHandProp) {
    if (rig) rig.leftHandMount.remove(ctx.racquetHandProp);
    disposeObject3DTree(ctx.three, ctx.racquetHandProp);
    ctx.racquetHandProp = null;
    ctx.racquetHandSport = null;
  }
}

/** Mounts a sculpted 3D Badminton Racket or Pickleball Paddle into the player's anatomical right hand (`leftHandMount`, screen-right facing net). */
export function syncRacquetHandProp(
  ctx: EngineContext,
  sport: "badminton" | "pickleball" | null,
) {
  if (sport === ctx.racquetHandSport) return;
  clearRacquetHandProp(ctx);
  if (!sport) return;
  const { three } = ctx;
  const rig = getOrCreateRig(ctx, ctx.currentUser.id, ctx.state.selfStyle);
  const g = new three.Group();
  // Oriented forward along hand grip so overhead smashes & forehand sweeps align naturally!
  g.rotation.set(Math.PI * 0.46, 0, 0);
  g.position.set(0, -0.02, 0.04);

  const gripMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const accentMat = new three.MeshLambertMaterial({
    color: sport === "badminton" ? "#38BDF8" : "#F472B6",
  });

  if (sport === "badminton") {
    const shaftMat = new three.MeshLambertMaterial({ color: "#64748B" });
    const grip = new three.Mesh(new three.CylinderGeometry(0.018, 0.021, 0.17, 7), gripMat);
    grip.position.y = 0.085;
    const shaft = new three.Mesh(new three.CylinderGeometry(0.01, 0.012, 0.34, 6), shaftMat);
    shaft.position.y = 0.32;
    const rim = new three.Mesh(new three.TorusGeometry(0.155, 0.018, 7, 16), accentMat);
    rim.scale.set(0.84, 1.18, 1);
    rim.position.y = 0.64;
    const strings = new three.Mesh(
      new three.CircleGeometry(0.145, 14),
      new three.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.48, side: three.DoubleSide }),
    );
    strings.scale.set(0.84, 1.18, 1);
    strings.position.y = 0.64;
    g.add(grip, shaft, rim, strings);
  } else {
    const whiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
    const grip = new three.Mesh(new three.CylinderGeometry(0.021, 0.024, 0.18, 7), gripMat);
    grip.position.y = 0.09;
    const face = new three.Mesh(softBox(three, 0.25, 0.35, 0.026, 0.04), accentMat);
    face.position.y = 0.34;
    const band = new three.Mesh(new three.BoxGeometry(0.256, 0.045, 0.03), whiteMat);
    band.position.y = 0.34;
    g.add(grip, face, band);
  }

  ctx.racquetHandProp = g;
  ctx.racquetHandSport = sport;
  rig.leftHandMount.add(g);
}

export function syncStoreCarryProp(
  ctx: EngineContext,
  kind: StoreCarryKind | null,
  count: number,
) {
  const nextKey = kind ? `${kind}:${Math.min(4, count)}` : "";
  if (nextKey === ctx.storeCarryKey) return;
  clearStoreCarryProp(ctx);
  if (!kind) return;
  const { three } = ctx;
  const rig = getOrCreateRig(ctx, ctx.currentUser.id, ctx.state.selfStyle);
  const g = new three.Group();

  if (kind === "jabili-tray" || kind === "jabili-empty-tray") {
    g.rotation.x = Math.PI * 0.5;
    g.position.set(-0.319, -0.16, 0.04);
    const redM = new three.MeshLambertMaterial({ color: "#E11D2E" });
    const whiteM = new three.MeshLambertMaterial({ color: "#FFFFFF" });
    const goldM = new three.MeshLambertMaterial({ color: "#D97706" });
    const yellowM = new three.MeshLambertMaterial({ color: "#FACC15" });
    const tray = new three.Mesh(new three.BoxGeometry(0.56, 0.035, 0.42), redM);
    g.add(tray);
    if (kind === "jabili-tray") {
      const bucket = new three.Mesh(
        new three.CylinderGeometry(0.11, 0.085, 0.19, 10),
        whiteM,
      );
      bucket.position.set(-0.11, 0.11, 0);
      g.add(bucket);
      const bBand = new three.Mesh(
        new three.CylinderGeometry(0.112, 0.095, 0.07, 10),
        redM,
      );
      bBand.position.set(-0.11, 0.12, 0);
      g.add(bBand);
      const chkn = new three.Mesh(new three.SphereGeometry(0.08, 8, 6), goldM);
      chkn.position.set(-0.11, 0.22, 0);
      g.add(chkn);
      if (count >= 2) {
        const spag = new three.Mesh(
          new three.CylinderGeometry(0.1, 0.07, 0.08, 10),
          yellowM,
        );
        spag.position.set(0.12, 0.06, 0.05);
        g.add(spag);
      }
      const drink = new three.Mesh(
        new three.CylinderGeometry(0.055, 0.042, 0.18, 10),
        redM,
      );
      drink.position.set(0.14, 0.11, -0.1);
      g.add(drink);
    } else {
      const paper = new three.Mesh(new three.BoxGeometry(0.36, 0.015, 0.26), whiteM);
      paper.position.y = 0.025;
      g.add(paper);
      const cup = new three.Mesh(
        new three.CylinderGeometry(0.05, 0.04, 0.14, 8),
        yellowM,
      );
      cup.rotation.z = Math.PI * 0.46;
      cup.position.set(0.08, 0.07, 0);
      g.add(cup);
    }
  } else if (kind === "starsbak-tray" || kind === "starsbak-empty-tray") {
    g.rotation.x = Math.PI * 0.5;
    g.position.set(-0.319, -0.16, 0.04);
    const walnutM = new three.MeshLambertMaterial({ color: "#6B442A" });
    const greenM = new three.MeshLambertMaterial({ color: "#00704A" });
    const creamM = new three.MeshLambertMaterial({ color: "#F8FAFC" });
    const pastryM = new three.MeshLambertMaterial({ color: "#D97706" });
    const tray = new three.Mesh(new three.BoxGeometry(0.54, 0.032, 0.38), walnutM);
    g.add(tray);
    if (kind === "starsbak-tray") {
      const cup = new three.Mesh(
        new three.CylinderGeometry(0.062, 0.048, 0.2, 10),
        creamM,
      );
      cup.position.set(-0.11, 0.11, 0);
      g.add(cup);
      const sleeve = new three.Mesh(
        new three.CylinderGeometry(0.064, 0.056, 0.07, 10),
        greenM,
      );
      sleeve.position.set(-0.11, 0.11, 0);
      g.add(sleeve);
      if (count >= 2) {
        const pastry = new three.Mesh(new three.SphereGeometry(0.085, 8, 6), pastryM);
        pastry.scale.set(1.2, 0.62, 0.9);
        pastry.position.set(0.12, 0.065, 0.02);
        g.add(pastry);
      }
    } else {
      const napkin = new three.Mesh(new three.BoxGeometry(0.24, 0.014, 0.2), creamM);
      napkin.position.y = 0.024;
      g.add(napkin);
      const cup = new three.Mesh(
        new three.CylinderGeometry(0.052, 0.04, 0.16, 8),
        greenM,
      );
      cup.rotation.z = Math.PI * 0.45;
      cup.position.set(0.08, 0.065, 0);
      g.add(cup);
    }
  } else if (kind === "sev-basket") {
    g.position.set(0, -0.16, 0.04);
    const greenM = new three.MeshLambertMaterial({ color: "#008163" });
    const orangeM = new three.MeshLambertMaterial({ color: "#F97316" });
    const body = new three.Mesh(new three.BoxGeometry(0.32, 0.2, 0.24), greenM);
    body.position.y = -0.04;
    g.add(body);
    const rim = new three.Mesh(new three.BoxGeometry(0.34, 0.03, 0.26), orangeM);
    rim.position.y = 0.06;
    g.add(rim);
    const handle = new three.Mesh(
      new three.TorusGeometry(0.11, 0.014, 6, 12, Math.PI),
      new three.MeshLambertMaterial({ color: "#E2E8F0" }),
    );
    handle.position.y = 0.06;
    g.add(handle);
    const boxColors = ["#EF4444", "#38BDF8", "#FACC15", "#F97316"] as const;
    const boxGeo = new three.BoxGeometry(0.09, 0.11, 0.09);
    for (let i = 0; i < Math.min(4, count); i += 1) {
      const color = boxColors[i] ?? "#EF4444";
      const b = new three.Mesh(boxGeo, new three.MeshLambertMaterial({ color }));
      b.position.set(-0.07 + (i % 2) * 0.14, 0.06, i < 2 ? -0.04 : 0.05);
      g.add(b);
    }
  } else {
    g.position.set(0, -0.17, 0.04);
    const whiteM = new three.MeshLambertMaterial({ color: "#FFFFFF" });
    const greenM = new three.MeshLambertMaterial({ color: "#008163" });
    const bag = new three.Mesh(new three.BoxGeometry(0.24, 0.26, 0.16), whiteM);
    bag.position.y = -0.05;
    g.add(bag);
    const stripe = new three.Mesh(new three.BoxGeometry(0.246, 0.06, 0.166), greenM);
    stripe.position.y = -0.02;
    g.add(stripe);
    if (count > 0) {
      const cup = new three.Mesh(
        new three.CylinderGeometry(0.05, 0.04, 0.14, 8),
        new three.MeshLambertMaterial({ color: "#38BDF8" }),
      );
      cup.position.set(0.04, 0.1, 0);
      g.add(cup);
    }
  }
  ctx.storeCarryMesh = g;
  ctx.storeCarryKey = nextKey;
  rig.rightHandMount.add(ctx.storeCarryMesh);
}

export function syncTableFoodProps(
  ctx: EngineContext,
  station: ShopInteriorStation | null,
  items: readonly WorldShowcasePropId[],
  hasEmptyTray: boolean,
  hasLaptop = false,
) {
  if (
    !ctx.activeInterior ||
    !station ||
    station.tableX === undefined ||
    station.tableY === undefined ||
    station.tableZ === undefined ||
    (items.length === 0 && !hasEmptyTray && !hasLaptop)
  ) {
    clearTableFoodProps(ctx);
    return;
  }
  const nextKey = `${station.id}:${items.slice(0, 3).join(",")}:${hasEmptyTray ? 1 : 0}:${hasLaptop ? 1 : 0}`;
  if (nextKey === ctx.tableFoodKey) return;
  clearTableFoodProps(ctx);

  const { three } = ctx;
  const g = new three.Group();
  g.position.set(station.tableX, station.tableY, station.tableZ);
  g.rotation.y = station.seatYaw ?? 0;

  if (items.length > 0 || hasEmptyTray) {
    const matColor =
      ctx.activeInterior.shopId === "jabili"
        ? "#E11D2E"
        : ctx.activeInterior.shopId === "starsbak"
          ? "#6B442A"
          : "#008163";
    const trayOffsetX = hasLaptop ? 0.24 : 0;
    const tray = new three.Mesh(
      new three.BoxGeometry(hasLaptop ? 0.48 : 0.68, 0.026, 0.44),
      new three.MeshLambertMaterial({ color: matColor }),
    );
    tray.position.set(trayOffsetX, 0.013, 0);
    g.add(tray);

    const offsets = hasLaptop
      ? ([
          [0.14, 0.04],
          [0.34, -0.04],
          [0.24, -0.12],
        ] as const)
      : ([
          [-0.18, 0.02],
          [0.18, 0.04],
          [0, -0.11],
        ] as const);
    items.slice(0, 3).forEach((propId, idx) => {
      const pair = offsets[idx];
      if (!pair) return;
      const built = buildShowcaseProp(three, propId, false);
      built.group.scale.setScalar(0.56);
      built.group.position.set(pair[0], 0.026, pair[1]);
      g.add(built.group);
    });
  }

  if (hasLaptop) {
    const bodyMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
    const screenMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
    const lapX = items.length > 0 || hasEmptyTray ? -0.24 : 0;
    const base = new three.Mesh(new three.BoxGeometry(0.38, 0.022, 0.26), bodyMat);
    base.position.set(lapX, 0.011, -0.02);
    g.add(base);
    const lid = new three.Mesh(new three.BoxGeometry(0.38, 0.24, 0.02), bodyMat);
    lid.position.set(lapX, 0.125, 0.11);
    lid.rotation.x = 0.22;
    const screen = new three.Mesh(new three.PlaneGeometry(0.33, 0.2), screenMat);
    screen.position.set(0, 0, -0.012);
    screen.rotation.y = Math.PI;
    lid.add(screen);
    g.add(lid);
  }

  ctx.activeInterior.root.add(g);
  ctx.tableFoodGroup = g;
  ctx.tableFoodKey = nextKey;
}

export function mountWorkoutHandProps(
  ctx: EngineContext,
  kind: "dumbbells" | "gloves",
) {
  clearWorkoutHandProps(ctx);
  const { three } = ctx;
  const rig = getOrCreateRig(ctx, ctx.currentUser.id, ctx.state.selfStyle);
  const buildProp = () => {
    const g = new three.Group();
    if (kind === "dumbbells") {
      const bar = new three.Mesh(
        new three.CylinderGeometry(0.018, 0.018, 0.22, 6),
        new three.MeshLambertMaterial({ color: "#E2E8F0" }),
      );
      bar.rotation.z = Math.PI / 2;
      g.add(bar);
      const hexGeo = new three.CylinderGeometry(0.058, 0.058, 0.052, 6);
      const plateMat = new three.MeshLambertMaterial({ color: "#1E293B" });
      const trimMat = new three.MeshLambertMaterial({ color: "#F97316" });
      for (const ox of [-0.09, 0.09]) {
        const w = new three.Mesh(hexGeo, plateMat);
        w.rotation.z = Math.PI / 2;
        w.position.x = ox;
        g.add(w);
        const ring = new three.Mesh(
          new three.CylinderGeometry(0.061, 0.061, 0.014, 6),
          trimMat,
        );
        ring.rotation.z = Math.PI / 2;
        ring.position.x = ox;
        g.add(ring);
      }
    } else {
      const glove = new three.Mesh(
        new three.SphereGeometry(0.088, 10, 8),
        new three.MeshLambertMaterial({ color: "#DC2626" }),
      );
      glove.scale.set(0.95, 1.05, 1.25);
      g.add(glove);
      const wrist = new three.Mesh(
        new three.CylinderGeometry(0.055, 0.052, 0.06, 8),
        new three.MeshLambertMaterial({ color: "#F8FAFC" }),
      );
      wrist.position.y = 0.05;
      g.add(wrist);
    }
    return g;
  };
  ctx.workoutLeftProp = buildProp();
  ctx.workoutRightProp = buildProp();
  rig.leftHandMount.add(ctx.workoutLeftProp);
  rig.rightHandMount.add(ctx.workoutRightProp);
}

export function getOrCreateRemoteBikeMesh(
  ctx: EngineContext,
  userId: string,
  model: MotorcycleModelId,
): BuiltMotorcycle {
  const existing = ctx.remoteBikeMeshes.get(userId);
  if (existing && existing.model === model) {
    existing.built.group.visible = true;
    return existing.built;
  }
  if (existing) {
    ctx.outdoorRoot.remove(existing.built.group);
    disposeObject3DTree(ctx.three, existing.built.group);
    ctx.remoteBikeMeshes.delete(userId);
  }
  const built = buildMotorcycleMesh(
    ctx.three,
    createShowcaseMotorcycleSpec(model),
    false,
    ctx.maxAniso,
  );
  ctx.outdoorRoot.add(built.group);
  ctx.remoteBikeMeshes.set(userId, { model, built });
  return built;
}

export function clearRemoteBikeMesh(ctx: EngineContext, userId: string): void {
  const existing = ctx.remoteBikeMeshes.get(userId);
  if (!existing) return;
  ctx.outdoorRoot.remove(existing.built.group);
  disposeObject3DTree(ctx.three, existing.built.group);
  ctx.remoteBikeMeshes.delete(userId);
}

export function stopActiveWorkout(ctx: EngineContext, unseat = true) {
  clearWorkoutHandProps(ctx);
  if (unseat && ctx.activeWorkoutStation) {
    if (
      ctx.activeWorkoutStation.unseatX !== undefined &&
      ctx.activeWorkoutStation.unseatZ !== undefined
    ) {
      ctx.interiorPlayer.x = ctx.activeWorkoutStation.unseatX;
      ctx.interiorPlayer.z = ctx.activeWorkoutStation.unseatZ;
    }
  }
  ctx.activeWorkoutStation = null;
  ctx.activeWorkoutPose = null;
  ctx.lastWorkoutImpactSeq = 0;
}
