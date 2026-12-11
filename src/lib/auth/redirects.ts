const DISALLOWED_NEXT_PREFIXES = ["/login", "/signup", "/auth/callback"];
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;
const SENTINEL_ORIGIN = "https://local.invalid";

export function sanitizeNextPath(
  rawNext: string | null | undefined,
  fallback = "/",
): string {
  if (!rawNext) {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    CONTROL_CHAR_REGEX.test(trimmed)
  ) {
    return fallback;
  }

  let resolved: URL;
  try {
    resolved = new URL(trimmed, SENTINEL_ORIGIN);
  } catch {
    return fallback;
  }

  if (resolved.origin !== SENTINEL_ORIGIN) {
    return fallback;
  }

  const pathname = resolved.pathname;
  if (
    DISALLOWED_NEXT_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return fallback;
  }

  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
}
