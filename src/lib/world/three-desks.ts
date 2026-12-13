import type * as THREE from "three";
import { getMemberAccentColor, OFFICE_FLOOR_Y } from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createCodeScreenTexture,
  createDeskNameplateTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, makeFaceBox } from "@/lib/world/three-utils";
import type {
  WorldDeskSlot,
  WorldMemberSnapshot,
  WorldShiftStatus,
} from "@/lib/world/types";

export interface ThreeDesksHandles {
  interactables: THREE.Object3D[];
  trophies: THREE.Object3D[];
  lampShadeMat: THREE.MeshStandardMaterial;
  highlightRings: Map<string, THREE.Mesh>;
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
  updateDeskStatus: (memberId: string, shiftStatus: WorldShiftStatus) => void;
}

export function buildThreeDesks(
  three: typeof THREE,
  parent: THREE.Object3D,
  desks: readonly WorldDeskSlot[],
  memberById: ReadonlyMap<string, WorldMemberSnapshot>,
): ThreeDesksHandles {
  const interactables: THREE.Object3D[] = [];
  const trophies: THREE.Object3D[] = [];
  const highlightRings = new Map<string, THREE.Mesh>();
  const screenMeshesByMember = new Map<string, THREE.Mesh[]>();
  const statusBarByMember = new Map<string, THREE.Mesh>();
  const balancedDetailGroup = new three.Group();
  const highDetailGroup = new three.Group();
  parent.add(balancedDetailGroup, highDetailGroup);

  // Shared fast PBR Standard/Lambert materials across ALL desks (zero per-desk duplicates!)
  const oakMat = new three.MeshStandardMaterial({
    color: "#DBA976",
    roughness: 0.62,
    metalness: 0.04,
  });
  const oakTrimMat = new three.MeshStandardMaterial({
    color: "#C28B59",
    roughness: 0.68,
    metalness: 0.04,
  });
  const legMat = new three.MeshStandardMaterial({ color: "#8C5D3C", roughness: 0.7 });
  const steelMat = new three.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.55,
    roughness: 0.36,
  });
  const bezelMat = new three.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.36,
    metalness: 0.28,
  });
  const chairMat = new three.MeshStandardMaterial({ color: "#5E8B7E", roughness: 0.8 });
  const chairTrimMat = new three.MeshStandardMaterial({ color: "#4A7267", roughness: 0.75 });
  const silverMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.55,
    roughness: 0.28,
  });
  const mugMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const potMat = new three.MeshLambertMaterial({ color: "#D97757" });
  const plantMat = new three.MeshLambertMaterial({ color: "#4ADE80" });
  const plantDarkMat = new three.MeshLambertMaterial({ color: "#22C55E" });
  const rgbMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const keycapMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const padMat = new three.MeshLambertMaterial({ color: "#273345" });
  const mouseMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const goldMat = new three.MeshStandardMaterial({
    color: "#FACC15",
    emissive: "#EAB308",
    emissiveIntensity: 0.52,
    metalness: 0.72,
    roughness: 0.24,
  });
  const lampShadeMat = new three.MeshStandardMaterial({
    color: "#FFF3C4",
    emissive: "#FFD073",
    emissiveIntensity: 0.7,
    roughness: 0.38,
  });

  const screenClockedInMat = new three.MeshBasicMaterial({
    map: createCodeScreenTexture(three, "active"),
  });
  const screenDoneMat = new three.MeshBasicMaterial({
    map: createCodeScreenTexture(three, "done"),
  });
  const screenOffMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const acousticFeltMat = new three.MeshLambertMaterial({ color: "#52796F" });
  const clipBrassMat = new three.MeshStandardMaterial({
    color: "#EAB308",
    metalness: 0.65,
    roughness: 0.3,
  });
  const statusActiveMat = new three.MeshBasicMaterial({ color: "#22C55E" });
  const statusDoneMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const statusOffMat = new three.MeshLambertMaterial({ color: "#64748B" });

  // Shared detailed workstation geometries!
  const topGeo = new three.BoxGeometry(2.76, 0.085, 1.26);
  const apronGeo = new three.BoxGeometry(2.58, 0.06, 1.08);
  const privacyPanelGeo = new three.BoxGeometry(2.68, 0.38, 0.048);
  const privacyClipGeo = new three.BoxGeometry(0.08, 0.09, 0.09);
  const statusBarGeo = new three.BoxGeometry(0.68, 0.028, 0.022);
  const legGeo = new three.CylinderGeometry(0.052, 0.038, 0.73, 10);
  const legCrossGeo = new three.BoxGeometry(0.05, 0.05, 1.0);
  const cableTrayGeo = new three.BoxGeometry(2.1, 0.1, 0.14);
  const padGeo = new three.BoxGeometry(1.26, 0.016, 0.48);
  const mouseGeo = new three.SphereGeometry(0.052, 9, 7);
  const kbBaseGeo = new three.BoxGeometry(0.84, 0.036, 0.28);
  const kbKeysGeo = new three.BoxGeometry(0.76, 0.022, 0.21);

  // 5-star ergonomic office chair geometries!
  const stemGeo = new three.CylinderGeometry(0.045, 0.055, 0.34, 10);
  const starArmGeo = new three.BoxGeometry(0.56, 0.045, 0.065);
  const wheelGeo = new three.CylinderGeometry(0.036, 0.036, 0.035, 8);
  const seatGeo = new three.CylinderGeometry(0.36, 0.34, 0.1, 16);
  const backGeo = new three.BoxGeometry(0.62, 0.56, 0.1);
  const headrestGeo = new three.BoxGeometry(0.4, 0.17, 0.09);
  const lumbarGeo = new three.BoxGeometry(0.54, 0.16, 0.12);
  const chairArmPostGeo = new three.BoxGeometry(0.055, 0.18, 0.055);
  const chairArmPadGeo = new three.BoxGeometry(0.085, 0.04, 0.38);

  // Laptop, Monitors, Curved Ultrawide, Vertical Side Display, PC Tower, Lamp, Plant & Trophy
  const lapBaseGeo = new three.BoxGeometry(0.76, 0.035, 0.52);
  const lapLidGeo = new three.BoxGeometry(0.76, 0.48, 0.032);
  const lapScrGeo = new three.PlaneGeometry(0.68, 0.4);
  const standBaseGeo = new three.CylinderGeometry(0.22, 0.25, 0.03, 12);
  const standNeckGeo = new three.CylinderGeometry(0.04, 0.05, 0.34, 8);
  const mon1Geo = new three.BoxGeometry(1.22, 0.68, 0.055);
  const scr1Geo = new three.PlaneGeometry(1.12, 0.6);
  const mon2Geo = new three.BoxGeometry(1.06, 0.64, 0.052);
  const scr2Geo = new three.PlaneGeometry(0.98, 0.56);
  const uwCenterGeo = new three.BoxGeometry(0.86, 0.62, 0.052);
  const uwCenterScrGeo = new three.PlaneGeometry(0.8, 0.55);
  const uwWingGeo = new three.BoxGeometry(0.56, 0.62, 0.052);
  const uwWingScrGeo = new three.PlaneGeometry(0.52, 0.55);
  const vertMonGeo = new three.BoxGeometry(0.46, 0.78, 0.05);
  const vertScrGeo = new three.PlaneGeometry(0.4, 0.7);
  const underGlowGeo = new three.BoxGeometry(2.2, 0.025, 0.04);
  const pcTowerGeo = new three.BoxGeometry(0.38, 0.64, 0.62);
  const pcRgbGeo = new three.BoxGeometry(0.035, 0.54, 0.03);
  const mugGeo = new three.CylinderGeometry(0.085, 0.072, 0.17, 10);
  const mugHandleGeo = new three.TorusGeometry(0.048, 0.014, 6, 10, Math.PI);
  const lampBaseGeo = new three.CylinderGeometry(0.12, 0.14, 0.035, 10);
  const lampStemGeo = new three.CylinderGeometry(0.02, 0.025, 0.32, 7);
  const lampArmGeo = new three.CylinderGeometry(0.018, 0.018, 0.24, 7);
  const lampShadeGeo = new three.ConeGeometry(0.16, 0.18, 12);
  const potGeo = new three.CylinderGeometry(0.11, 0.085, 0.16, 10);
  const leafGeo = new three.SphereGeometry(0.085, 8, 7);
  const trophyBaseGeo = new three.CylinderGeometry(0.11, 0.14, 0.08, 10);
  const trophyCupGeo = new three.CylinderGeometry(0.13, 0.06, 0.2, 12);
  const trophyStarGeo = new three.OctahedronGeometry(0.09, 0);
  const ringGeo = new three.RingGeometry(1.45, 1.6, 24);
  const proxyKit = createHitProxyKit(three);

  const legOffsets: ReadonlyArray<[number, number, number]> = [
    [-1.2, -0.48, 0.06],
    [1.2, -0.48, -0.06],
    [-1.2, 0.48, 0.06],
    [1.2, 0.48, -0.06],
  ];

  for (const desk of desks) {
    const member = desk.memberId ? (memberById.get(desk.memberId) ?? null) : null;
    const tier = member?.deskTier ?? 0;
    const cx = to3dX(desk.x + desk.w * 0.5);
    const cz = to3dZ(desk.y + desk.h * 0.5);

    const group = new three.Group();
    group.position.set(cx, OFFICE_FLOOR_Y, cz);

    // Chamfered oak desktop + warm underside apron & rear cable tray
    const top = new three.Mesh(topGeo, oakMat);
    top.position.y = 0.765;
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);

    const apron = new three.Mesh(apronGeo, oakTrimMat);
    apron.position.y = 0.7;
    group.add(apron);

    // Sleek rear acoustic felt privacy/cable divider + brass desk clips
    const privacyPanel = new three.Mesh(privacyPanelGeo, acousticFeltMat);
    privacyPanel.position.set(0, 0.96, -0.605);
    privacyPanel.castShadow = true;
    group.add(privacyPanel);
    for (const clipX of [-0.9, 0.9]) {
      const clip = new three.Mesh(privacyClipGeo, clipBrassMat);
      clip.position.set(clipX, 0.79, -0.605);
      group.add(clip);
    }

    // Live shift-status accent strip on front-left desk apron + numbered station nameplate
    const initStatusMat =
      member?.shiftStatus === "clocked_in"
        ? statusActiveMat
        : member?.shiftStatus === "completed"
          ? statusDoneMat
          : statusOffMat;
    const statusBar = new three.Mesh(statusBarGeo, initStatusMat);
    statusBar.position.set(-0.82, 0.765, 0.635);
    group.add(statusBar);

    const stationNum = String(desk.index + 1).padStart(2, "0");
    const plateTex = createDeskNameplateTexture(
      three,
      stationNum,
      member ? member.firstName : "OPEN",
      member ? getMemberAccentColor(member.id) : "#64748B",
    );
    const nameplate = makeFaceBox(
      three,
      0.52,
      0.16,
      0.05,
      new three.MeshLambertMaterial({ map: plateTex }),
      oakTrimMat,
      4,
    );
    nameplate.position.set(0.88, 0.875, 0.49);
    nameplate.rotation.x = -0.22;
    group.add(nameplate);

    for (const [lx, lz, tilt] of legOffsets) {
      const leg = new three.Mesh(legGeo, legMat);
      leg.position.set(lx, 0.365, lz);
      leg.rotation.z = tilt;
      leg.castShadow = true;
      group.add(leg);
    }
    for (const sx of [-1.2, 1.2]) {
      const brace = new three.Mesh(legCrossGeo, legMat);
      brace.position.set(sx, 0.2, 0);
      group.add(brace);
    }

    // Desk mat, mechanical keyboard & sculpted wireless mouse
    const pad = new three.Mesh(padGeo, padMat);
    pad.position.set(0.06, 0.816, 0.18);
    group.add(pad);
    const mouse = new three.Mesh(mouseGeo, mouseMat);
    mouse.scale.set(0.84, 0.52, 1.3);
    mouse.position.set(0.54, 0.834, 0.19);
    group.add(mouse);

    // Upgraded 5-Star Ergonomic Office Chair!
    const chair = new three.Group();
    chair.position.set(0, 0, 0.94);
    for (let s = 0; s < 3; s += 1) {
      const star = new three.Mesh(starArmGeo, steelMat);
      star.position.y = 0.08;
      star.rotation.y = (Math.PI * s) / 3;
      chair.add(star);
    }
    for (let w = 0; w < 5; w += 1) {
      const wa = (Math.PI * 2 * w) / 5;
      const wheel = new three.Mesh(wheelGeo, bezelMat);
      wheel.position.set(Math.cos(wa) * 0.26, 0.036, Math.sin(wa) * 0.26);
      wheel.rotation.z = Math.PI / 2;
      chair.add(wheel);
    }
    const baseStem = new three.Mesh(stemGeo, steelMat);
    baseStem.position.y = 0.24;
    chair.add(baseStem);
    const seat = new three.Mesh(seatGeo, chairMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    chair.add(seat);
    const back = new three.Mesh(backGeo, chairMat);
    back.position.set(0, 0.77, 0.28);
    back.rotation.x = 0.08;
    back.castShadow = true;
    chair.add(back);
    const lumbar = new three.Mesh(lumbarGeo, chairTrimMat);
    lumbar.position.set(0, 0.68, 0.24);
    chair.add(lumbar);
    for (const ax of [-0.34, 0.34]) {
      const post = new three.Mesh(chairArmPostGeo, steelMat);
      post.position.set(ax, 0.54, 0.06);
      chair.add(post);
      const arm = new three.Mesh(chairArmPadGeo, bezelMat);
      arm.position.set(ax, 0.64, 0.04);
      chair.add(arm);
    }
    if (tier >= 3) {
      const headrest = new three.Mesh(headrestGeo, chairTrimMat);
      headrest.position.set(0, 1.15, 0.3);
      chair.add(headrest);
    }
    group.add(chair);

    const screenMat =
      member?.shiftStatus === "clocked_in"
        ? screenClockedInMat
        : member?.shiftStatus === "completed"
          ? screenDoneMat
          : screenOffMat;

    const deskScreens: THREE.Mesh[] = [];
    if (tier === 0) {
      const lapBase = new three.Mesh(lapBaseGeo, silverMat);
      lapBase.position.set(0, 0.828, 0.08);
      group.add(lapBase);
      const lapLid = new three.Mesh(lapLidGeo, bezelMat);
      lapLid.position.set(0, 1.05, -0.17);
      lapLid.rotation.x = -0.16;
      lapLid.castShadow = true;
      group.add(lapLid);
      const lapScreen = new three.Mesh(lapScrGeo, screenMat);
      lapScreen.position.set(0, 1.05, -0.145);
      lapScreen.rotation.x = -0.16;
      group.add(lapScreen);
      deskScreens.push(lapScreen);
    } else if (tier === 1) {
      const sBase = new three.Mesh(standBaseGeo, steelMat);
      sBase.position.set(0, 0.822, -0.28);
      group.add(sBase);
      const sNeck = new three.Mesh(standNeckGeo, steelMat);
      sNeck.position.set(0, 0.99, -0.32);
      sNeck.rotation.x = 0.12;
      group.add(sNeck);
      const mon = new three.Mesh(mon1Geo, bezelMat);
      mon.position.set(0, 1.26, -0.26);
      mon.castShadow = true;
      group.add(mon);
      const scr = new three.Mesh(scr1Geo, screenMat);
      scr.position.set(0, 1.26, -0.228);
      group.add(scr);
      deskScreens.push(scr);
      const kb = new three.Mesh(kbBaseGeo, bezelMat);
      kb.position.set(-0.04, 0.828, 0.17);
      group.add(kb);
      const keys = new three.Mesh(kbKeysGeo, keycapMat);
      keys.position.set(-0.04, 0.85, 0.17);
      group.add(keys);
      const mug = new three.Mesh(mugGeo, mugMat);
      mug.position.set(0.95, 0.895, 0.08);
      group.add(mug);
      const mugH = new three.Mesh(mugHandleGeo, mugMat);
      mugH.rotation.z = -Math.PI / 2;
      mugH.position.set(1.03, 0.895, 0.08);
      group.add(mugH);
    } else {
      if (tier >= 3) {
        // Tier 3-4: Curved 3-Segment Ultrawide + Vertical Portrait Coding Monitor!
        const uwCenter = new three.Group();
        uwCenter.position.set(-0.22, 1.26, -0.28);
        const uwMid = new three.Mesh(uwCenterGeo, bezelMat);
        uwMid.castShadow = true;
        uwCenter.add(uwMid);
        const uwMidScr = new three.Mesh(uwCenterScrGeo, screenMat);
        uwMidScr.position.z = 0.032;
        uwCenter.add(uwMidScr);
        deskScreens.push(uwMidScr);
        for (const side of [-1, 1] as const) {
          const wing = new three.Group();
          wing.position.set(side * 0.68, 0, 0.08);
          wing.rotation.y = -side * 0.28;
          const wm = new three.Mesh(uwWingGeo, bezelMat);
          wm.castShadow = true;
          wing.add(wm);
          const ws = new three.Mesh(uwWingScrGeo, screenMat);
          ws.position.z = 0.032;
          wing.add(ws);
          deskScreens.push(ws);
          uwCenter.add(wing);
        }
        group.add(uwCenter);

        const vertGrp = new three.Group();
        vertGrp.position.set(0.88, 1.3, -0.2);
        vertGrp.rotation.y = -0.34;
        const vm = new three.Mesh(vertMonGeo, bezelMat);
        vm.castShadow = true;
        vertGrp.add(vm);
        const vs = new three.Mesh(vertScrGeo, screenMat);
        vs.position.z = 0.031;
        vertGrp.add(vs);
        deskScreens.push(vs);
        group.add(vertGrp);

        const underGlow = new three.Mesh(underGlowGeo, rgbMat);
        underGlow.position.set(cx, OFFICE_FLOOR_Y + 0.68, cz - 0.56);
        highDetailGroup.add(underGlow);
      } else {
        for (const [mx, rotY] of [
          [-0.58, 0.2],
          [0.58, -0.2],
        ] as const) {
          const monGrp = new three.Group();
          monGrp.position.set(mx, 1.26, -0.24);
          monGrp.rotation.y = rotY;
          const m = new three.Mesh(mon2Geo, bezelMat);
          m.castShadow = true;
          monGrp.add(m);
          const s = new three.Mesh(scr2Geo, screenMat);
          s.position.z = 0.032;
          monGrp.add(s);
          deskScreens.push(s);
          group.add(monGrp);
        }
      }

      const sBase = new three.Mesh(standBaseGeo, steelMat);
      sBase.position.set(0, 0.822, -0.32);
      group.add(sBase);
      const sNeck = new three.Mesh(standNeckGeo, steelMat);
      sNeck.position.set(0, 1.0, -0.34);
      group.add(sNeck);

      const kb = new three.Mesh(kbBaseGeo, bezelMat);
      kb.position.set(-0.08, 0.828, 0.18);
      group.add(kb);
      const keys = new three.Mesh(kbKeysGeo, keycapMat);
      keys.position.set(-0.08, 0.85, 0.18);
      group.add(keys);

      // Articulated banker's desk lamp
      const lBase = new three.Mesh(lampBaseGeo, legMat);
      lBase.position.set(-1.14, 0.825, -0.32);
      group.add(lBase);
      const lStem = new three.Mesh(lampStemGeo, steelMat);
      lStem.position.set(-1.16, 0.98, -0.35);
      lStem.rotation.z = -0.18;
      group.add(lStem);
      const lArm = new three.Mesh(lampArmGeo, steelMat);
      lArm.position.set(-1.08, 1.18, -0.28);
      lArm.rotation.z = -0.65;
      group.add(lArm);
      const lampShade = new three.Mesh(lampShadeGeo, lampShadeMat);
      lampShade.position.set(-1.0, 1.22, -0.24);
      lampShade.rotation.z = 0.25;
      group.add(lampShade);

      // Balanced/High detail: under-desk RGB PC tower + cable management tray!
      const tower = new three.Mesh(pcTowerGeo, bezelMat);
      tower.position.set(cx + 0.94, OFFICE_FLOOR_Y + 0.32, cz - 0.12);
      tower.castShadow = true;
      balancedDetailGroup.add(tower);
      const rgb = new three.Mesh(pcRgbGeo, rgbMat);
      rgb.position.set(cx + 0.94, OFFICE_FLOOR_Y + 0.32, cz + 0.2);
      balancedDetailGroup.add(rgb);
      const cableTray = new three.Mesh(cableTrayGeo, steelMat);
      cableTray.position.set(cx, OFFICE_FLOOR_Y + 0.62, cz - 0.45);
      highDetailGroup.add(cableTray);

      if (tier >= 3) {
        const pot = new three.Mesh(potGeo, potMat);
        pot.position.set(-1.08, 0.89, 0.24);
        group.add(pot);
        // Sculpted multi-leaf potted succulent
        for (const [lx, ly, lz, sc] of [
          [-1.08, 1.04, 0.24, 1.0],
          [-1.16, 1.0, 0.2, 0.82],
          [-1.0, 1.0, 0.28, 0.82],
          [-1.08, 1.0, 0.16, 0.78],
        ] as const) {
          const lf = new three.Mesh(leafGeo, lx === -1.08 ? plantMat : plantDarkMat);
          lf.scale.setScalar(sc);
          lf.position.set(lx, ly, lz);
          group.add(lf);
        }
      }

      if (tier === 4) {
        // Sculpted 486h Golden Championship Cup + orbiting top star!
        const tGrp = new three.Group();
        tGrp.position.set(1.08, 0.85, 0.14);
        const tBase = new three.Mesh(trophyBaseGeo, bezelMat);
        tBase.position.y = 0.04;
        tGrp.add(tBase);
        const tCup = new three.Mesh(trophyCupGeo, goldMat);
        tCup.position.y = 0.18;
        tCup.castShadow = true;
        tGrp.add(tCup);
        const tStar = new three.Mesh(trophyStarGeo, goldMat);
        tStar.position.y = 0.38;
        tGrp.add(tStar);
        group.add(tGrp);
        trophies.push(tStar);
      }
    }

    if (member) {
      screenMeshesByMember.set(member.id, deskScreens);
      statusBarByMember.set(member.id, statusBar);
      const ring = new three.Mesh(
        ringGeo,
        new three.MeshBasicMaterial({
          color: "#FACC15",
          transparent: true,
          opacity: 0,
          side: three.DoubleSide,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.025, 0.25);
      group.add(ring);
      highlightRings.set(member.id, ring);

      const proxy = proxyKit.create(
        "interactKind",
        "desk",
        "interactId",
        member.id,
        3.0,
        1.7,
        2.2,
        cx,
        OFFICE_FLOOR_Y + 0.85,
        cz + 0.25,
      );
      parent.add(proxy);
      interactables.push(proxy);
    }

    parent.add(group);
  }

  // Twin-Pod Shared Oak Cable-Spine & Planter Bridges joining Front West (#04/#05) & East (#06/#07) Pods
  const bridgePairs: ReadonlyArray<[number, number]> = [
    [3, 4],
    [5, 6],
  ];
  const bridgeBodyGeo = new three.BoxGeometry(0.34, 0.74, 1.18);
  const bridgeTopGeo = new three.BoxGeometry(0.38, 0.06, 1.24);
  const planterBoxGeo = new three.BoxGeometry(0.28, 0.16, 0.84);
  const bladeGeo = new three.ConeGeometry(0.045, 0.28, 5);
  for (const [iA, iB] of bridgePairs) {
    const dA = desks[iA];
    const dB = desks[iB];
    if (!dA || !dB) continue;
    const midX = to3dX((dA.x + dA.w + dB.x) * 0.5);
    const midZ = to3dZ(dA.y + dA.h * 0.5);
    const bridge = new three.Group();
    bridge.position.set(midX, OFFICE_FLOOR_Y, midZ);
    const body = new three.Mesh(bridgeBodyGeo, oakTrimMat);
    body.position.y = 0.37;
    body.castShadow = true;
    bridge.add(body);
    const cap = new three.Mesh(bridgeTopGeo, oakMat);
    cap.position.y = 0.77;
    bridge.add(cap);
    const box = new three.Mesh(planterBoxGeo, bezelMat);
    box.position.y = 0.88;
    bridge.add(box);
    for (let b = -2; b <= 2; b += 1) {
      const blade = new three.Mesh(bladeGeo, b % 2 === 0 ? plantMat : plantDarkMat);
      blade.position.set((b % 2) * 0.04, 1.07, b * 0.15);
      blade.rotation.z = b * 0.06;
      bridge.add(blade);
    }
    parent.add(bridge);
  }

  function updateDeskStatus(memberId: string, shiftStatus: WorldShiftStatus) {
    const meshes = screenMeshesByMember.get(memberId);
    if (meshes) {
      const mat =
        shiftStatus === "clocked_in"
          ? screenClockedInMat
          : shiftStatus === "completed"
            ? screenDoneMat
            : screenOffMat;
      for (const m of meshes) m.material = mat;
    }
    const bar = statusBarByMember.get(memberId);
    if (bar) {
      bar.material =
        shiftStatus === "clocked_in"
          ? statusActiveMat
          : shiftStatus === "completed"
            ? statusDoneMat
            : statusOffMat;
    }
  }

  return {
    interactables,
    trophies,
    lampShadeMat,
    highlightRings,
    balancedDetailGroup,
    highDetailGroup,
    updateDeskStatus,
  };
}
