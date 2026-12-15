import "server-only";

function parseRequiredUrl(name: string, raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Invalid protocol");
    }
    return value;
  } catch {
    throw new Error(`Invalid URL environment variable: ${name}`);
  }
}

function parseRequiredString(
  name: string,
  raw: string | undefined,
  minLength = 1,
): string {
  const value = raw?.trim();
  if (!value || value.length < minLength) {
    throw new Error(
      `Invalid or missing environment variable: ${name} (min length ${minLength})`,
    );
  }
  return value;
}

export function hasPublicSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getInviteBootstrapCode(): string | null {
  const code = process.env.WORKSPACE_INVITE_BOOTSTRAP_CODE?.trim();
  return code && code.length > 0 ? code : null;
}

export function getStorageBucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "ojt-photos";
}

export function getPublicEnv() {
  const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  return {
    NEXT_PUBLIC_SUPABASE_URL: parseRequiredUrl(
      "NEXT_PUBLIC_SUPABASE_URL",
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: parseRequiredString(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
    NEXT_PUBLIC_APP_URL: rawAppUrl
      ? parseRequiredUrl("NEXT_PUBLIC_APP_URL", rawAppUrl)
      : "http://localhost:3000",
  };
}

export function getSupabaseServiceEnv() {
  return {
    NEXT_PUBLIC_SUPABASE_URL: parseRequiredUrl(
      "NEXT_PUBLIC_SUPABASE_URL",
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    SUPABASE_SERVICE_ROLE_KEY: parseRequiredString(
      "SUPABASE_SERVICE_ROLE_KEY",
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
  };
}

export function getCronSecret(): string {
  return parseRequiredString("CRON_SECRET", process.env.CRON_SECRET, 16);
}
