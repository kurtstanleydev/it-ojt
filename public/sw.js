const STATIC_CACHE = "it-ojt-static-v4";
const MEDIA_CACHE = "it-ojt-media-v1";
const ACTIVE_CACHES = new Set([STATIC_CACHE, MEDIA_CACHE]);
const MAX_MEDIA_ENTRIES = 300;
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [OFFLINE_URL, "/icon.svg", "/manifest.webmanifest"];
const IS_LOCALHOST =
  self.location.hostname === "localhost" ||
  self.location.hostname === "127.0.0.1" ||
  self.location.hostname === "[::1]";

function isHashedNextAsset(pathname) {
  if (IS_LOCALHOST && pathname.startsWith("/_next/")) {
    return false;
  }
  return pathname.startsWith("/_next/static/");
}

function isRevalidatableStaticAsset(pathname) {
  return (
    pathname.startsWith("/images/") ||
    pathname.startsWith("/reactions/") ||
    pathname.startsWith("/pwa-icon/") ||
    pathname === "/icon.svg" ||
    pathname === "/manifest.webmanifest"
  );
}

function isCacheableSignedMedia(url) {
  return (
    url.hostname.endsWith(".supabase.co") &&
    url.pathname.startsWith("/storage/v1/object/sign/ojt-photos/") &&
    url.pathname.endsWith(".webp") &&
    url.searchParams.has("token")
  );
}

let activeTrimPromise = null;
function trimMediaCache(cache) {
  if (activeTrimPromise) return activeTrimPromise;
  activeTrimPromise = (async () => {
    const keys = await cache.keys();
    const excess = keys.length - MAX_MEDIA_ENTRIES;
    if (excess <= 0) return;
    await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
  })().finally(() => {
    activeTrimPromise = null;
  });
  return activeTrimPromise;
}

async function handleSignedMediaRequest(event, request, url) {
  // Strip rotating ?token= JWT so immutable UUID WebP objects hit cache across
  // serverless cold starts and signing rollovers.
  const stableKey = new Request(`${url.origin}${url.pathname}`, {
    method: "GET",
  });
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(stableKey);
  if (cached) {
    return cached;
  }

  try {
    const corsResponse = await fetch(request.url, {
      mode: "cors",
      credentials: "omit",
    });
    const contentType = corsResponse.headers.get("content-type") || "";
    if (corsResponse.ok && contentType.startsWith("image/")) {
      const copy = corsResponse.clone();
      event.waitUntil(
        cache
          .put(stableKey, copy)
          .then(() => trimMediaCache(cache))
          .catch(() => {}),
      );
    }
    return corsResponse;
  } catch {
    return fetch(request);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ACTIVE_CACHES.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (IS_LOCALHOST) return;
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    if (isCacheableSignedMedia(url)) {
      event.respondWith(handleSignedMediaRequest(event, request, url));
    }
    return;
  }

  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/share/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match(OFFLINE_URL);
        return (
          cachedOffline ||
          new Response("Offline", {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          })
        );
      }),
    );
    return;
  }

  // Content-hashed Next.js static chunks: safe cache-first forever.
  if (isHashedNextAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            event.waitUntil(
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy)),
            );
          }
          return response;
        });
      }),
    );
    return;
  }

  // Unhashed assets (icons, manifest, images, reactions): stale-while-revalidate.
  if (isRevalidatableStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => null);
        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return fresh || new Response("Not found", { status: 404 });
      }),
    );
  }
});
