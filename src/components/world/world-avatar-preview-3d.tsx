"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ThreeAvatarRig } from "@/lib/world/three-avatar";
import type { WorldAvatarStyle } from "@/lib/world/types";

interface WorldAvatarPreview3DProps {
  style: WorldAvatarStyle;
  heightClass?: string;
  lowPower?: boolean;
}

/**
 * Lightweight, drag-to-spin live 3D Three.js Avatar Turntable Studio.
 * Auto-frames tall hats/wheelchairs cleanly, supports Front/Back quick views,
 * throttles in low-power / Potato mode, and disposes its WebGL context on unmount.
 */
export function WorldAvatarPreview3D({
  style,
  heightClass = "h-40",
  lowPower = false,
}: WorldAvatarPreview3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const styleRef = useRef(style);
  const rigRef = useRef<ThreeAvatarRig | null>(null);
  const yawRef = useRef(0.28);
  const targetYawRef = useRef<number | null>(null);
  const dragRef = useRef<{ id: number; lastX: number } | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const autoSpinRef = useRef(true);
  const [previewPose, setPreviewPose] = useState<"idle" | "walk" | "wave">("idle");
  const previewPoseRef = useRef<"idle" | "walk" | "wave">("idle");

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    previewPoseRef.current = previewPose;
  }, [previewPose]);

  useEffect(() => {
    styleRef.current = style;
    rigRef.current?.applyStyle(style);
  }, [style]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | null = null;

    async function boot() {
      const [three, avatarMod] = await Promise.all([
        import("three"),
        import("@/lib/world/three-avatar"),
      ]);
      if (cancelled || !host) return;

      const renderer = new three.WebGLRenderer({
        antialias: !lowPower,
        alpha: true,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(
        lowPower ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.75),
      );
      renderer.outputColorSpace = three.SRGBColorSpace;
      const rect = host.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      host.appendChild(renderer.domElement);

      const scene = new three.Scene();
      const camera = new three.PerspectiveCamera(34, w / h, 0.1, 20);
      camera.position.set(0, 1.12, 3.25);
      camera.lookAt(0, 0.82, 0);

      scene.add(new three.HemisphereLight("#FFFFFF", "#CBD5E1", 1.6));
      const key = new three.DirectionalLight("#FFF8EE", 1.35);
      key.position.set(2.4, 3.6, 2.8);
      scene.add(key);
      if (!lowPower) {
        const rim = new three.DirectionalLight("#93C5FD", 0.72);
        rim.position.set(-2.2, 2.0, -2.4);
        scene.add(rim);
      }

      const plinthGeo = new three.CylinderGeometry(0.7, 0.76, 0.08, lowPower ? 16 : 28);
      const plinthMat = new three.MeshStandardMaterial({
        color: "#E2E8F0",
        roughness: 0.72,
        metalness: 0.08,
      });
      const plinth = new three.Mesh(plinthGeo, plinthMat);
      plinth.position.y = -0.04;
      scene.add(plinth);

      const kit = avatarMod.createAvatarSharedKit(three);
      const rig = avatarMod.createThreeAvatarRig(three, kit, styleRef.current);
      scene.add(rig.root);
      rigRef.current = rig;

      const ro = new ResizeObserver((entries) => {
        const cr = entries[0]?.contentRect;
        if (!cr || cr.width < 20 || cr.height < 20) return;
        const rw = Math.round(cr.width);
        const rh = Math.round(cr.height);
        camera.aspect = rw / rh;
        camera.updateProjectionMatrix();
        renderer.setSize(rw, rh, false);
      });
      ro.observe(host);

      let prevMs = performance.now();
      let lastDrawMs = 0;
      const minFrameMs = lowPower ? 42 : 16;

      const tick = (nowMs: number) => {
        if (cancelled) return;
        rafId = window.requestAnimationFrame(tick);
        if (document.visibilityState === "hidden") return;
        if (nowMs - lastDrawMs < minFrameMs) return;
        lastDrawMs = nowMs;

        const dt = Math.min(0.05, Math.max(0.008, (nowMs - prevMs) / 1000));
        prevMs = nowMs;

        const st = styleRef.current;
        const hasTallHat =
          st.accessory === "crown" ||
          st.accessory === "sprout" ||
          st.accessory === "sunhat" ||
          st.hairStyle === "afro";
        const isTall = st.heightPreset === "tall";
        const isWheelchair = st.mobility === "wheelchair";
        const targetZ = (isTall ? 3.55 : isWheelchair ? 3.45 : 3.15) + (hasTallHat ? 0.34 : 0);
        const targetLookY = isTall ? 0.96 : isWheelchair ? 0.88 : 0.82;
        camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 8);
        camera.position.y += (targetLookY + 0.28 - camera.position.y) * Math.min(1, dt * 8);
        camera.lookAt(0, targetLookY, 0);

        if (targetYawRef.current !== null) {
          let diff = targetYawRef.current - yawRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          yawRef.current += diff * Math.min(1, dt * 11);
          if (Math.abs(diff) < 0.015) {
            yawRef.current = targetYawRef.current;
            targetYawRef.current = null;
          }
        } else if (!dragRef.current && autoSpinRef.current) {
          yawRef.current += dt * 0.42;
        }

        rig.root.rotation.y = yawRef.current;
        const pose = previewPoseRef.current;
        rig.updatePose({
          isMoving: pose === "walk" || isWheelchair,
          isSprinting: false,
          walkPhase: (nowMs / 1000) * 5.2,
          jumpY: 0,
          isSittingDesk: false,
          isSittingSpot: null,
          activeEmote: pose === "wave" ? "wave" : null,
          nowSec: nowMs / 1000,
          dt,
          reducedMotion: false,
        });
        renderer.render(scene, camera);
      };
      rafId = window.requestAnimationFrame(tick);

      cleanup = () => {
        window.cancelAnimationFrame(rafId);
        ro.disconnect();
        rigRef.current = null;
        rig.dispose();
        kit.dispose();
        plinthGeo.dispose();
        plinthMat.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    void boot();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [lowPower]);

  function snapAngle(angle: number) {
    setAutoSpin(false);
    targetYawRef.current = angle;
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-border bg-subtle/60 ${heightClass}`}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        targetYawRef.current = null;
        dragRef.current = { id: e.pointerId, lastX: e.clientX };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current || dragRef.current.id !== e.pointerId) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        yawRef.current += dx * 0.014;
      }}
      onPointerUp={(e) => {
        if (dragRef.current?.id === e.pointerId) dragRef.current = null;
      }}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
    >
      <div ref={hostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="absolute right-1.5 bottom-1.5 left-1.5 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 rounded-full border border-border/80 bg-surface/92 p-0.5">
          <button
            type="button"
            onClick={() => snapAngle(0)}
            className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold text-foreground hover:bg-subtle"
          >
            Front
          </button>
          <button
            type="button"
            onClick={() => snapAngle(Math.PI * 0.5)}
            className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold text-foreground hover:bg-subtle"
          >
            Side
          </button>
          <button
            type="button"
            onClick={() => snapAngle(Math.PI)}
            className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold text-foreground hover:bg-subtle"
          >
            Back
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setPreviewPose((p) => (p === "idle" ? "walk" : p === "walk" ? "wave" : "idle"))
            }
            title="Test avatar animation pose"
            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium transition-colors ${
              previewPose !== "idle"
                ? "border-primary/40 bg-surface/92 text-primary"
                : "border-border/80 bg-surface/92 text-muted-foreground"
            }`}
          >
            {previewPose === "walk" ? "Walk" : previewPose === "wave" ? "Wave" : "Pose"}
          </button>
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            aria-pressed={autoSpin}
            title={autoSpin ? "Pause turntable spin" : "Resume turntable spin"}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium transition-colors ${
              autoSpin
                ? "border-primary/40 bg-surface/92 text-primary"
                : "border-border/80 bg-surface/92 text-muted-foreground"
            }`}
          >
            <RotateCw className="h-2.5 w-2.5" aria-hidden="true" />
            <span>360°</span>
          </button>
        </div>
      </div>
    </div>
  );
}
