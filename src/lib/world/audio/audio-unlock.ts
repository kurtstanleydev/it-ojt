import { setWorldSoundscape } from "@/lib/world/sfx";
import type { WorldSoundscape } from "@/lib/world/types";

/**
 * Starts the requested world soundscape immediately and attaches a lightweight
 * one-shot user-gesture listener so autoplay-restricted browsers unlock Web Audio
 * on the player's very first tap, click, or key press.
 */
export function bindWorldSoundscapeWithUnlock(mode: WorldSoundscape): () => void {
  setWorldSoundscape(mode);
  if (mode === "off" || typeof window === "undefined") {
    return () => setWorldSoundscape("off");
  }

  let unlocked = false;
  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    setWorldSoundscape(mode);
    cleanupListeners();
  };
  const cleanupListeners = () => {
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
    window.removeEventListener("touchstart", unlock, true);
  };

  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true, passive: true });
  window.addEventListener("touchstart", unlock, { capture: true, passive: true });

  return () => {
    cleanupListeners();
    setWorldSoundscape("off");
  };
}
