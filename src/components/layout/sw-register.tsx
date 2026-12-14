"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const STALE_RESUME_MS = 45 * 60 * 1000;

export function ServiceWorkerRegister() {
  const router = useRouter();
  const lastActiveMsRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    lastActiveMsRef.current = Date.now();

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        lastActiveMsRef.current = Date.now();
        router.refresh();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastActiveMsRef.current >= STALE_RESUME_MS) {
        lastActiveMsRef.current = now;
        router.refresh();
      } else {
        lastActiveMsRef.current = now;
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
