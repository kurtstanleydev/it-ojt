const DISALLOWED_NEXT_PREFIXES = ["/login", "/signup", "/auth/callback"];

export function sanitizeNextPath(
  rawNext: string | null | undefined,
  fallback = "/",
): string {
  if (!rawNext) {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  if (trimmed.includes("\\") || trimmed.includes("\r") || trimmed.includes("\n")) {
    return fallback;
  }

  const pathname = trimmed.split("?")[0]?.split("#")[0] ?? "";
  if (
    DISALLOWED_NEXT_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return fallback;
  }

  return trimmed;
}
