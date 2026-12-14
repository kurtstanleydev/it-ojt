"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ThreeAvatarRig } from "@/lib/world/three-avatar";
import type { WorldAvatarStyle } from "@/lib/world/types";

interface WorldAvatarPreview3DProps {
  style: WorldAvatarStyle;
  heightClass?: string;
}

/**
 * Lightweight, drag-to-spin live 3D Three.js Avatar Turntable Studio.
 * Lazy-loads Three.js and disposes its WebGL context cleanly on unmount.
 */
export function WorldAvatarPreview3D({
  style,
  heightClass = "h-44",
}: WorldAvatarPreview3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const styleRef = useRef(style);
  const rigRef = useRef<ThreeAvatarRig | null>(null);
  const yawRef = useRef(0.32);
  const dragRef = useRef<{ id: number; lastX: number } | null>(null);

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
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
      camera.position.set(0, 1.08, 3.05);
      camera.lookAt(0, 0.78, 0);

      scene.add(new three.HemisphereLight("#FFFFFF", "#CBD5E1", 1.55));
      const key = new three.DirectionalLight("#FFF8EE", 1.35);
      key.position.set(2.4, 3.6, 2.8);
      scene.add(key);
      const rim = new three.DirectionalLight("#93C5FD", 0.75);
      rim.position.set(-2.2, 2.0, -2.4);
      scene.add(rim);

      // Subtle Swiss studio turntable plinth
      const plinthGeo = new three.CylinderGeometry(0.68, 0.74, 0.08, 28);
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
      const tick = (nowMs: number) => {
        if (cancelled) return;
        rafId = window.requestAnimationFrame(tick);
        const dt = Math.min(0.05, Math.max(0.004, (nowMs - prevMs) / 1000));
        prevMs = nowMs;
        if (!dragRef.current) {
          yawRef.current += dt * 0.48;
        }
        rig.root.rotation.y = yawRef.current;
        rig.updatePose({
          isMoving: styleRef.current.mobility === "wheelchair",
          isSprinting: false,
          walkPhase: (nowMs / 1000) * 3.2,
          jumpY: 0,
          isSittingDesk: false,
          isSittingSpot: null,
          activeEmote: null,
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
  }, []);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-border bg-subtle/60 ${heightClass}`}
      onPointerDown={(e) => {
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
      <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface/90 px-2 py-0.5 font-mono text-[9.5px] font-medium text-muted-foreground">
        <RotateCw className="h-2.5 w-2.5" aria-hidden="true" />
        Drag 360°
      </span>
    </div>
  );
}
