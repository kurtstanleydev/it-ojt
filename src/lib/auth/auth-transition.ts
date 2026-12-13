export type AuthTransitionMode = "signin" | "signout";

export interface AuthTransitionState {
  mode: AuthTransitionMode;
  originPathname: string;
  targetPath: string;
  label: string;
  startedAtMs: number;
}

type TransitionListener = (state: AuthTransitionState | null) => void;

let activeTransition: AuthTransitionState | null = null;
const listeners = new Set<TransitionListener>();

function emit(next: AuthTransitionState | null): void {
  activeTransition = next;
  listeners.forEach((listener) => listener(next));
}

export function getActiveAuthTransition(): AuthTransitionState | null {
  return activeTransition;
}

export function subscribeAuthTransition(
  listener: TransitionListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function normalizePathname(path: string): string {
  const withoutHash = path.split("#")[0] ?? "/";
  const withoutQuery = withoutHash.split("?")[0] ?? "/";
  if (!withoutQuery.startsWith("/")) {
    return "/";
  }
  return withoutQuery.length > 1 && withoutQuery.endsWith("/")
    ? withoutQuery.slice(0, -1)
    : withoutQuery;
}

export function hasArrivedAtAuthDestination(params: {
  currentPathname: string;
  originPathname: string;
  targetPath: string;
  mode: AuthTransitionMode;
}): boolean {
  const current = normalizePathname(params.currentPathname);
  const origin = normalizePathname(params.originPathname);
  const target = normalizePathname(params.targetPath);

  if (params.mode === "signout") {
    return current === "/login" || (current !== origin && current === target);
  }

  if (current === target && current !== origin) {
    return true;
  }

  if (origin === "/login" || origin === "/signup") {
    return current !== "/login" && current !== "/signup";
  }

  if (origin === "/onboarding") {
    return current !== "/onboarding";
  }

  return current !== origin;
}

export function startAuthTransition(options: {
  mode: AuthTransitionMode;
  targetPath: string;
  label?: string;
}): void {
  const originPathname =
    typeof window !== "undefined" ? window.location.pathname : "/";
  const defaultLabel =
    options.mode === "signin" ? "Signing in…" : "Signing out…";

  emit({
    mode: options.mode,
    originPathname,
    targetPath: options.targetPath,
    label: options.label ?? defaultLabel,
    startedAtMs: Date.now(),
  });
}

export function abortAuthTransition(): void {
  if (activeTransition !== null) {
    emit(null);
  }
}

export interface RouterLike {
  replace: (href: string) => void;
  refresh: () => void;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function signOutWithTransition(
  router: RouterLike,
): Promise<boolean> {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  startAuthTransition({
    mode: "signout",
    targetPath: "/login",
    label: "Signing out…",
  });

  try {
    const [response] = await Promise.all([
      fetch("/api/auth/signout", { method: "POST" }),
      prefersReducedMotion ? Promise.resolve() : waitMs(160),
    ]);

    if (!response.ok) {
      abortAuthTransition();
      return false;
    }

    router.replace("/login");
    router.refresh();
    return true;
  } catch {
    abortAuthTransition();
    return false;
  }
}
