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

export async function fetchSignedFullUrls(
  photoIds: string[],
  options?: {
    shareToken?: string;
    source?: "photos" | "feed";
    signal?: AbortSignal;
  },
): Promise<Record<string, string>> {
  if (photoIds.length === 0) {
    return {};
  }

  const body: {
    photoIds: string[];
    variant: "full";
    source?: "photos" | "feed";
    shareToken?: string;
  } = {
    photoIds,
    variant: "full",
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
    urls?: Record<string, { fullUrl?: string }>;
  };
  const resolved: Record<string, string> = {};
  for (const [id, entry] of Object.entries(payload.urls ?? {})) {
    if (entry.fullUrl) {
      resolved[id] = entry.fullUrl;
    }
  }
  return resolved;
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
