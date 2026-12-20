import { isEditableElement } from "@/lib/world/engine/engine-input";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { snapshotFpsFrame } from "@/lib/world/fps/fps-sim";

interface KeyboardLockNavigator {
  keyboard?: {
    lock?: (keys?: string[]) => Promise<void>;
    unlock?: () => void;
  };
}

const LOCKED_BROWSER_KEYS = [
  "KeyW", "KeyA", "KeyS", "KeyD", "KeyR", "KeyQ", "KeyB", "KeyG", "KeyF", "KeyC",
  "Tab", "Space", "ControlLeft", "ShiftLeft", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5",
];

/** Attaches desktop Pointer Lock + customizable keybinds exclusively when FPS match is active. */
export function attachFpsInputs(ctx: EngineContext): () => void {
  const canvas = ctx.renderer.domElement;

  const clearFpsHeldInputs = () => {
    ctx.fps.mouseFireHeld = false;
    ctx.fps.mouseFireQueued = false;
    ctx.fps.keysDown.clear();
    ctx.fps.touch.moveX = 0;
    ctx.fps.touch.moveZ = 0;
    ctx.fps.touch.fireHeld = false;
    ctx.fps.touch.fireQueued = false;
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!ctx.fps.match || document.pointerLockElement !== canvas) return;
    const self = ctx.fps.match.combatants[0];
    const sensBase = 0.0022 * ctx.fps.controls.mouseSensitivity;
    const sens = self?.scoped ? sensBase * ctx.fps.controls.adsSensitivityMult : sensBase;
    ctx.fps.pendingLookX -= e.movementX * sens;
    ctx.fps.pendingLookY += (ctx.fps.controls.invertY ? 1 : -1) * e.movementY * sens;
  };

  const onMouseDown = (e: MouseEvent) => {
    if (!ctx.fps.match) return;
    if (document.pointerLockElement !== canvas) return;
    if (e.button === 0) {
      e.preventDefault();
      ctx.fps.mouseFireHeld = true;
      ctx.fps.mouseFireQueued = true;
    } else if (e.button === 2) {
      e.preventDefault();
      ctx.fps.scopeQueued = true;
    }
  };

  const onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) ctx.fps.mouseFireHeld = false;
  };

  const onContextMenu = (e: MouseEvent) => {
    if (ctx.fps.match) e.preventDefault();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!ctx.fps.match || isEditableElement(e.target)) return;
    const locked = document.pointerLockElement === canvas;
    if (!ctx.isCompactDevice && !locked) return;

    const kb = ctx.fps.controls.keybinds;
    // Prevent browser shortcuts (Ctrl+W/R/A/S/D, Tab, Space scroll, Alt menus) while playing FPS!
    if (
      e.ctrlKey ||
      e.altKey ||
      e.code === kb.forward ||
      e.code === kb.backward ||
      e.code === kb.left ||
      e.code === kb.right ||
      e.code === kb.jump ||
      e.code === kb.sprint ||
      e.code === kb.crouch ||
      e.code === "KeyC" ||
      e.code === kb.reload ||
      e.code === kb.quickSwitch ||
      e.code === kb.throwHe ||
      e.code === kb.throwFlash ||
      e.code === kb.scoreboard ||
      e.code === "Digit1" ||
      e.code === "Digit2" ||
      e.code === "Digit3" ||
      e.code === "Digit4" ||
      e.code === "Digit5"
    ) {
      e.preventDefault();
    }

    ctx.fps.keysDown.add(e.code);
    if (e.code === "ShiftRight" && kb.sprint === "ShiftLeft") ctx.fps.keysDown.add("ShiftLeft");
    if (e.repeat) return;

    if (e.code === kb.jump) ctx.fps.jumpQueued = true;
    else if (e.code === kb.reload) ctx.fps.reloadQueued = true;
    else if (e.code === kb.quickSwitch) ctx.fps.quickSwitchQueued = true;
    else if (e.code === kb.throwHe || e.code === "Digit4") ctx.fps.throwHeQueued = true;
    else if (e.code === kb.throwFlash || e.code === "Digit5") ctx.fps.throwFlashQueued = true;
    else if (e.code === "Digit1") ctx.fps.switchSlotQueued = 1;
    else if (e.code === "Digit2") ctx.fps.switchSlotQueued = 2;
    else if (e.code === "Digit3") ctx.fps.switchSlotQueued = 3;
  };

  const onKeyUp = (e: KeyboardEvent) => {
    ctx.fps.keysDown.delete(e.code);
    if (e.code === "ShiftRight") ctx.fps.keysDown.delete("ShiftLeft");
  };

  const onPointerLockChange = () => {
    if (!ctx.fps.match) return;
    const locked = document.pointerLockElement === canvas;
    ctx.fps.match.pointerLocked = locked;
    const nav = navigator as KeyboardLockNavigator;
    try {
      if (locked) void nav.keyboard?.lock?.(LOCKED_BROWSER_KEYS)?.catch(() => undefined);
      else nav.keyboard?.unlock?.();
    } catch {
      // Keyboard Lock API unsupported
    }
    if (!locked) clearFpsHeldInputs();
    const frame = snapshotFpsFrame(ctx.fps.match);
    ctx.fps.frame = frame;
    ctx.state.onFpsFrameChange?.(frame);
  };

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearFpsHeldInputs);
  canvas.addEventListener("contextmenu", onContextMenu);
  document.addEventListener("pointerlockchange", onPointerLockChange);

  return () => {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", clearFpsHeldInputs);
    canvas.removeEventListener("contextmenu", onContextMenu);
    document.removeEventListener("pointerlockchange", onPointerLockChange);
  };
}
