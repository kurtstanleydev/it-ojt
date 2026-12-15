"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const STALE_RESUME_MS = 45 * 60 * 1000;

export function ServiceWorkerRegister() {
  const router = useRouter();
  const hiddenAtMsRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        hiddenAtMsRef.current = null;
        router.refresh();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtMsRef.current = Date.now();
        return;
      }
      if (document.visibilityState === "visible" && hiddenAtMsRef.current !== null) {
        const awayMs = Date.now() - hiddenAtMsRef.current;
        hiddenAtMsRef.current = null;
        if (awayMs >= STALE_RESUME_MS) {
          router.refresh();
        }
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibility);

    let cleanupLoad: (() => void) | undefined;
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        const register = () => {
          navigator.serviceWorker
            .register("/sw.js", { scope: "/", updateViaCache: "none" })
            .catch(() => {
              // Non-blocking PWA registration.
            });
        };

        if (document.readyState === "complete") {
          register();
        } else {
          window.addEventListener("load", register, { once: true });
          cleanupLoad = () => window.removeEventListener("load", register);
        }
      } else {
        // Unregister stale local service workers & dev chunk caches so Turbopack HMR never loads stale factories.
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
        if ("caches" in window) {
          caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((k) => k.startsWith("it-ojt-static-"))
                  .map((k) => caches.delete(k)),
              ),
            )
            .catch(() => {});
        }
      }
    }

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibility);
      cleanupLoad?.();
    };
  }, [router]);

  return null;
}
