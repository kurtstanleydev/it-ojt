import { cancelWalkTargets } from "@/lib/world/engine/engine-path-trail";
import { actOnInteriorStation, sitOnLounge, startInteriorWalk, startOutdoorWalk, triggerJump, triggerNearbyInteract } from "@/lib/world/engine/engine-stations";
import { dismountVehicle, honkActiveVehicle, mountMotorcycle, setActiveMotorcycleDriveMode, shiftActiveMotorcycleGear, toggleActiveMotorcycleFeature, toggleActiveMotorcycleHighBeam, toggleActiveMotorcycleShiftAssist, toggleActiveMotorcycleSignal } from "@/lib/world/engine/engine-vehicles";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { getZoneInteractDistance, OUTDOOR_WORLD_BOUNDS, WORLD_ZONES, type NearbyInteractable } from "@/lib/world/layout";
import { playDeskCustomizeSfx } from "@/lib/world/sfx-desk";
import { from3dX, from3dZ } from "@/lib/world/three-room";
import { getInteriorStationDistance } from "@/lib/world/three-shop-interiors";

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function clearTransientInputs(ctx: EngineContext) {
  ctx.keys.clear();
  ctx.virtualMove.x = 0;
  ctx.virtualMove.y = 0;
  ctx.virtualThrottle = 0;
  ctx.virtualBrake = 0;
  ctx.virtualDrift = 0;
  ctx.virtualSteer = 0;
  ctx.virtualBomba = 0;
  ctx.activePointers.clear();
  ctx.dragState = null;
  ctx.renderer.domElement.style.cursor = "grab";
}

export function attachEngineInputs(ctx: EngineContext): () => void {
  function updatePointerNdc(clientX: number, clientY: number) {
    const rect = ctx.renderer.domElement.getBoundingClientRect();
    ctx.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ctx.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function onPointerDown(e: PointerEvent) {
    if (ctx.fps.match) return;
    if (ctx.state.cameraMode === "first-person" && e.button === 2 && !ctx.state.isModalOpen) {
      e.preventDefault();
      ctx.renderer.domElement.requestPointerLock?.();
      return;
    }
    ctx.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      ctx.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic or detached pointers.
    }

    if (ctx.activePointers.size === 2) {
      const pts = Array.from(ctx.activePointers.values());
      const p0 = pts[0];
      const p1 = pts[1];
      if (p0 && p1) {
        ctx.pinchStartDist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        ctx.pinchStartZoom = ctx.orbit.targetDistance;
      }
      ctx.dragState = null;
      return;
    }

    if (ctx.activePointers.size === 1) {
      ctx.dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        dragged: false,
      };
    }
  }

  function onPointerMove(e: PointerEvent) {
    if (ctx.fps.match) return;
    // Direct raw mouselook when Pointer Lock is active in First-Person View
    if (
      ctx.state.cameraMode === "first-person" &&
      document.pointerLockElement === ctx.renderer.domElement
    ) {
      ctx.fpCam.targetYaw -= e.movementX * 0.0024;
      ctx.fpCam.targetPitch = Math.max(
        -1.12,
        Math.min(1.15, ctx.fpCam.targetPitch - e.movementY * 0.0022),
      );
      return;
    }
    if (ctx.activePointers.has(e.pointerId)) {
      ctx.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (ctx.activePointers.size === 2 && ctx.pinchStartDist > 10) {
      ctx.arrivalEndMs = 0;
      const pts = Array.from(ctx.activePointers.values());
      const p0 = pts[0];
      const p1 = pts[1];
      if (p0 && p1) {
        const dist = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        const ratio = ctx.pinchStartDist / Math.max(10, dist);
        const minD = ctx.activeInterior ? ctx.activeInterior.cameraConfig.minDist : 5;
        const maxD = ctx.activeInterior ? ctx.activeInterior.cameraConfig.maxDist : 56;
        ctx.orbit.targetDistance = Math.max(
          minD,
          Math.min(maxD, ctx.pinchStartZoom * ratio),
        );
      }
      return;
    }

    if (ctx.dragState && ctx.dragState.pointerId === e.pointerId) {
      const dx = e.clientX - ctx.dragState.lastX;
      const dy = e.clientY - ctx.dragState.lastY;
      if (
        Math.hypot(e.clientX - ctx.dragState.startX, e.clientY - ctx.dragState.startY) >
        7
      ) {
        ctx.dragState.dragged = true;
      }
      if (ctx.dragState.dragged) {
        ctx.arrivalEndMs = 0;
        if (!ctx.activeInterior && ctx.activeDeskShowcase) {
          ctx.activeDeskShowcase.yawOffset = Math.max(-1.45, Math.min(1.45, ctx.activeDeskShowcase.yawOffset - dx * 0.0075));
          ctx.activeDeskShowcase.pitchOffset = Math.max(-0.22, Math.min(0.45, ctx.activeDeskShowcase.pitchOffset + dy * 0.0055));
          ctx.renderer.domElement.style.cursor = "grabbing";
          ctx.dragState.lastX = e.clientX; ctx.dragState.lastY = e.clientY;
          return;
        }
        if (ctx.state.cameraMode === "first-person") {
          ctx.fpCam.targetYaw -= dx * 0.0052;
          ctx.fpCam.targetPitch = Math.max(-1.12, Math.min(1.15, ctx.fpCam.targetPitch - dy * 0.0044));
        } else if (ctx.activeInterior) {
          ctx.orbit.targetYaw = Math.max(-1.08, Math.min(1.08, ctx.orbit.targetYaw - dx * 0.007));
          ctx.orbit.targetPitch = Math.max(0.32, Math.min(1.18, ctx.orbit.targetPitch + dy * 0.0058));
        } else {
          ctx.orbit.targetYaw -= dx * 0.007;
          ctx.orbit.targetPitch = Math.max(0.18, Math.min(1.32, ctx.orbit.targetPitch + dy * 0.0058));
        }
        ctx.renderer.domElement.style.cursor = "grabbing";
      }
      ctx.dragState.lastX = e.clientX;
      ctx.dragState.lastY = e.clientY;
      return;
    }

    // Throttled non-recursive proxy hover check (<= 15Hz, ~22 simple boxes!)
    if (e.pointerType === "mouse") {
      const now = performance.now();
      if (now - ctx.lastHoverRaycastMs < 65) return;
      ctx.lastHoverRaycastMs = now;

      updatePointerNdc(e.clientX, e.clientY);
      ctx.raycaster.setFromCamera(ctx.pointerNdc, ctx.camera);
      if (ctx.activeInterior) {
        const hits = ctx.raycaster.intersectObjects(
          ctx.activeInterior.interactables,
          false,
        );
        ctx.hoveredDeskId = null;
        ctx.renderer.domElement.style.cursor = hits.length > 0 ? "pointer" : "grab";
        return;
      }
      const hits = ctx.raycaster.intersectObjects(ctx.allHitProxies, false);
      const first = hits[0]?.object;
      if (first?.userData.interactKind === "desk") {
        ctx.hoveredDeskId = String(first.userData.interactId);
        ctx.renderer.domElement.style.cursor = "pointer";
      } else if (
        first?.userData.interactKind === "zone" ||
        first?.userData.interactKind === "bike" ||
        first?.userData.interactKind === "npc"
      ) {
        ctx.hoveredDeskId = null;
        ctx.renderer.domElement.style.cursor = "pointer";
      } else {
        ctx.hoveredDeskId = null;
        ctx.renderer.domElement.style.cursor = "grab";
      }
    }
  }

  function onPointerUp(e: PointerEvent) {
    ctx.activePointers.delete(e.pointerId);
    if (ctx.activePointers.size < 2) ctx.pinchStartDist = 0;
    if (ctx.activePointers.size === 1 && !ctx.dragState) {
      const rem = ctx.activePointers.entries().next().value;
      if (rem) {
        const [remId, pt] = rem;
        ctx.dragState = { pointerId: remId, startX: pt.x, startY: pt.y, lastX: pt.x, lastY: pt.y, dragged: true };
      }
      return;
    }
    if (!ctx.dragState || ctx.dragState.pointerId !== e.pointerId) return;
    const wasClick = !ctx.dragState.dragged;
    ctx.dragState = null;
    ctx.renderer.domElement.style.cursor = "grab";
    if (ctx.fps.match || !wasClick) return;

    if (!ctx.activeInterior && ctx.activeDeskShowcase) {
      const fx = ctx.desks3d.boopDesk(ctx.activeDeskShowcase.memberId);
      if (fx) {
        ctx.vfx.spawnDeskSparkle(fx.sparkX, fx.sparkY, fx.sparkZ, fx.sparkColor, fx.sparkCount);
        playDeskCustomizeSfx("boop");
      }
      return;
    }

    updatePointerNdc(e.clientX, e.clientY);
    ctx.raycaster.setFromCamera(ctx.pointerNdc, ctx.camera);

    // Inside Animal Crossing Shop Interior click handling (stations + click-to-walk floor!)
    if (ctx.activeInterior) {
      if (ctx.activeWorkoutStation) return;
      const iHits = ctx.raycaster.intersectObjects(
        ctx.activeInterior.interactables,
        false,
      );
      const hitStationId = iHits[0]?.object.userData.interiorId;
      if (typeof hitStationId === "string") {
        const st = ctx.activeInterior.stations.find((s) => s.id === hitStationId);
        if (st) {
          const { dist, limit } = getInteriorStationDistance(
            ctx.interiorPlayer.x,
            ctx.interiorPlayer.z,
            st,
          );
          if (dist <= limit + 0.3) {
            actOnInteriorStation(ctx, st);
          } else {
            startInteriorWalk(ctx, st.interactX, st.interactZ, st);
          }
          return;
        }
      }
      const fHits = ctx.raycaster.intersectObject(ctx.activeInterior.floorMesh, false);
      const pt = fHits[0]?.point;
      if (pt) {
        const b = ctx.activeInterior.bounds;
        const tx = Math.max(b.minX, Math.min(b.maxX, pt.x));
        const tz = Math.max(b.minZ, Math.min(b.maxZ, pt.z));
        startInteriorWalk(ctx, tx, tz);
      }
      return;
    }

    // Do not hijack active mini-games (Go-Kart / Racquet) with canvas click-to-walk!
    if (ctx.activeKartRace || ctx.activeRacquetFrame?.active) return;

    const objHits = ctx.raycaster.intersectObjects(ctx.allHitProxies, false);
    const hitObj = objHits[0]?.object;

    if (hitObj?.userData.interactKind === "npc") {
      const npcId = String(hitObj.userData.interactId);
      const npcPos = ctx.townNpcs.getNpcPosition(npcId);
      if (npcPos) {
        const target: NearbyInteractable = {
          kind: "npc",
          id: npcId,
          label: `Talk to ${npcPos.name}`,
          hint: npcPos.roleTitle,
          dist: 0,
        };
        const dist = Math.hypot(ctx.selfAvatar.x - npcPos.wx, ctx.selfAvatar.y - npcPos.wy);
        if (dist < 130) {
          ctx.townNpcs.talkToNpc(npcId, ctx.selfAvatar.x, ctx.selfAvatar.y, ctx.currentSky.phase);
          ctx.state.onInteract(target);
        } else {
          startOutdoorWalk(ctx, npcPos.wx, npcPos.wy, target);
        }
        return;
      }
    }

    if (hitObj?.userData.interactKind === "bike") {
      const bikeId = String(hitObj.userData.interactId);
      const bike = ctx.outdoors.getRideableBikes().find((b) => b.id === bikeId && !b.claimed);
      if (bike) {
        const target: NearbyInteractable = {
          kind: "bike",
          id: bike.id,
          label: `Ride ${bike.displayName}`,
          hint: "Rideable",
          dist: 0,
        };
        const dist = Math.hypot(ctx.selfAvatar.x - bike.wx, ctx.selfAvatar.y - bike.wy);
        if (dist < 110) {
          mountMotorcycle(ctx, bike.id);
        } else {
          startOutdoorWalk(ctx, bike.wx, bike.wy, target);
        }
        return;
      }
    }

    if (hitObj?.userData.interactKind === "zone") {
      const zoneId = String(hitObj.userData.interactId);
      if (zoneId === "pandesal-cart") {
        const pose = ctx.outdoors.getPandesalVendorPose();
        const target: NearbyInteractable = {
          kind: "zone",
          id: "pandesal-cart",
          label: "Buy Malunggay Pandesal",
          hint: "Mainit! ₱2 lang!",
          dist: 0,
        };
        const dist = Math.hypot(ctx.selfAvatar.x - pose.wx, ctx.selfAvatar.y - pose.wy);
        if (dist < 165) ctx.state.onInteract(target);
        else startOutdoorWalk(ctx, pose.wx, pose.wy, target);
        return;
      }
      const zone = WORLD_ZONES.find((z) => z.id === zoneId);
      if (zone) {
        const target: NearbyInteractable = { kind: "zone", id: zone.id, label: zone.label, hint: zone.shortHint, dist: 0 };
        const { dist, limit } = getZoneInteractDistance(ctx.selfAvatar.x, ctx.selfAvatar.y, zone, 135);
        const directOk = zone.interactPadding !== undefined
          ? dist <= limit + 35
          : dist < limit && ctx.outdoorPathfinder.hasClearLine(ctx.selfAvatar.x, ctx.selfAvatar.y, zone.interactPoint.x, zone.interactPoint.y);
        if (directOk) {
          if (zone.id === "lounge") sitOnLounge(ctx);
          else ctx.state.onInteract(target);
        } else {
          startOutdoorWalk(ctx, zone.interactPoint.x, zone.interactPoint.y, target);
        }
        return;
      }
    }

    if (hitObj?.userData.interactKind === "desk") {
      const memberId = String(hitObj.userData.interactId);
      const desk = ctx.state.desks.find((d) => d.memberId === memberId);
      const member = ctx.state.memberById.get(memberId);
      if (desk && member) {
        const target: NearbyInteractable = {
          kind: "desk", id: member.id, label: `${member.firstName}'s Desk`,
          hint: `${member.totalRenderedHours.toFixed(1)}h / ${member.requiredHours}h`, dist: 0,
        };
        const dist = Math.hypot(ctx.selfAvatar.x - desk.interactX, ctx.selfAvatar.y - desk.interactY);
        if (dist < 135 && ctx.outdoorPathfinder.hasClearLine(ctx.selfAvatar.x, ctx.selfAvatar.y, desk.interactX, desk.interactY)) {
          ctx.state.onInteract(target);
        } else {
          startOutdoorWalk(ctx, desk.interactX, desk.interactY, target);
        }
        return;
      }
    }

    // Do not hijack motorcycle steering with accidental floor click-to-walk!
    if (ctx.activeVehicle?.kind === "motorcycle") return;

    const floorHits = ctx.raycaster.intersectObjects(ctx.floorTargets, false);
    const pt = floorHits[0]?.point;
    if (pt) {
      const wx = Math.max(
        OUTDOOR_WORLD_BOUNDS.minX,
        Math.min(OUTDOOR_WORLD_BOUNDS.maxX, from3dX(pt.x)),
      );
      const wy = Math.max(
        OUTDOOR_WORLD_BOUNDS.minY,
        Math.min(OUTDOOR_WORLD_BOUNDS.maxY, from3dZ(pt.z)),
      );
      startOutdoorWalk(ctx, wx, wy);
    }
  }

  function onWheel(e: WheelEvent) {
    if (ctx.state.isModalOpen) return;
    e.preventDefault();
    ctx.arrivalEndMs = 0;
    const maxD = ctx.activeInterior ? ctx.activeInterior.cameraConfig.maxDist : 56;
    const minD = ctx.activeInterior ? ctx.activeInterior.cameraConfig.minDist : 5;
    const step = Math.max(1.0, ctx.orbit.targetDistance * 0.14);
    ctx.orbit.targetDistance = Math.max(minD, Math.min(maxD, ctx.orbit.targetDistance + (e.deltaY > 0 ? 1 : -1) * step));
  }

  const PHYSICAL_KEY_MAP: Record<string, string> = { KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d", Space: " ", ShiftLeft: "shift", ShiftRight: "shift" };
  const mapPhysicalKey = (e: KeyboardEvent) => PHYSICAL_KEY_MAP[e.code] ?? e.key.toLowerCase();

  function onKeyDown(e: KeyboardEvent) {
    if (ctx.fps.match || e.metaKey || e.altKey) return;
    if (ctx.state.isModalOpen || isEditableElement(e.target)) return;
    const key = mapPhysicalKey(e);
    if (key === " ") {
      e.preventDefault();
      if (ctx.activeVehicle?.kind === "motorcycle" || ctx.activeKartRace) {
        cancelWalkTargets(ctx);
        ctx.keys.add(" ");
      } else if (ctx.activeVehicle?.kind === "jeepney") {
        honkActiveVehicle(ctx);
      } else {
        triggerJump(ctx);
      }
      return;
    }
    if ((key === "f" || key === "p") && ctx.activeVehicle) {
      e.preventDefault();
      dismountVehicle(ctx);
      return;
    }
    if (key === "h" && ctx.activeVehicle) {
      e.preventDefault();
      honkActiveVehicle(ctx);
      return;
    }
    if (ctx.activeVehicle?.kind === "motorcycle") {
      // Note: `V` First-Person POV toggle is handled uniformly by useWorldSessionEffects so it never double-toggles.
      if (key === "b") { e.preventDefault(); ctx.keys.add("b"); return; }
      if (key === "e") { e.preventDefault(); shiftActiveMotorcycleGear(ctx, 1); return; }
      if (key === "q") { e.preventDefault(); shiftActiveMotorcycleGear(ctx, -1); return; }
      if (key === "z") { e.preventDefault(); toggleActiveMotorcycleSignal(ctx, "left"); return; }
      if (key === "c") { e.preventDefault(); toggleActiveMotorcycleSignal(ctx, "right"); return; }
      if (key === "l") { e.preventDefault(); toggleActiveMotorcycleHighBeam(ctx); return; }
      if (key === "x") { e.preventDefault(); toggleActiveMotorcycleFeature(ctx); return; }
      if (key === "g") { e.preventDefault(); toggleActiveMotorcycleShiftAssist(ctx); return; }
      if (key === "n") {
        if (ctx.motoMontage) return;
        e.preventDefault();
        setActiveMotorcycleDriveMode(ctx, ctx.activeVehicle.drivetrain.driveMode === "N" ? "D" : "N");
        return;
      }
      if (key === "r") {
        e.preventDefault();
        setActiveMotorcycleDriveMode(ctx, ctx.activeVehicle.drivetrain.driveMode === "R" ? "D" : "R");
        return;
      }
    }
    if (ctx.activeKartRace) {
      if (key === "e" || key === "f" || key === "enter" || key === "q") {
        e.preventDefault();
        ctx.keys.add(key);
        return;
      }
    }
    if (key === "e" && ctx.currentNearby) {
      e.preventDefault();
      triggerNearbyInteract(ctx);
      return;
    }
    if (
      key === "shift" || key === "w" || key === "a" || key === "s" || key === "d" ||
      key === "arrowup" || key === "arrowdown" || key === "arrowleft" || key === "arrowright"
    ) {
      if (key !== "shift") { e.preventDefault(); cancelWalkTargets(ctx); }
      ctx.keys.add(key);
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    ctx.keys.delete(mapPhysicalKey(e));
    ctx.keys.delete(e.key.toLowerCase());
  }
  function onBlur() { clearTransientInputs(ctx); }
  function onContextMenu(e: MouseEvent) {
    if (ctx.state.cameraMode === "first-person") e.preventDefault();
  }

  const dom = ctx.renderer.domElement;
  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerUp);
  dom.addEventListener("contextmenu", onContextMenu);
  dom.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return () => {
    dom.removeEventListener("pointerdown", onPointerDown);
    dom.removeEventListener("pointermove", onPointerMove);
    dom.removeEventListener("pointerup", onPointerUp);
    dom.removeEventListener("pointercancel", onPointerUp);
    dom.removeEventListener("contextmenu", onContextMenu);
    dom.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
  };
}
