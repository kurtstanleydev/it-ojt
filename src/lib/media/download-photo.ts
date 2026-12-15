interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

export function shouldConserveBandwidth(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  const connection = (
    navigator as Navigator & { connection?: NetworkInformationLike }
  ).connection;
  if (!connection) {
    return false;
  }
  return (
    connection.saveData === true ||
    connection.effectiveType === "slow-2g" ||
    connection.effectiveType === "2g"
  );
}

export async function fetchSignedMediaUrls(
  photoIds: string[],
  options?: {
    variant?: "thumb" | "full";
    shareToken?: string;
    source?: "photos" | "feed";
    signal?: AbortSignal;
  },
): Promise<Record<string, string>> {
  if (photoIds.length === 0) {
    return {};
  }

  const variant = options?.variant ?? "full";
  const body: {
    photoIds: string[];
    variant: "thumb" | "full";
    source?: "photos" | "feed";
    shareToken?: string;
  } = {
    photoIds,
    variant,
  };
  if (options?.source && options.source !== "photos") {
    body.source = options.source;
  }
  if (options?.shareToken) {
    body.shareToken = options.shareToken;
  }

  const res = await fetch("/api/media/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: options?.signal,
  });

  if (!res.ok) {
    return {};
  }

  const payload = (await res.json()) as {
    urls?: Record<string, { thumbUrl?: string; fullUrl?: string }>;
  };
  const resolved: Record<string, string> = {};
  for (const [id, entry] of Object.entries(payload.urls ?? {})) {
    const url = variant === "thumb" ? entry.thumbUrl : entry.fullUrl;
    if (url) {
      resolved[id] = url;
    }
  }
  return resolved;
}

export async function fetchSignedFullUrls(
  photoIds: string[],
  options?: {
    shareToken?: string;
    source?: "photos" | "feed";
    signal?: AbortSignal;
  },
): Promise<Record<string, string>> {
  return fetchSignedMediaUrls(photoIds, { ...options, variant: "full" });
}

interface PendingSignBatch {
  variant: "thumb" | "full";
  source: "photos" | "feed";
  shareToken?: string;
  waiters: Map<string, Array<(url: string | null) => void>>;
}

const pendingSignBatches = new Map<string, PendingSignBatch>();

/**
 * Coalesces simultaneous single-image expired-URL recoveries within the same
 * microtask window into a single batched POST /api/media/sign request (up to 100 IDs).
 */
export function requestSignedMediaUrl(
  photoId: string,
  options?: {
    variant?: "thumb" | "full";
    source?: "photos" | "feed";
    shareToken?: string;
  },
): Promise<string | null> {
  const variant = options?.variant ?? "thumb";
  const source = options?.source ?? "photos";
  const shareToken = options?.shareToken;
  const batchKey = `${variant}|${source}|${shareToken ?? ""}`;

  return new Promise<string | null>((resolve) => {
    let batch = pendingSignBatches.get(batchKey);
    if (!batch) {
      batch = { variant, source, shareToken, waiters: new Map() };
      pendingSignBatches.set(batchKey, batch);
      queueMicrotask(() => {
        const current = pendingSignBatches.get(batchKey);
        if (!current) return;
        pendingSignBatches.delete(batchKey);
        const ids = [...current.waiters.keys()];
        const chunks: string[][] = [];
        for (let i = 0; i < ids.length; i += 100) {
          chunks.push(ids.slice(i, i + 100));
        }
        void Promise.all(
          chunks.map(async (chunk) => {
            try {
              const urls = await fetchSignedMediaUrls(chunk, {
                variant: current.variant,
                source: current.source,
                shareToken: current.shareToken,
              });
              for (const id of chunk) {
                const url = urls[id] ?? null;
                for (const cb of current.waiters.get(id) ?? []) cb(url);
              }
            } catch {
              for (const id of chunk) {
                for (const cb of current.waiters.get(id) ?? []) cb(null);
              }
            }
          }),
        );
      });
    }
    const list = batch.waiters.get(photoId) ?? [];
    list.push(resolve);
    batch.waiters.set(photoId, list);
  });
}

export async function downloadSignedPhoto(params: {
  initialUrl: string;
  filename: string;
  refreshUrl: () => Promise<string | null>;
}): Promise<void> {
  const { initialUrl, filename, refreshUrl } = params;
  let res = await fetch(initialUrl);
  if (!res.ok && (res.status === 400 || res.status === 403)) {
    const refreshed = await refreshUrl();
    if (refreshed) {
      res = await fetch(refreshed);
    }
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}
