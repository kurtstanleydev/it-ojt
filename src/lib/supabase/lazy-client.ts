import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export async function loadBrowserSupabaseClient(): Promise<
  SupabaseClient<Database>
> {
  const { createClient } = await import("@/lib/supabase/client");
  return createClient();
}
